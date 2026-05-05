import { z } from 'zod';

const StringFromValueSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    return value;
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;

    const title = typeof record.title === 'string' ? record.title : '';
    const description =
      typeof record.description === 'string' ? record.description : '';
    const type = typeof record.type === 'string' ? record.type : '';

    return [title, description, type].filter(Boolean).join(' - ');
  }

  return value;
}, z.string());

const GeneralOfferObjectSchema = z.object({
  title: z.string(),
  description: z.string().nullable().default(null),
  type: z.string().nullable().default(null),
});

const GeneralOfferSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    return {
      title: value,
      description: null,
      type: 'GENERAL',
    };
  }

  return value;
}, GeneralOfferObjectSchema);

export const ProductExtractionSchema = z.object({
  platform: z.enum(['AMAZON', 'FLIPKART', 'MEESHO']),
  url: z.string().url(),

  product: z.object({
    title: z.string(),
    brand: z.string().nullable().default(null),
    description: z.string().nullable().default(null),
    category: z.string().nullable().default(null),
    images: z.array(z.string()).default([]),
    specifications: z.record(z.string(), z.string()).default({}),
  }),

  pricing: z.object({
    currentPriceText: z.string().nullable().default(null),
    currentPrice: z.number().nullable().default(null),
    originalPriceText: z.string().nullable().default(null),
    originalPrice: z.number().nullable().default(null),
    discountText: z.string().nullable().default(null),
  }),

  rating: z.object({
    ratingText: z.string().nullable().default(null),
    ratingValue: z.number().nullable().default(null),
    totalRatingsText: z.string().nullable().default(null),
    totalReviewsText: z.string().nullable().default(null),
  }),

  offers: z.object({
    coupons: z.array(StringFromValueSchema).default([]),
    bankOffers: z.array(StringFromValueSchema).default([]),
    exchangeOffers: z.array(StringFromValueSchema).default([]),
    noCostEmiOffers: z.array(StringFromValueSchema).default([]),
    generalOffers: z.array(GeneralOfferSchema).default([]),
  }),

  availability: z.object({
    inStock: z.boolean().nullable().default(null),
    availabilityText: z.string().nullable().default(null),
    deliveryText: z.string().nullable().default(null),
  }),

  seller: z.object({
    name: z.string().nullable().default(null),
    rating: z.preprocess((value) => {
      if (value === null || value === undefined) {
        return null;
      }

      if (typeof value === 'number') {
        return String(value);
      }

      return value;
    }, z.string().nullable().default(null)),
  }),

  insights: z.object({
    summary: z.string().nullable().default(null),
    keyHighlights: z.array(z.string()).default([]),
    bestFor: z.array(z.string()).default([]),
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    buyingRecommendation: z.string().nullable().default(null),
    dealQuality: z
      .enum(['POOR', 'FAIR', 'GOOD', 'EXCELLENT', 'UNKNOWN'])
      .default('UNKNOWN'),
    extractedSignals: z.array(z.string()).default([]),
  }),

  metadata: z.object({
    extractedAt: z.string(),
    source: z.literal('PLAYWRIGHT_LLM'),
    confidence: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  }),
});

export type ProductExtraction = z.infer<typeof ProductExtractionSchema>;
