import { z } from 'zod';
import { paginationQuerySchema } from './common-fields.contract.js';
import type { ProviderSummaryResponse } from './doctors.contract.js';

/**
 * Health tips (স্বাস্থ্য টিপস) on home: written and published by staff in the
 * panel, optionally credited to a doctor. Anyone, guests too, can read
 * published tips.
 */
export const tipCategorySchema = z.enum(['GENERAL', 'NUTRITION', 'WOMEN', 'CHILD', 'MENTAL']);
export type TipCategory = z.infer<typeof tipCategorySchema>;

/**
 * Topics of the women's health landing page (owner's design, 2026-12-03). A WOMEN tip
 * with a topic is listed on that topic's page in the app; tips of other categories
 * never carry one (the API clears it).
 */
export const womensTopicSchema = z.enum([
  'PERIOD',
  'REPRODUCTIVE',
  'NUTRITION_FITNESS',
  'PREVENTION',
  'MIND',
  'LIFE_STAGES',
]);
export type WomensTopic = z.infer<typeof womensTopicSchema>;

export const tipStatusSchema = z.enum(['DRAFT', 'PUBLISHED']);
export type TipStatus = z.infer<typeof tipStatusSchema>;

export interface HealthTipResponse {
  id: string;
  title: string;
  body: string;
  category: TipCategory;
  /** Only on WOMEN tips: which women's health topic page lists it. */
  womensTopic: WomensTopic | null;
  /** 800px WebP for the detail screen; null without a picture. */
  imageUrl: string | null;
  /** 200px WebP for cards. */
  imageThumbnailUrl: string | null;
  author: Pick<ProviderSummaryResponse, 'id' | 'type' | 'displayName' | 'designation' | 'avatarThumbnailUrl'> | null;
  publishedAt: string | null;
}

/** Staff view: also drafts and timestamps. */
export interface StaffHealthTipResponse extends HealthTipResponse {
  status: TipStatus;
  createdAt: string;
  updatedAt: string;
  createdByName: string | null;
}

// GET /api/v1/health-tips?category=&womensTopic=
export const listHealthTipsQuerySchema = paginationQuerySchema.extend({
  category: tipCategorySchema.optional(),
  womensTopic: womensTopicSchema.optional(),
});
export type ListHealthTipsQuery = z.infer<typeof listHealthTipsQuerySchema>;

// GET /api/v1/staff/health-tips?status=
export const listStaffHealthTipsQuerySchema = paginationQuerySchema.extend({
  status: tipStatusSchema.optional(),
  category: tipCategorySchema.optional(),
  womensTopic: womensTopicSchema.optional(),
});
export type ListStaffHealthTipsQuery = z.infer<typeof listStaffHealthTipsQuerySchema>;

const healthTipFields = z.object({
  title: z.string().trim().min(5).max(120),
  body: z.string().trim().min(20).max(5000),
  category: tipCategorySchema,
  /** Women's health topic page; only with category WOMEN (cleared otherwise). */
  womensTopic: womensTopicSchema.nullable().optional(),
  /** Credit a verified provider (their name shows on the tip). */
  authorProviderId: z.uuid().nullable().optional(),
});

// POST /api/v1/staff/health-tips (always a draft)
export const createHealthTipRequestSchema = healthTipFields.refine(
  (body) => !body.womensTopic || body.category === 'WOMEN',
  { message: "A women's health topic needs the category WOMEN", path: ['womensTopic'] },
);
export type CreateHealthTipRequest = z.infer<typeof createHealthTipRequestSchema>;

// PATCH /api/v1/staff/health-tips/:tipId
export const updateHealthTipRequestSchema = healthTipFields
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'Send at least one field' });
export type UpdateHealthTipRequest = z.infer<typeof updateHealthTipRequestSchema>;

// ---------------------------------------------------------------------------
// Home ads (হোমের বিজ্ঞাপন)
// ---------------------------------------------------------------------------

/**
 * Small picture ads on the app's home, under the greeting (owner's decision,
 * 2026-12-03): two to a row, at most HOME_AD_LIMIT at a time. Admins upload the
 * picture and pick what a tap opens in the panel.
 */
export const HOME_AD_LIMIT = 4;

/** NONE: just a picture. SCREEN: one of HOME_AD_SCREENS. DOCTOR: a provider's page. URL: an https link. */
export const homeAdLinkTypeSchema = z.enum(['NONE', 'SCREEN', 'DOCTOR', 'URL']);
export type HomeAdLinkType = z.infer<typeof homeAdLinkTypeSchema>;

/** App screens an ad may open (paths of the mobile app). */
export const HOME_AD_SCREENS = [
  '/packages',
  '/quick-consult',
  '/doctors',
  '/diet',
  '/womens-hub',
  '/health',
  '/medicine',
  '/tips',
  '/appointments',
] as const;
export type HomeAdScreen = (typeof HOME_AD_SCREENS)[number];

export interface HomeAdResponse {
  id: string;
  title: string;
  /** 800px WebP; ads without a picture are never shown in the app. */
  imageUrl: string | null;
  linkType: HomeAdLinkType;
  /** The screen path, provider id or https URL; null with NONE. */
  linkValue: string | null;
}

export interface StaffHomeAdResponse extends HomeAdResponse {
  sortOrder: number;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  /** Active, has a picture and is within its dates right now. */
  isLive: boolean;
  updatedAt: string;
}

const homeAdFields = z.object({
  title: z.string().trim().min(2).max(80),
  linkType: homeAdLinkTypeSchema,
  linkValue: z.string().trim().max(500).nullable(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
});

const homeAdLinkOk = (v: { linkType?: HomeAdLinkType; linkValue?: string | null }) => {
  if (v.linkType === undefined) return v.linkValue === undefined;
  switch (v.linkType) {
    case 'NONE':
      return !v.linkValue;
    case 'SCREEN':
      return (HOME_AD_SCREENS as readonly string[]).includes(v.linkValue ?? '');
    case 'DOCTOR':
      return z.uuid().safeParse(v.linkValue).success;
    case 'URL':
      return /^https:\/\/\S+$/.test(v.linkValue ?? '');
  }
};
const homeAdDatesOk = (v: { startsAt?: string | null; endsAt?: string | null }) =>
  !v.startsAt || !v.endsAt || new Date(v.endsAt) > new Date(v.startsAt);
const LINK_MESSAGE = 'Pick an app screen, a provider id or an https link that matches the link type';
const DATES_MESSAGE = 'The end must be after the start';

export const createHomeAdRequestSchema = homeAdFields
  .extend({
    linkType: homeAdLinkTypeSchema.default('NONE'),
    linkValue: z.string().trim().max(500).nullable().default(null),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
    isActive: z.boolean().default(true),
    startsAt: z.iso.datetime({ offset: true }).nullable().default(null),
    endsAt: z.iso.datetime({ offset: true }).nullable().default(null),
  })
  .refine(homeAdLinkOk, { path: ['linkValue'], message: LINK_MESSAGE })
  .refine(homeAdDatesOk, { path: ['endsAt'], message: DATES_MESSAGE });
export type CreateHomeAdRequest = z.infer<typeof createHomeAdRequestSchema>;

/** The link type and value change together. */
export const updateHomeAdRequestSchema = homeAdFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to change' })
  .refine((v) => (v.linkType === undefined) === (v.linkValue === undefined), {
    path: ['linkValue'],
    message: 'Send the link type and value together',
  })
  .refine(homeAdLinkOk, { path: ['linkValue'], message: LINK_MESSAGE })
  .refine(homeAdDatesOk, { path: ['endsAt'], message: DATES_MESSAGE });
export type UpdateHomeAdRequest = z.infer<typeof updateHomeAdRequestSchema>;
