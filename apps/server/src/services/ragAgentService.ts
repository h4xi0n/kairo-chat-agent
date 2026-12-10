import { randomUUID } from 'node:crypto';
import type { VectorStoreAdapter } from '@kairo/core/adapters';
import { buildGroundedPrompt, mapCitations } from '@kairo/core/rag';
import {
  DEFAULT_MIN_CONFIDENCE,
  DEFAULT_TOP_K,
  type ChatStreamRequest,
  type DomainPreset,
  type ModelProvider,
  type SSEEvent,
  type UserRole,
} from '@kairo/core/schema';
import {
  detectEmergencyTriage,
  redactPhi,
  redactSecrets,
  scanOutputLeakage,
} from '@kairo/core/security';
import {
  ProviderUpstreamError,
  type ProviderResolver,
  type ResolvedProvider,
} from '../adapters/llmProviders.js';

const STREAM_HOLDBACK_CHARS = 64;

export interface StreamChatOptions {
  roles?: UserRole[];
  domainPreset?: DomainPreset;
}

export class RagAgentService {
  constructor(
    private readonly vectorStore: VectorStoreAdapter,
    private readonly providerResolver: ProviderResolver,
    private readonly defaultDomainPreset: DomainPreset = 'healthcare'
  ) {}

  resolveProvider(requestedProvider?: ModelProvider): ResolvedProvider {
    return this.providerResolver(requestedProvider);
  }

  async streamChat(
    request: ChatStreamRequest,
    emit: (event: SSEEvent) => Promise<void> | void,
    signal: AbortSignal,
    resolvedProvider?: ResolvedProvider,
    options: StreamChatOptions = {}
  ): Promise<void> {
    const resolved = resolvedProvider ?? this.resolveProvider(request.provider);
    const roles: UserRole[] =
      options.roles && options.roles.length > 0 ? options.roles : ['patient'];
    const domainPreset: DomainPreset = options.domainPreset ?? this.defaultDomainPreset;
    const topK = request.topK ?? DEFAULT_TOP_K;
    const minScore = request.minScore ?? DEFAULT_MIN_CONFIDENCE;
    const retrievalStepId = `step_${randomUUID()}`;
    const synthesisStepId = `step_${randomUUID()}`;

    try {
      // Deterministic pre-LLM emergency triage gate
      const triage = detectEmergencyTriage(request.message);
      if (triage.isEmergency && triage.guidance) {
        await emit({
          event: 'step',
          data: {
            stepId: `step_${randomUUID()}`,
            type: 'tool',
            label: 'Emergency triage check',
            status: 'done',
            detail: `Acute trigger detected (${triage.category ?? 'emergency'})`,
          },
        });
        await emit({
          event: 'token',
          data: { delta: triage.guidance },
        });
        await emit({
          event: 'done',
          data: { finishReason: 'stop' },
        });
        return;
      }

      const sanitizedMessage = redactPhi(request.message);
      const sanitizedHistory = request.history?.map((turn) => ({
        ...turn,
        content: redactPhi(turn.content),
      }));

      await emit({
        event: 'step',
        data: {
          stepId: retrievalStepId,
          type: 'retrieval',
          label: 'Searching knowledge base',
          status: 'running',
        },
      });

      const [queryEmbedding] = await resolved.embedding.embed([sanitizedMessage]);
      const candidates = await this.vectorStore.query(
        sanitizedMessage,
        queryEmbedding ?? [],
        topK,
        undefined,
        roles
      );
      const filteredChunks = candidates.filter((chunk) => chunk.score >= minScore);

      if (signal.aborted) {
        await emit({ event: 'done', data: { finishReason: 'aborted' } });
        return;
      }

      if (filteredChunks.length === 0) {
        await emit({
          event: 'step',
          data: {
            stepId: retrievalStepId,
            type: 'retrieval',
            label: 'Searching knowledge base',
            status: 'done',
            detail: '0 chunks above threshold',
          },
        });
        await emit({
          event: 'retrieval_empty',
          data: {
            message:
              'No supporting sources were found in the indexed knowledge base for this query.',
            threshold: minScore,
          },
        });
        await emit({
          event: 'done',
          data: { finishReason: 'empty' },
        });
        return;
      }

      await emit({
        event: 'step',
        data: {
          stepId: retrievalStepId,
          type: 'retrieval',
          label: 'Searching knowledge base',
          status: 'done',
          detail: `${filteredChunks.length} chunk${filteredChunks.length === 1 ? '' : 's'} matched`,
        },
      });

      await emit({
        event: 'step',
        data: {
          stepId: synthesisStepId,
          type: 'synthesis',
          label: 'Synthesizing grounded answer',
          status: 'running',
        },
      });

      const systemPrompt = buildGroundedPrompt({
        chunks: filteredChunks,
        history: sanitizedHistory,
        userQuery: sanitizedMessage,
        domainPreset,
      });

      let fullResponse = '';
      let pendingBuffer = '';
      let emittedAnyToken = false;

      const emitSafeChunk = async (text: string) => {
        if (!text) return;
        emittedAnyToken = true;
        fullResponse += text;
        await emit({
          event: 'token',
          data: { delta: text },
        });
      };

      const streamFrom = async (llm: ResolvedProvider['llm']) => {
        pendingBuffer = '';
        for await (const rawDelta of llm.streamChat({
          systemPrompt,
          messages: [{ role: 'user', content: sanitizedMessage }],
          signal,
        })) {
          if (signal.aborted) {
            return;
          }
          pendingBuffer += rawDelta.replace(/\r/g, '');
          pendingBuffer = scanOutputLeakage(pendingBuffer).content;

          if (pendingBuffer.length > STREAM_HOLDBACK_CHARS) {
            const cutIndex = pendingBuffer.length - STREAM_HOLDBACK_CHARS;
            const safePrefix = pendingBuffer.slice(0, cutIndex);
            pendingBuffer = pendingBuffer.slice(cutIndex);
            await emitSafeChunk(safePrefix);
          }
        }

        if (!signal.aborted && pendingBuffer.length > 0) {
          const finalScanned = scanOutputLeakage(pendingBuffer).content;
          pendingBuffer = '';
          await emitSafeChunk(finalScanned);
        }
      };

      try {
        await streamFrom(resolved.llm);
      } catch (err) {
        if (
          !signal.aborted &&
          !emittedAnyToken &&
          err instanceof ProviderUpstreamError &&
          err.retryable &&
          resolved.fallbackLlm
        ) {
          await streamFrom(resolved.fallbackLlm);
        } else {
          throw err;
        }
      }

      if (signal.aborted) {
        await emit({
          event: 'step',
          data: {
            stepId: synthesisStepId,
            type: 'synthesis',
            label: 'Synthesizing grounded answer',
            status: 'error',
            detail: 'Request aborted',
          },
        });
        await emit({ event: 'done', data: { finishReason: 'aborted' } });
        return;
      }

      const { citations } = mapCitations(fullResponse, filteredChunks);

      await emit({
        event: 'step',
        data: {
          stepId: synthesisStepId,
          type: 'synthesis',
          label: 'Synthesizing grounded answer',
          status: 'done',
        },
      });

      await emit({
        event: 'citations',
        data: { citations },
      });

      await emit({
        event: 'done',
        data: { finishReason: 'stop' },
      });
    } catch (err) {
      const isAbort =
        signal.aborted || (err instanceof Error && err.name === 'AbortError');
      if (isAbort) {
        await emit({ event: 'done', data: { finishReason: 'aborted' } });
        return;
      }

      const isUpstream = err instanceof ProviderUpstreamError;
      const rawMessage = err instanceof Error ? err.message : 'Stream failed.';
      await emit({
        event: 'error',
        data: {
          code: isUpstream ? 'PROVIDER_UNAVAILABLE' : 'STREAM_ERROR',
          message: redactPhi(redactSecrets(rawMessage)),
          retryable: isUpstream ? err.retryable : false,
        },
      });
      await emit({
        event: 'done',
        data: { finishReason: 'error' },
      });
    }
  }
}
