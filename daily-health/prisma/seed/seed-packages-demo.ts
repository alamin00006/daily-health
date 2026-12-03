/**
 * Subscription packages for dev/staging (Roadmap doc; owner's answers 2026-11-29).
 * Two packages on sale, made by the demo admin. Called from seed-demo-data.ts,
 * which refuses production. Re-runnable: packages are matched by name.
 */
import { Prisma } from '../../src/generated/prisma/client.js';
import type { PrismaService } from '../../src/core/prisma/prisma.service.js';
import { PROVIDER_DEMO_EMAILS } from './seed-doctors-demo.js';

const PACKAGES = [
  {
    name: 'পারিবারিক মাসিক প্যাকেজ',
    description: 'পরিবারের সবার জন্য: মাসে ৪টি দ্রুত পরামর্শ ফ্রি, আর ডাক্তার দেখানোয় ১৫% ছাড় (সর্বোচ্চ ৳১৫০)।',
    price: 299,
    durationDays: 30,
    freeQuickConsults: 4,
    bookingDiscountPercent: 15,
    bookingDiscountMax: 150,
  },
  {
    name: 'পারিবারিক বার্ষিক প্যাকেজ',
    description: 'সারা বছর: ৬০টি দ্রুত পরামর্শ ফ্রি, আর প্রতিটি অ্যাপয়েন্টমেন্টে ২০% ছাড় (সর্বোচ্চ ৳২৫০)।',
    price: 2499,
    durationDays: 365,
    freeQuickConsults: 60,
    bookingDiscountPercent: 20,
    bookingDiscountMax: 250,
  },
] as const;

/** Packages bought by the demo accounts go with them (their payments are removed first). */
export async function removePackagesDemo(prisma: PrismaService, userIds: string[]): Promise<void> {
  await prisma.$transaction([
    prisma.subscriptionPurchase.deleteMany({ where: { userId: { in: userIds } } }),
    prisma.userSubscription.deleteMany({ where: { userId: { in: userIds } } }),
  ]);
}

export async function seedPackagesDemo(prisma: PrismaService): Promise<string[]> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: PROVIDER_DEMO_EMAILS.admin } });
  for (const [i, pkg] of PACKAGES.entries()) {
    const data = {
      ...pkg,
      price: new Prisma.Decimal(pkg.price),
      bookingDiscountMax: new Prisma.Decimal(pkg.bookingDiscountMax),
      isActive: true,
      sortOrder: i,
    };
    const existing = await prisma.subscriptionPackage.findFirst({ where: { name: pkg.name } });
    if (existing) await prisma.subscriptionPackage.update({ where: { id: existing.id }, data });
    else await prisma.subscriptionPackage.create({ data: { ...data, createdByUserId: admin.id } });
  }
  return [`Packages: ${PACKAGES.map((p) => p.name).join(', ')} (buy in the app; dev-simulate-success pays)`];
}
