/**
 * Demo home ads (হোমের বিজ্ঞাপন): four small picture ads with our own art
 * (home-ad-art.ts). Re-runnable: earlier demo ads (same titles, made by the demo
 * admin) are replaced, pictures included.
 */
import sharp from 'sharp';
import type { PrismaService } from '../../src/core/prisma/prisma.service.js';
import type { StoredUploadsService } from '../../src/core/uploads/stored-uploads.service.js';
import type { UploadedFileProcessorService } from '../../src/core/uploads/uploaded-file-processor.service.js';
import { PROVIDER_DEMO_EMAILS } from './seed-doctors-demo.js';
import { HOME_AD_DEMO, homeAdSvg } from './home-ad-art.js';

const AD_IMAGE_MIME = 'image/webp';

/** Returns how many ads got a picture (0 when object storage is not reachable). */
export async function seedHomeAdsDemo(
  prisma: PrismaService,
  uploads: StoredUploadsService,
  processor: UploadedFileProcessorService,
): Promise<number> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: PROVIDER_DEMO_EMAILS.admin } });
  const titles = HOME_AD_DEMO.map((a) => a.title);
  const old = await prisma.homeAd.findMany({ where: { createdByUserId: admin.id, title: { in: titles } } });
  await prisma.homeAd.deleteMany({ where: { id: { in: old.map((a) => a.id) } } });

  let storageOk = true;
  for (const key of old.flatMap((a) => (a.imageStorageKey ? [a.imageStorageKey] : []))) {
    try {
      await uploads.remove(key, AD_IMAGE_MIME);
    } catch {
      storageOk = false;
    }
  }

  let withPicture = 0;
  for (const [i, art] of HOME_AD_DEMO.entries()) {
    let imageStorageKey: string | null = null;
    if (storageOk) {
      try {
        const png = await sharp(Buffer.from(homeAdSvg(art))).png().toBuffer();
        imageStorageKey = await uploads.store(await processor.process(png, { allowPdf: false }), 'public');
        withPicture++;
      } catch (error) {
        storageOk = false;
        const reason = error instanceof Error ? error.message.split(/\r?\n/)[0] : String(error);
        console.warn(`Object storage not reachable (${reason}); demo ads are made without pictures.`);
      }
    }
    await prisma.homeAd.create({
      data: {
        title: art.title,
        imageStorageKey,
        linkType: 'SCREEN',
        linkValue: art.link,
        sortOrder: (i + 1) * 10,
        createdByUserId: admin.id,
      },
    });
  }
  return withPicture;
}
