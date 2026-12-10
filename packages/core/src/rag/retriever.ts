import type { RetrievedChunk } from '../adapters/types.js';
import {
  resolveAllowedRoles,
  type DocumentChunk,
  type DocumentVisibility,
  type UserRole,
} from '../schema/entities.js';
import { DEFAULT_MIN_CONFIDENCE, DEFAULT_TOP_K } from '../schema/api.js';

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'has',
  'he',
  'in',
  'is',
  'it',
  'its',
  'of',
  'on',
  'or',
  'that',
  'the',
  'to',
  'was',
  'were',
  'will',
  'with',
  'what',
  'when',
  'where',
  'which',
  'who',
  'how',
  'do',
  'does',
  'did',
  'can',
  'could',
  'should',
  'would',
]);

export function tokenizeForBm25(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Computes BM25 (k1 = 1.5, b = 0.75) scores for a query across documents,
 * min-max normalized to [0, 1].
 */
export function computeBm25Scores(query: string, documents: string[]): number[] {
  if (documents.length === 0) return [];
  const queryTerms = tokenizeForBm25(query);
  if (queryTerms.length === 0) return documents.map(() => 0);

  const docTokens = documents.map((doc) => tokenizeForBm25(doc));
  const totalLen = docTokens.reduce((sum, toks) => sum + toks.length, 0);
  const avgDocLen = totalLen / documents.length || 1;
  const k1 = 1.5;
  const b = 0.75;

  const docFreq = new Map<string, number>();
  for (const toks of docTokens) {
    const unique = new Set(toks);
    for (const term of unique) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  const rawScores = docTokens.map((toks) => {
    if (toks.length === 0) return 0;
    const tfMap = new Map<string, number>();
    for (const t of toks) {
      tfMap.set(t, (tfMap.get(t) ?? 0) + 1);
    }

    let score = 0;
    const N = documents.length;
    for (const qTerm of queryTerms) {
      const df = docFreq.get(qTerm) ?? 0;
      if (df === 0) continue;
      // Add-1 smoothed IDF so single-document corpora still score positive
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const tf = tfMap.get(qTerm) ?? 0;
      if (tf === 0) continue;
      const denom = tf + k1 * (1 - b + b * (toks.length / avgDocLen));
      score += idf * ((tf * (k1 + 1)) / denom);
    }
    return score;
  });

  const maxScore = Math.max(...rawScores);
  if (maxScore <= 0) return rawScores.map(() => 0);

  return rawScores.map((s) => s / maxScore);
}

export interface HybridRetrieveParams {
  query: string;
  queryEmbedding: number[];
  chunks: DocumentChunk[];
  topK?: number;
  minScore?: number;
  documentIds?: string[];
  /** Verified caller roles used for pre-retrieval ACL trimming (defaults to ['patient']). */
  roles?: UserRole[];
  /** Optional visibility tier filter applied pre-retrieval. */
  visibility?: DocumentVisibility[];
}

/**
 * Checks whether a chunk is authorized for the caller's verified roles and optional visibility filter.
 * Fails closed when `callerRoles` is empty.
 */
export function isChunkAuthorized(
  chunk: DocumentChunk,
  callerRoles: readonly UserRole[],
  allowedVisibility?: readonly DocumentVisibility[]
): boolean {
  if (callerRoles.length === 0) return false;
  const chunkVisibility = chunk.visibility ?? 'public';
  if (allowedVisibility && allowedVisibility.length > 0 && !allowedVisibility.includes(chunkVisibility)) {
    return false;
  }
  const effectiveRoles = resolveAllowedRoles(chunk.visibility, chunk.allowedRoles);
  return callerRoles.some((role) => effectiveRoles.includes(role));
}

/**
 * Performs pre-retrieval ACL filtering followed by hybrid dense cosine + BM25 lexical
 * retrieval with Reciprocal Rank Fusion (k=60) and confidence threshold gating
 * (`hybridScore = 0.6 * dense + 0.4 * bm25Norm >= minScore`).
 */
export function hybridRetrieve(params: HybridRetrieveParams): RetrievedChunk[] {
  const {
    query,
    queryEmbedding,
    chunks,
    topK = DEFAULT_TOP_K,
    minScore = DEFAULT_MIN_CONFIDENCE,
    documentIds,
    roles = ['patient'],
    visibility,
  } = params;

  const allowedIds = documentIds && documentIds.length > 0 ? new Set(documentIds) : null;
  // Pre-retrieval security trimming: filter unauthorized chunks BEFORE any BM25 or vector scoring
  const candidates = chunks.filter((c) => {
    if (allowedIds && !allowedIds.has(c.documentId)) return false;
    return isChunkAuthorized(c, roles, visibility);
  });

  if (candidates.length === 0) return [];

  const bm25Scores = computeBm25Scores(
    query,
    candidates.map((c) => `${c.title} ${c.location} ${c.content}`)
  );

  const scored = candidates.map((chunk, idx) => {
    const denseScore = chunk.embedding
      ? Math.max(0, cosineSimilarity(queryEmbedding, chunk.embedding))
      : 0;
    const lexicalScore = bm25Scores[idx] ?? 0;
    const hybridScore = 0.6 * denseScore + 0.4 * lexicalScore;

    return {
      chunk,
      denseScore,
      lexicalScore,
      hybridScore,
      idx,
    };
  });

  // Compute RRF ranks (k = 60)
  const byDense = [...scored].sort((a, b) => b.denseScore - a.denseScore);
  const byLexical = [...scored].sort((a, b) => b.lexicalScore - a.lexicalScore);

  const denseRank = new Map<number, number>();
  byDense.forEach((item, rank) => denseRank.set(item.idx, rank + 1));

  const lexicalRank = new Map<number, number>();
  byLexical.forEach((item, rank) => lexicalRank.set(item.idx, rank + 1));

  const kRrf = 60;
  const ranked = scored
    .map((item) => {
      const rrf =
        1 / (kRrf + (denseRank.get(item.idx) ?? scored.length)) +
        1 / (kRrf + (lexicalRank.get(item.idx) ?? scored.length));
      return { ...item, rrf };
    })
    .filter((item) => item.hybridScore >= minScore)
    .sort((a, b) => {
      if (Math.abs(b.hybridScore - a.hybridScore) > 1e-6) {
        return b.hybridScore - a.hybridScore;
      }
      return b.rrf - a.rrf;
    })
    .slice(0, topK);

  return ranked.map((item) => ({
    ...item.chunk,
    score: Number(item.hybridScore.toFixed(4)),
    denseScore: Number(item.denseScore.toFixed(4)),
    lexicalScore: Number(item.lexicalScore.toFixed(4)),
  }));
}
