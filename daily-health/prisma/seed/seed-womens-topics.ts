/**
 * Adds (or refreshes) only the women's health topic articles, without wiping the
 * rest of the demo data: `npm run db:seed:womens-topics`. The full `npm run db:seed`
 * adds them too. Refuses to run when APP_ENV=production.
 */
import '../../src/core/config/load-env-file.js';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnvironmentVariables } from '../../src/core/config/environment-variables.schema.js';
import { PrismaService } from '../../src/core/prisma/prisma.service.js';
import { PROVIDER_DEMO_EMAILS } from './seed-doctors-demo.js';
import { PERIOD_PAIN_TIP_TITLE } from './seed-staff-content-demo.js';
import { seedWomensTopicTips } from './seed-womens-topics-demo.js';

const config = new AppConfigService(parseEnvironmentVariables(process.env));
const prisma = new PrismaService(config);

try {
  if (config.isProduction) throw new Error('Refusing to seed demo data with APP_ENV=production');
  const added = await seedWomensTopicTips(prisma);
  // The older demo tip on period pain belongs to the period topic too.
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: PROVIDER_DEMO_EMAILS.admin } });
  await prisma.healthTip.updateMany({
    where: { createdByUserId: admin.id, category: 'WOMEN', title: PERIOD_PAIN_TIP_TITLE },
    data: { womensTopic: 'PERIOD' },
  });
  console.log(`Women's health topic articles seeded: ${added}`);
} finally {
  await prisma.$disconnect();
}
