import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception.js';
import { PrismaService } from '../../core/prisma/prisma.service.js';
import { StoredUploadsService } from '../../core/uploads/stored-uploads.service.js';
import { UploadedFileProcessorService } from '../../core/uploads/uploaded-file-processor.service.js';
import type { HomeAd, Prisma } from '../../generated/prisma/client.js';
import {
  HOME_AD_LIMIT,
  type CreateHomeAdRequest,
  type HomeAdResponse,
  type StaffHomeAdResponse,
  type UpdateHomeAdRequest,
} from '../../shared-contracts/content.contract.js';
import { ContentErrorCode } from './content-error-codes.js';

const AD_IMAGE_MIME = 'image/webp';

/** হোমের বিজ্ঞাপন: admins add small picture ads; the app shows the live ones on home. */
@Injectable()
export class HomeAdsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploads: StoredUploadsService,
    private readonly processor: UploadedFileProcessorService,
  ) {}

  /** What the app shows now: active, with a picture, within its dates, first HOME_AD_LIMIT. */
  async listLive(): Promise<HomeAdResponse[]> {
    const now = new Date();
    const rows = await this.prisma.homeAd.findMany({
      where: {
        isActive: true,
        imageStorageKey: { not: null },
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: HOME_AD_LIMIT,
    });
    return rows.map((r) => this.view(r));
  }

  async staffList(): Promise<StaffHomeAdResponse[]> {
    const rows = await this.prisma.homeAd.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });
    const live = new Set((await this.listLive()).map((a) => a.id));
    return rows.map((r) => this.staffView(r, live.has(r.id)));
  }

  async create(userId: string, input: CreateHomeAdRequest): Promise<StaffHomeAdResponse> {
    const row = await this.prisma.homeAd.create({
      data: {
        title: input.title,
        linkType: input.linkType,
        linkValue: input.linkType === 'NONE' ? null : input.linkValue,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        createdByUserId: userId,
      },
    });
    return this.staffGet(row.id);
  }

  async update(adId: string, input: UpdateHomeAdRequest): Promise<StaffHomeAdResponse> {
    const row = await this.require(adId);
    const startsAt = input.startsAt !== undefined ? input.startsAt && new Date(input.startsAt) : row.startsAt;
    const endsAt = input.endsAt !== undefined ? input.endsAt && new Date(input.endsAt) : row.endsAt;
    if (startsAt && endsAt && endsAt <= startsAt) {
      throw new AppException('VALIDATION_FAILED', 'The end must be after the start', HttpStatus.BAD_REQUEST);
    }
    const data: Prisma.HomeAdUpdateInput = {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.linkType !== undefined
        ? { linkType: input.linkType, linkValue: input.linkType === 'NONE' ? null : input.linkValue }
        : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      startsAt,
      endsAt,
    };
    await this.prisma.homeAd.update({ where: { id: adId }, data });
    return this.staffGet(adId);
  }

  async setImage(adId: string, file: Buffer): Promise<StaffHomeAdResponse> {
    const row = await this.require(adId);
    const processed = await this.processor.process(file, { allowPdf: false });
    const storageKey = await this.uploads.store(processed, 'public');
    try {
      await this.prisma.homeAd.update({ where: { id: adId }, data: { imageStorageKey: storageKey } });
    } catch (error) {
      await this.uploads.remove(storageKey, processed.mimeType);
      throw error;
    }
    if (row.imageStorageKey) await this.uploads.remove(row.imageStorageKey, AD_IMAGE_MIME);
    return this.staffGet(adId);
  }

  async remove(adId: string): Promise<void> {
    const row = await this.require(adId);
    await this.prisma.homeAd.delete({ where: { id: adId } });
    if (row.imageStorageKey) await this.uploads.remove(row.imageStorageKey, AD_IMAGE_MIME);
  }

  private async staffGet(adId: string): Promise<StaffHomeAdResponse> {
    const row = await this.require(adId);
    const live = (await this.listLive()).some((a) => a.id === adId);
    return this.staffView(row, live);
  }

  private async require(adId: string): Promise<HomeAd> {
    const row = await this.prisma.homeAd.findUnique({ where: { id: adId } });
    if (!row) {
      throw new AppException(ContentErrorCode.HOME_AD_NOT_FOUND, 'Ad not found', HttpStatus.NOT_FOUND);
    }
    return row;
  }

  private view(row: HomeAd): HomeAdResponse {
    return {
      id: row.id,
      title: row.title,
      imageUrl: row.imageStorageKey ? this.uploads.thumbnailUrl(row.imageStorageKey, 800) : null,
      linkType: row.linkType,
      linkValue: row.linkValue,
    };
  }

  private staffView(row: HomeAd, isLive: boolean): StaffHomeAdResponse {
    return {
      ...this.view(row),
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      startsAt: row.startsAt?.toISOString() ?? null,
      endsAt: row.endsAt?.toISOString() ?? null,
      isLive,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
