import type { EmbeddingAdapter, LLMProviderAdapter } from '../adapters/types.js';
import type { HistoryTurn } from '../schema/api.js';

const MOCK_EMBEDDING_DIM = 256;

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function l2Normalize(vec: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

/**
 * Deterministic 256-dimensional signed-trigram + token feature-hashing embedder.
 * Produces reproducible L2-normalized vectors for offline/CI/demo retrieval.
 */
export class MockEmbeddingAdapter implements EmbeddingAdapter {
  readonly dimensions = MOCK_EMBEDDING_DIM;

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => this.embedOne(text));
  }

  embedOne(text: string): number[] {
    const vec = new Array<number>(this.dimensions).fill(0);
    const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
    const tokens = normalized.split(/\s+/).filter((t) => t.length > 1);

    for (const token of tokens) {
      const tokenHash = fnv1aHash(`tok:${token}`);
      const idx = tokenHash % this.dimensions;
      const sign = (tokenHash & 1) === 0 ? 1 : -1;
      vec[idx] += sign * 2.0;

      // Character trigrams for partial/morphological overlap
      if (token.length >= 3) {
        for (let i = 0; i <= token.length - 3; i++) {
          const tri = token.slice(i, i + 3);
          const triHash = fnv1aHash(`tri:${tri}`);
          const triIdx = triHash % this.dimensions;
          const triSign = (triHash & 1) === 0 ? 1 : -1;
          vec[triIdx] += triSign * 0.5;
        }
      }
    }

    return l2Normalize(vec);
  }
}

interface ParsedPromptChunk {
  id: string;
  title: string;
  text: string;
}

function extractContextChunks(systemPrompt: string): ParsedPromptChunk[] {
  const chunks: ParsedPromptChunk[] = [];
  const chunkRegex = /<chunk\s+id="([^"]+)"\s+title="([^"]*)"[^>]*>([\s\S]*?)<\/chunk>/g;
  let match: RegExpExecArray | null;
  while ((match = chunkRegex.exec(systemPrompt)) !== null) {
    chunks.push({
      id: match[1],
      title: match[2],
      text: match[3].trim(),
    });
  }
  return chunks;
}

/**
 * Deterministic mock LLM provider that synthesizes a grounded answer from
 * `<context>` chunks with inline `[1]..[k]` citations.
 */
export class MockLLMProvider implements LLMProviderAdapter {
  private readonly chunkDelayMs: number;

  constructor(options?: { chunkDelayMs?: number }) {
    this.chunkDelayMs = options?.chunkDelayMs ?? 15;
  }

  async *streamChat(params: {
    systemPrompt: string;
    messages: HistoryTurn[];
    signal?: AbortSignal;
  }): AsyncIterable<string> {
    const chunks = extractContextChunks(params.systemPrompt);
    const response =
      chunks.length === 0
        ? 'I could not find supporting information for that in the indexed knowledge base.'
        : this.buildGroundedSynthesis(chunks);

    const words = response.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 2) {
      if (params.signal?.aborted) {
        return;
      }
      const token = (words[i] ?? '') + (words[i + 1] ?? '');
      if (token) {
        yield token;
      }
      if (this.chunkDelayMs > 0) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, this.chunkDelayMs);
          if (params.signal) {
            const onAbort = () => {
              clearTimeout(timer);
              resolve();
            };
            params.signal.addEventListener('abort', onAbort, { once: true });
          }
        });
      }
    }
  }

  private buildGroundedSynthesis(chunks: ParsedPromptChunk[]): string {
    const topChunks = chunks.slice(0, 3);
    const sentences = topChunks.map((chunk) => {
      const cleaned = chunk.text.replace(/^#{1,6}\s+.*$/gm, '').replace(/\s+/g, ' ').trim();
      const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] || cleaned;
      const concise =
        firstSentence.length > 220 ? firstSentence.slice(0, 217).trimEnd() + '...' : firstSentence;
      return `${concise} [${chunk.id}]`;
    });
    return sentences.join(' ');
  }
}
