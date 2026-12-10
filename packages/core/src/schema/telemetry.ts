import { z } from 'zod';

export const KairoSdkInitializedEventSchema = z.object({
  type: z.literal('kairo_sdk_initialized'),
  platform: z.enum(['desktop', 'mobile']),
  theme: z.enum(['light', 'dark', 'system']),
  status: z.enum(['success', 'error']),
  init_duration_ms: z.number().nonnegative(),
});

export const KairoQuerySubmittedEventSchema = z.object({
  type: z.literal('kairo_query_submitted'),
  session_id: z.string(),
  viewport: z.enum(['desktop', 'mobile']),
  has_attachments: z.boolean(),
  offline_queued: z.boolean(),
});

export const KairoCitationOpenedEventSchema = z.object({
  type: z.literal('kairo_citation_opened'),
  session_id: z.string(),
  citation_index: z.number().int().positive(),
  source_type: z.string(),
  viewport: z.enum(['desktop', 'mobile']),
});

export const KairoRetrievalEmptyEventSchema = z.object({
  type: z.literal('kairo_retrieval_empty'),
  session_id: z.string(),
  threshold: z.number().min(0).max(1),
  fallback_shown: z.boolean(),
});

export const KairoDocIngestedEventSchema = z.object({
  type: z.literal('kairo_doc_ingested'),
  file_ext: z.string(),
  file_size_bytes: z.number().nonnegative(),
  chunk_count: z.number().int().nonnegative(),
  status: z.enum(['indexed', 'rejected']),
});

export const KairoMarketingCtaClickedEventSchema = z.object({
  type: z.literal('kairo_marketing_cta_clicked'),
  cta_id: z.string(),
  framework_tab: z.string(),
  viewport: z.enum(['desktop', 'mobile']),
});

export const KairoTelemetryEventSchema = z.discriminatedUnion('type', [
  KairoSdkInitializedEventSchema,
  KairoQuerySubmittedEventSchema,
  KairoCitationOpenedEventSchema,
  KairoRetrievalEmptyEventSchema,
  KairoDocIngestedEventSchema,
  KairoMarketingCtaClickedEventSchema,
]);

export type KairoTelemetryEvent = z.infer<typeof KairoTelemetryEventSchema>;
