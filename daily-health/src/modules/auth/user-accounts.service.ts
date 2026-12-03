import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service.js';
import type { UserRole } from '../../shared-contracts/auth.contract.js';

export interface UserAccount {
  id: string;
  email: string | null;
  emailVerified: boolean;
  /** E.164; accounts opened with a phone have this instead of an email. */
  phone: string | null;
  role: UserRole;
  isGuest: boolean;
  isActive: boolean;
}

const ACCOUNT_SELECT = {
  id: true,
  email: true,
  emailVerifiedAt: true,
  phone: true,
  role: true,
  isGuest: true,
  status: true,
} as const;

/**
 * The auth module's public API for other modules. Other modules never read
 * auth tables directly (CLAUDE.md §4 "Module boundaries").
 * Never exposes password hashes or lockout state.
 */
@Injectable()
export class UserAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(userId: string): Promise<UserAccount | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: ACCOUNT_SELECT,
    });
    return user ? toAccount(user) : null;
  }

  /** The language push, SMS and email go out in for each user (BN when unknown). */
  async languagesOf(userIds: string[]): Promise<Map<string, 'bn' | 'en'>> {
    const rows = userIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: [...new Set(userIds)] } },
          select: { id: true, language: true },
        })
      : [];
    return new Map(rows.map((row) => [row.id, row.language === 'EN' ? 'en' : 'bn']));
  }

  async languageOf(userId: string): Promise<'bn' | 'en'> {
    return (await this.languagesOf([userId])).get(userId) ?? 'bn';
  }

  /** Kept in step with the app's language switch. */
  async setLanguage(userId: string, language: 'bn' | 'en'): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { language: language === 'en' ? 'EN' : 'BN' },
    });
  }

  /** `email` must already be normalised (lowercased). */
  async findByEmail(email: string): Promise<UserAccount | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: ACCOUNT_SELECT,
    });
    return user ? toAccount(user) : null;
  }

  /**
   * A patient account becomes a provider account (doctors module). Staff
   * roles (moderator, admin) are never replaced this way.
   */
  async promoteToProviderRole(
    userId: string,
    role: Extract<UserRole, 'DOCTOR' | 'NUTRITIONIST' | 'PHYSIO'>,
  ): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, role: 'PATIENT' },
      data: { role },
    });
  }

  /** Active ADMIN and MODERATOR accounts (emergency alerts). */
  async activeStaffUserIds(): Promise<string[]> {
    const rows = await this.prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'MODERATOR'] }, status: 'ACTIVE' },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  /** Accounts for the admin's user list: newest first, filtered by email part and role. */
  async search(input: {
    q?: string;
    role?: UserRole;
    status?: 'ACTIVE' | 'SUSPENDED';
    cursor?: string;
    limit: number;
  }): Promise<{ accounts: (UserAccount & { createdAt: Date; lastLoginAt: Date | null; suspended: boolean })[]; hasMore: boolean }> {
    const rows = await this.prisma.user.findMany({
      where: {
        isGuest: false,
        status: input.status ?? { not: 'DELETED' },
        ...(input.role ? { role: input.role } : {}),
        // Part of the email, or digits of the phone number (01711… or 8801711…).
        ...(input.q
          ? {
              OR: [
                { email: { contains: input.q.toLowerCase() } },
                ...(/^\+?\d{3,}$/.test(input.q.replace(/[\s-]/g, ''))
                  ? [{ phone: { contains: input.q.replace(/[\s-]/g, '').replace(/^\+?(880)?0?/, '') } }]
                  : []),
              ],
            }
          : {}),
      },
      select: { ...ACCOUNT_SELECT, createdAt: true, lastLoginAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: input.limit + 1,
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    });
    const page = rows.slice(0, input.limit);
    return {
      accounts: page.map((row) => ({
        ...toAccount(row),
        createdAt: row.createdAt,
        lastLoginAt: row.lastLoginAt,
        suspended: row.status === 'SUSPENDED',
      })),
      hasMore: rows.length > input.limit,
    };
  }

  /** Staff role changes (admin module). Provider roles are never touched here. */
  async setStaffRole(userId: string, role: Extract<UserRole, 'PATIENT' | 'MODERATOR' | 'ADMIN'>): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { role } });
  }

  /** Suspending ends every session at once; the access guard also re-reads status. */
  async setSuspended(userId: string, suspended: boolean): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { status: suspended ? 'SUSPENDED' : 'ACTIVE' },
      }),
      ...(suspended
        ? [
            this.prisma.session.updateMany({
              where: { userId, revokedAt: null },
              data: { revokedAt: new Date() },
            }),
          ]
        : []),
    ]);
  }

  async countAccounts(since?: Date): Promise<number> {
    return this.prisma.user.count({
      where: { isGuest: false, status: { not: 'DELETED' }, ...(since ? { createdAt: { gte: since } } : {}) },
    });
  }

  async findManyByIds(userIds: string[]): Promise<Map<string, UserAccount>> {
    if (userIds.length === 0) return new Map();
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: ACCOUNT_SELECT,
    });
    return new Map(users.map((user) => [user.id, toAccount(user)]));
  }
}

function toAccount(user: {
  id: string;
  email: string | null;
  emailVerifiedAt: Date | null;
  phone: string | null;
  role: UserRole;
  isGuest: boolean;
  status: string;
}): UserAccount {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerifiedAt !== null,
    phone: user.phone,
    role: user.role,
    isGuest: user.isGuest,
    isActive: user.status === 'ACTIVE',
  };
}
