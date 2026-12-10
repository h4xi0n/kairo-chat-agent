import { z } from 'zod';

export const AgentStepTypeSchema = z.enum(['retrieval', 'tool', 'synthesis']);
export type AgentStepType = z.infer<typeof AgentStepTypeSchema>;

export const AgentStepStatusSchema = z.enum(['running', 'done', 'error']);
export type AgentStepStatus = z.infer<typeof AgentStepStatusSchema>;

export const AgentStepSchema = z.object({
  id: z.string().min(1),
  type: AgentStepTypeSchema,
  label: z.string().min(1),
  status: AgentStepStatusSchema,
  durationMs: z.number().nonnegative().optional(),
  detail: z.string().optional(),
});
export type AgentStep = z.infer<typeof AgentStepSchema>;

export const CitationSchema = z.object({
  index: z.number().int().min(1),
  documentId: z.string().min(1),
  title: z.string().min(1),
  score: z.number().min(0).max(1),
  excerpt: z.string(),
  location: z.string().optional(),
});
export type Citation = z.infer<typeof CitationSchema>;

export const MessageRoleSchema = z.enum(['user', 'assistant', 'system']);
export type MessageRole = z.infer<typeof MessageRoleSchema>;

export const MessageStatusSchema = z.enum([
  'streaming',
  'complete',
  'error',
  'queued',
]);
export type MessageStatus = z.infer<typeof MessageStatusSchema>;

export const ChatMessageSchema = z.object({
  id: z.string().min(1),
  role: MessageRoleSchema,
  content: z.string(),
  status: MessageStatusSchema,
  steps: z.array(AgentStepSchema).optional(),
  citations: z.array(CitationSchema).optional(),
  errorMessage: z.string().optional(),
  createdAt: z.number().nonnegative(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatSessionSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  createdAt: z.number().nonnegative(),
  updatedAt: z.number().nonnegative(),
  messages: z.array(ChatMessageSchema),
});
export type ChatSession = z.infer<typeof ChatSessionSchema>;

export const SupportedExtensionSchema = z.enum(['.md', '.txt', '.json', '.pdf']);
export type SupportedExtension = z.infer<typeof SupportedExtensionSchema>;

export const UserRoleSchema = z.enum(['patient', 'staff', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const DocumentVisibilitySchema = z.enum(['public', 'internal', 'restricted']);
export type DocumentVisibility = z.infer<typeof DocumentVisibilitySchema>;

export const DEFAULT_ALLOWED_ROLES_BY_VISIBILITY: Record<DocumentVisibility, readonly UserRole[]> = {
  public: ['patient', 'staff', 'admin'],
  internal: ['staff', 'admin'],
  restricted: ['admin'],
};

/**
 * Resolves the effective allowed roles for a document or chunk.
 * Defaults to least-privilege role mapping based on visibility ('public' if omitted).
 */
export function resolveAllowedRoles(
  visibility?: DocumentVisibility,
  allowedRoles?: readonly UserRole[]
): UserRole[] {
  if (allowedRoles && allowedRoles.length > 0) {
    return [...allowedRoles];
  }
  return [...DEFAULT_ALLOWED_ROLES_BY_VISIBILITY[visibility ?? 'public']];
}

export const IngestedDocumentSchema = z.object({
  id: z.string().min(1),
  filename: z.string().min(1),
  ext: SupportedExtensionSchema,
  sizeBytes: z.number().int().nonnegative(),
  chunkCount: z.number().int().nonnegative(),
  status: z.enum(['processing', 'indexed', 'rejected']),
  error: z.string().optional(),
  indexedAt: z.number().nonnegative().optional(),
  visibility: DocumentVisibilitySchema.optional(),
  allowedRoles: z.array(UserRoleSchema).optional(),
});
export type IngestedDocument = z.infer<typeof IngestedDocumentSchema>;

export const PendingPromptSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  prompt: z.string().min(1),
  createdAt: z.number().nonnegative(),
});
export type PendingPrompt = z.infer<typeof PendingPromptSchema>;

export const DocumentChunkSchema = z.object({
  id: z.string().min(1),
  documentId: z.string().min(1),
  chunkIndex: z.number().int().nonnegative(),
  title: z.string().min(1),
  location: z.string().min(1),
  content: z.string(),
  createdAt: z.number().nonnegative(),
  embedding: z.array(z.number()).optional(),
  visibility: DocumentVisibilitySchema.optional(),
  allowedRoles: z.array(UserRoleSchema).optional(),
});
export type DocumentChunk = z.infer<typeof DocumentChunkSchema>;
