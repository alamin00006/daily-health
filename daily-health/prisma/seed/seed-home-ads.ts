/**
 * Adds (or refreshes) only the demo home ads, without wiping the rest of the demo
 * data: `npm run db:seed:home-ads`. The full `npm run db:seed` adds them too.
 * Refuses to run when APP_ENV=production.
 */
import '../../src/core/config/load-env-file.js';
import { AppConfigService } from '../../src/core/config/app-config.service.js';
import { parseEnvironmentVariables } from '../../src/core/config/environment-variables.schema.js';
import { PrismaService } from '../../src/core/prisma/prisma.service.js';
import { S3CompatibleStorageService } from '../../src/core/storage/s3-compatible-storage.service.js';
import { StoredUploadsService } from '../../src/core/uploads/stored-uploads.service.js';
import { UploadedFileProcessorService } from '../../src/core/uploads/uploaded-file-processor.service.js';
import { seedHomeAdsDemo } from './seed-home-ads-demo.js';

const config = new AppConfigService(parseEnvironmentVariables(process.env));
const prisma = new PrismaService(config);

try {
  if (config.isProduction) throw new Error('Refusing to seed demo data with APP_ENV=production');
  const uploads = new StoredUploadsService(new S3CompatibleStorageService(config), config);
  const pictures = await seedHomeAdsDemo(prisma, uploads, new UploadedFileProcessorService());
  console.log(`Home ads seeded: 4 (with pictures: ${pictures})`);
} finally {
  await prisma.$disconnect();
}
