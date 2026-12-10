import type { VectorStoreAdapter } from '@kairo/core/adapters';
import type { DocumentVisibility, UserRole } from '@kairo/core/schema';
import type { IngestionService } from '../services/ingestionService.js';

export const DEFAULT_KAIRO_DOCS: Array<{
  id: string;
  filename: string;
  content: string;
  visibility?: DocumentVisibility;
  allowedRoles?: UserRole[];
}> = [
  {
    id: 'kairo-overview',
    filename: 'kairo-overview.md',
    visibility: 'public',
    content: `# Kairo RAG SDK Overview

## Grounded Retrieval-Augmented Generation
Kairo is a zero-Docker RAG AI Agent Chatbot SDK and server runtime. Every assistant response is strictly grounded in indexed knowledge-base excerpts with inline numeric citations [1], [2], and [3].

## Zero-Hallucination Threshold Gate
Before invoking any language model, Kairo scores candidate chunks using hybrid dense vector cosine similarity (weight 0.6) and BM25 lexical matching (weight 0.4). If no chunk meets the configured minConfidence threshold (default 0.25), Kairo short-circuits with a retrieval_empty event instead of fabricating an answer.

## Supported Document Formats
Kairo ingests Markdown (.md), plain text (.txt), JSON (.json), and text-based PDF (.pdf) files up to 5 MB. Scanned or image-only PDFs with no extractable text are rejected with EMPTY_PDF_TEXT.`,
  },
  {
    id: 'kairo-sdk-quickstart',
    filename: 'kairo-sdk-quickstart.md',
    visibility: 'public',
    content: `# Kairo SDK Quickstart & Configuration

## React Component Integration
Install @kairo/react and @kairo/core to mount the declarative <KairoChat /> component. Configure agentName, modelProvider ('mock' | 'openai' | 'anthropic' | 'gemini' | 'ollama'), knowledgeSources, and theme ('light' | 'dark' | 'system').

## Universal Web Component
Use @kairo/embed to mount <kairo-chat> inside an isolated Shadow DOM or call Kairo.init(config) from any framework or static HTML page.

## Security & API Key Isolation
Provider API keys such as OPENAI_API_KEY, ANTHROPIC_API_KEY, and GEMINI_API_KEY reside strictly in apps/server environment variables and are never stored or bundled in client SDKs.`,
  },
  {
    id: 'kairo-streaming-webhooks',
    filename: 'kairo-streaming-architecture.md',
    visibility: 'public',
    content: `# Streaming Protocol & Resilience

## Server-Sent Events (SSE)
POST /api/v1/chat/stream emits typed SSE frames: step (retrieval and synthesis progress), token (streamed response deltas), citations (verified source excerpts), retrieval_empty (zero-hallucination fallback), error, and done.

## Offline Queue & Demo Replay
When the browser is offline, @kairo/core queues pending prompts in IndexedDB (kairo-db) with localStorage and in-memory fallbacks. If the server is unreachable or rate-limited (HTTP 429), the showcase enters Demo Replay Mode automatically.

## Rate Limiting & Timeouts
Each streaming request is bounded by an AbortController timeout (default 15000 ms) and IP-based rate limiting to prevent unbounded consumption.`,
  },
  {
    id: 'internal-staff-escalation',
    filename: 'internal-staff-escalation.md',
    visibility: 'internal',
    allowedRoles: ['staff', 'admin'],
    content: `# Internal Hospital Clinical Escalation Protocol

## Rapid Response Team (RRT) Activation
Staff must activate the Rapid Response Team via internal paging extension 4401 whenever a patient exhibits acute hemodynamic instability, acute respiratory distress, or sudden neurological deficit.

## Shift Handoff & ICU Transfer Criteria
Charge nurses must document SBAR handoff notes in the internal clinical bridge console and notify the attending hospitalist on duty before initiating telemetry or ICU bed transfers.`,
  },
];

export async function seedDefaultKairoDocs(
  vectorStore: VectorStoreAdapter,
  ingestionService: IngestionService
): Promise<number> {
  const existing = await vectorStore.listDocuments();
  if (existing.length > 0) {
    return 0;
  }

  let seeded = 0;
  for (const doc of DEFAULT_KAIRO_DOCS) {
    await ingestionService.ingestDocument({
      documentId: doc.id,
      filename: doc.filename,
      data: doc.content,
      visibility: doc.visibility,
      allowedRoles: doc.allowedRoles,
    });
    seeded++;
  }
  return seeded;
}
