import { HttpStatus, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import {
  PAYMENT_REFUND_REQUESTED_EVENT,
  PAYMENT_SUCCEEDED_EVENT,
  type PaymentRefundRequestedEvent,
  type PaymentSucceededEvent,
} from '../../common/events/booking-events.js';
import { AppException } from '../../common/errors/app-exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { PrismaService } from '../../core/prisma/prisma.service.js';
import {
  Prisma,
  type SubscriptionPackage,
  type SubscriptionPurchase,
} from '../../generated/prisma/client.js';
import {
  quotePackage,
  type AdminPackageResponse,
  type CreatePackageRequest,
  type MySubscriptionResponse,
  type PackageCheckoutPreviewQuery,
  type PackageCheckoutPreviewResponse,
  type PackageNotApplicableReason,
  type PackageResponse,
  type PaymentPurpose,
  type StartPackagePurchaseResponse,
  type SubscriptionPurchaseResponse,
  type UpdatePackageRequest,
} from '../../shared-contracts/payments.contract.js';
import { PatientProfilesService } from '../users/patient-profiles.service.js';
import { PayableRegistryService, type PayableItem } from './payable-registry.service.js';
import { PaymentsErrorCode } from './payments-error-codes.js';

type Tx = Prisma.TransactionClient;

const DAY_MS = 24 * 60 * 60_000;

/** What a checkout gets from the payer's package. */
export interface PackageQuote {
  subscriptionId: string;
  discount: number;
  /** A quick consult covered in full (one free consult is spent). */
  free: boolean;
}

/**
 * Subscription packages (Roadmap doc; owner's answers, 2026-11-29). Admins make
 * packages; a user buys one (purpose SUBSCRIPTION) and it covers every profile they
 * can pay for (OWNER/CAREGIVER: the payable resolvers check that). The platform
 * pays the booking discount, so provider earnings stay on the list price; free
 * quick consults are payments of nothing that still go through PaymentsService,
 * and a refunded one gives the consult back. Buying the same package while it runs
 * adds its days and free consults; a different one waits until it ends.
 * A bought package is not refunded (owner's decision, 2026-11-29). The only refund
 * is a payment that could not become a package (a different one was already running).
 */
@Injectable()
export class SubscriptionsService implements OnModuleInit {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly payables: PayableRegistryService,
    private readonly profiles: PatientProfilesService,
    private readonly events: EventEmitter2,
  ) {}

  onModuleInit(): void {
    this.payables.register('SUBSCRIPTION', (userId, referenceId) => this.payable(userId, referenceId));
  }

  // ---------------------------------------------------------------- people

  /** Packages on sale, in the admins' order. */
  async onSale(): Promise<PackageResponse[]> {
    const rows = await this.prisma.subscriptionPackage.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { price: 'asc' }],
    });
    return rows.map(toPublic);
  }

  async mine(userId: string): Promise<MySubscriptionResponse> {
    const [subscription, history] = await Promise.all([
      this.active(userId),
      this.prisma.subscriptionPurchase.findMany({
        where: { userId, status: { in: ['PAID', 'REFUNDED'] } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);
    return {
      active: subscription
        ? {
            packageId: subscription.packageId,
            packageName: subscription.package.name,
            startsAt: subscription.startsAt.toISOString(),
            endsAt: subscription.endsAt.toISOString(),
            freeConsultsLeft: subscription.freeConsultsLeft,
            bookingDiscountPercent: subscription.bookingDiscountPercent,
            bookingDiscountMax: toNumberOrNull(subscription.bookingDiscountMax),
          }
        : null,
      history: history.map(toPurchase),
    };
  }

  /**
   * Starts buying a package: a purchase to pay for with POST /payments
   * (purpose SUBSCRIPTION). Older unpaid purchases of the user are dropped.
   */
  async startPurchase(userId: string, packageId: string): Promise<StartPackagePurchaseResponse> {
    const pkg = await this.prisma.subscriptionPackage.findFirst({ where: { id: packageId, isActive: true } });
    if (!pkg) throw notAvailable();
    await this.assertCanBuy(userId, pkg.id);
    const own = await this.profiles.ownProfileOf(userId);
    if (!own) {
      throw new AppException(
        PaymentsErrorCode.PACKAGE_PROFILE_REQUIRED,
        'Complete your own profile before buying a package',
        HttpStatus.CONFLICT,
      );
    }
    const purchase = await this.prisma.$transaction(async (tx) => {
      await tx.subscriptionPurchase.updateMany({
        where: { userId, status: 'PENDING_PAYMENT' },
        data: { status: 'CANCELLED' },
      });
      return tx.subscriptionPurchase.create({
        data: {
          userId,
          patientId: own.id,
          packageId: pkg.id,
          packageName: pkg.name,
          price: pkg.price,
          durationDays: pkg.durationDays,
          freeQuickConsults: pkg.freeQuickConsults,
          bookingDiscountPercent: pkg.bookingDiscountPercent,
          bookingDiscountMax: pkg.bookingDiscountMax,
        },
      });
    });
    return { purchase: toPurchase(purchase) };
  }

  // ---------------------------------------------------------------- checkout

  /** What my package would do for this checkout (the app shows it as an option). */
  async checkoutPreview(userId: string, query: PackageCheckoutPreviewQuery): Promise<PackageCheckoutPreviewResponse> {
    const item = await this.payables.resolve(query.purpose, userId, query.referenceId);
    const subscription = await this.active(userId);
    if (!subscription) return preview(null, item.amount, { discount: 0, free: false, reason: 'NO_PACKAGE' }, 0);
    const quote = quotePackage(subscription, query.purpose, item.amount);
    return preview(subscription.package.name, item.amount, quote, subscription.freeConsultsLeft);
  }

  /** The package discount for a checkout, or an error saying why there is none. Nothing is held. */
  async quoteForCheckout(userId: string, purpose: PaymentPurpose, listAmount: number): Promise<PackageQuote> {
    const subscription = await this.active(userId);
    if (!subscription) {
      throw new AppException(PaymentsErrorCode.PACKAGE_NOT_ACTIVE, 'You have no running package', HttpStatus.CONFLICT);
    }
    const quote = quotePackage(subscription, purpose, listAmount);
    if (quote.reason) throw notApplicable(quote.reason);
    return { subscriptionId: subscription.id, discount: quote.discount, free: quote.free };
  }

  /** Spends one free consult, in the payment's transaction. False when none is left any more. */
  async takeFreeConsult(tx: Tx, subscriptionId: string): Promise<boolean> {
    const taken = await tx.userSubscription.updateMany({
      where: { id: subscriptionId, freeConsultsLeft: { gt: 0 }, endsAt: { gt: new Date() } },
      data: { freeConsultsLeft: { decrement: 1 } },
    });
    return taken.count === 1;
  }

  /** A free consult was refunded (missed, cancelled): it goes back, even after the package ended. */
  async giveBackFreeConsult(tx: Tx, subscriptionId: string): Promise<void> {
    await tx.userSubscription.update({
      where: { id: subscriptionId },
      data: { freeConsultsLeft: { increment: 1 } },
    });
  }

  // ---------------------------------------------------------------- paying for a package

  private async payable(userId: string, purchaseId: string): Promise<PayableItem> {
    const purchase = await this.prisma.subscriptionPurchase.findFirst({ where: { id: purchaseId, userId } });
    if (!purchase || purchase.status !== 'PENDING_PAYMENT') {
      throw new AppException(
        PaymentsErrorCode.PAYMENT_NOT_ALLOWED,
        'This purchase is not waiting for payment',
        HttpStatus.CONFLICT,
        { status: purchase?.status ?? null },
      );
    }
    const pkg = await this.prisma.subscriptionPackage.findUnique({ where: { id: purchase.packageId } });
    if (!pkg?.isActive) throw notAvailable();
    await this.assertCanBuy(userId, purchase.packageId);
    const own = await this.profiles.ownProfileOf(userId);
    return {
      patientId: purchase.patientId,
      providerId: null,
      amount: purchase.price.toNumber(),
      description: `প্যাকেজ: ${purchase.packageName}`,
      city: own?.district ?? null,
      payerName: own?.fullName ?? 'Daily Health',
    };
  }

  /**
   * Paid → the package starts, or the same running package is extended. Paid for
   * a different package while one runs (two devices at once): refunded in full.
   */
  @OnEvent(PAYMENT_SUCCEEDED_EVENT, { async: true, promisify: true })
  async onPaymentSucceeded(event: PaymentSucceededEvent): Promise<void> {
    if (event.purpose !== 'SUBSCRIPTION') return;
    const outcome = await this.prisma.$transaction(async (tx) => {
      const purchase = await tx.subscriptionPurchase.findUnique({ where: { id: event.referenceId } });
      // PAID / REFUNDED: already handled. CANCELLED: replaced by a newer purchase but paid
      // anyway (an old checkout tab), so it still counts.
      if (!purchase || (purchase.status !== 'PENDING_PAYMENT' && purchase.status !== 'CANCELLED')) return 'skip';

      // One row per user. An advisory lock (not FOR UPDATE: a first purchase has no row
      // to lock yet) keeps two payments from starting or extending it at once.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`subscription:${purchase.userId}`}, 0))`;
      const current = await tx.userSubscription.findUnique({ where: { userId: purchase.userId } });
      const now = new Date();
      const running = current && current.endsAt > now ? current : null;

      if (running && running.packageId !== purchase.packageId) {
        await tx.subscriptionPurchase.update({ where: { id: purchase.id }, data: { status: 'REFUNDED' } });
        return 'conflict';
      }

      const periodStart = running ? running.endsAt : now;
      const periodEnd = new Date(periodStart.getTime() + purchase.durationDays * DAY_MS);
      const terms = {
        packageId: purchase.packageId,
        endsAt: periodEnd,
        bookingDiscountPercent: purchase.bookingDiscountPercent,
        bookingDiscountMax: purchase.bookingDiscountMax,
      };
      const subscription = running
        ? await tx.userSubscription.update({
            where: { id: running.id },
            data: { ...terms, freeConsultsLeft: { increment: purchase.freeQuickConsults } },
          })
        : await tx.userSubscription.upsert({
            where: { userId: purchase.userId },
            create: { userId: purchase.userId, startsAt: now, freeConsultsLeft: purchase.freeQuickConsults, ...terms },
            // An ended package: start afresh (unused free consults of the old one are gone).
            update: { startsAt: now, freeConsultsLeft: purchase.freeQuickConsults, ...terms },
          });
      await tx.subscriptionPurchase.update({
        where: { id: purchase.id },
        data: { status: 'PAID', paidAt: now, periodStart, periodEnd, subscriptionId: subscription.id },
      });
      return 'applied';
    });

    if (outcome === 'conflict') {
      this.logger.warn('Package paid while a different one was running: refund requested');
      await this.events.emitAsync(PAYMENT_REFUND_REQUESTED_EVENT, {
        purpose: 'SUBSCRIPTION',
        referenceId: event.referenceId,
        reason: 'অন্য একটি প্যাকেজ চালু থাকায় এটি যোগ করা যায়নি',
      } satisfies PaymentRefundRequestedEvent);
    }
  }

  // ---------------------------------------------------------------- admin

  async adminList(): Promise<AdminPackageResponse[]> {
    const rows = await this.prisma.subscriptionPackage.findMany({
      orderBy: [{ isActive: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    const stats = await this.stats(rows.map((row) => row.id));
    return rows.map((row) => toAdmin(row, stats.get(row.id)));
  }

  async create(adminUserId: string, input: CreatePackageRequest): Promise<AdminPackageResponse> {
    const row = await this.prisma.subscriptionPackage.create({
      data: { ...packageData(input), createdByUserId: adminUserId } as Prisma.SubscriptionPackageUncheckedCreateInput,
    });
    return toAdmin(row);
  }

  async update(packageId: string, input: UpdatePackageRequest): Promise<AdminPackageResponse> {
    const current = await this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } });
    if (!current) throw notAvailable(HttpStatus.NOT_FOUND);
    const free = input.freeQuickConsults ?? current.freeQuickConsults;
    const percent = input.bookingDiscountPercent ?? current.bookingDiscountPercent;
    if (free === 0 && percent === 0) {
      throw new AppException(ErrorCode.VALIDATION_FAILED, 'Give free consults, a booking discount or both', HttpStatus.BAD_REQUEST, {
        issues: [{ path: 'freeQuickConsults', code: 'custom', message: 'Give free consults, a booking discount or both' }],
      });
    }
    const row = await this.prisma.subscriptionPackage.update({ where: { id: packageId }, data: packageData(input) });
    return toAdmin(row, (await this.stats([row.id])).get(row.id));
  }

  // ---------------------------------------------------------------- helpers

  /**
   * The user's running package, or null. A renewal is paid ahead, so its terms
   * (booking discount) apply only from its own period: the discount comes from the
   * paid purchase whose period covers now, not from the latest one bought.
   */
  private async active(userId: string) {
    const now = new Date();
    const subscription = await this.prisma.userSubscription.findFirst({
      where: { userId, endsAt: { gt: now } },
      include: { package: { select: { name: true } } },
    });
    if (!subscription) return null;
    const covering = await this.prisma.subscriptionPurchase.findFirst({
      where: { userId, status: 'PAID', periodStart: { lte: now }, periodEnd: { gt: now } },
      orderBy: { periodStart: 'desc' },
      select: { bookingDiscountPercent: true, bookingDiscountMax: true },
    });
    return covering ? { ...subscription, ...covering } : subscription;
  }

  /** Only the running package can be bought again (to extend it). */
  private async assertCanBuy(userId: string, packageId: string): Promise<void> {
    const running = await this.active(userId);
    if (running && running.packageId !== packageId) {
      throw new AppException(
        PaymentsErrorCode.PACKAGE_ALREADY_ACTIVE,
        'Another package is running; buy it again to extend it, or wait until it ends',
        HttpStatus.CONFLICT,
        { packageName: running.package.name, endsAt: running.endsAt.toISOString() },
      );
    }
  }

  private async stats(packageIds: string[]): Promise<Map<string, PackageStats>> {
    if (packageIds.length === 0) return new Map();
    const [sold, active] = await Promise.all([
      this.prisma.subscriptionPurchase.groupBy({
        by: ['packageId'],
        where: { packageId: { in: packageIds }, status: 'PAID' },
        _count: { _all: true },
        _sum: { price: true },
      }),
      this.prisma.userSubscription.groupBy({
        by: ['packageId'],
        where: { packageId: { in: packageIds }, endsAt: { gt: new Date() } },
        _count: { _all: true },
      }),
    ]);
    const result = new Map<string, PackageStats>();
    for (const id of packageIds) result.set(id, { ...NO_STATS });
    for (const g of sold) {
      result.get(g.packageId)!.soldCount = g._count._all;
      result.get(g.packageId)!.revenue = g._sum.price?.toNumber() ?? 0;
    }
    for (const g of active) result.get(g.packageId)!.activeSubscribers = g._count._all;
    return result;
  }
}

interface PackageStats {
  soldCount: number;
  revenue: number;
  activeSubscribers: number;
}
const NO_STATS: PackageStats = { soldCount: 0, revenue: 0, activeSubscribers: 0 };

function packageData(input: UpdatePackageRequest): Prisma.SubscriptionPackageUpdateInput {
  const data: Prisma.SubscriptionPackageUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.price !== undefined) data.price = new Prisma.Decimal(input.price);
  if (input.durationDays !== undefined) data.durationDays = input.durationDays;
  if (input.freeQuickConsults !== undefined) data.freeQuickConsults = input.freeQuickConsults;
  if (input.bookingDiscountPercent !== undefined) data.bookingDiscountPercent = input.bookingDiscountPercent;
  if (input.bookingDiscountMax !== undefined) {
    data.bookingDiscountMax = input.bookingDiscountMax === null ? null : new Prisma.Decimal(input.bookingDiscountMax);
  }
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  return data;
}

function preview(
  packageName: string | null,
  listAmount: number,
  quote: { discount: number; free: boolean; reason: PackageNotApplicableReason | null },
  freeConsultsLeft: number,
): PackageCheckoutPreviewResponse {
  return {
    packageName,
    listAmount,
    discountAmount: quote.discount,
    payAmount: Math.round((listAmount - quote.discount) * 100) / 100,
    free: quote.free,
    freeConsultsLeft,
    notApplicableReason: quote.reason,
  };
}

function toNumberOrNull(value: Prisma.Decimal | null): number | null {
  return value === null ? null : value.toNumber();
}

function toPublic(row: SubscriptionPackage): PackageResponse {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: row.price.toNumber(),
    durationDays: row.durationDays,
    freeQuickConsults: row.freeQuickConsults,
    bookingDiscountPercent: row.bookingDiscountPercent,
    bookingDiscountMax: toNumberOrNull(row.bookingDiscountMax),
  };
}

function toAdmin(row: SubscriptionPackage, stats: PackageStats = NO_STATS): AdminPackageResponse {
  return {
    ...toPublic(row),
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    ...stats,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPurchase(row: SubscriptionPurchase): SubscriptionPurchaseResponse {
  return {
    id: row.id,
    packageId: row.packageId,
    packageName: row.packageName,
    price: row.price.toNumber(),
    durationDays: row.durationDays,
    freeQuickConsults: row.freeQuickConsults,
    status: row.status,
    periodStart: row.periodStart?.toISOString() ?? null,
    periodEnd: row.periodEnd?.toISOString() ?? null,
    paidAt: row.paidAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function notAvailable(status: HttpStatus = HttpStatus.CONFLICT): AppException {
  return new AppException(PaymentsErrorCode.PACKAGE_NOT_AVAILABLE, 'This package is not on sale', status);
}

function notApplicable(reason: PackageNotApplicableReason): AppException {
  return new AppException(
    PaymentsErrorCode.PACKAGE_NOT_APPLICABLE,
    'Your package does not cover this payment',
    HttpStatus.CONFLICT,
    { reason },
  );
}
