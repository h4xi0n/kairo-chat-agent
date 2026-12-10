import { describe, expect, it } from 'vitest';
import { mapCitations } from '../rag/citations.js';
import type { RetrievedChunk } from '../adapters/types.js';

describe('mapCitations (#4)', () => {
  const longContent = 'A'.repeat(120) + ' ' + 'B'.repeat(120) + ' ' + 'C'.repeat(120);
  const retrieved: RetrievedChunk[] = [
    {
      id: 'd1#c0',
      documentId: 'd1',
      chunkIndex: 0,
      title: 'Webhooks',
      location: 'Retries',
      content: longContent,
      createdAt: 1700000000000,
      score: 0.91,
    },
    {
      id: 'd2#c0',
      documentId: 'd2',
      chunkIndex: 0,
      title: 'Auth',
      location: 'Keys',
      content: 'API keys are stored only on the server.',
      createdAt: 1700000000000,
      score: 0.78,
    },
  ];

  it('maps valid [1]..[k] markers in order of appearance, deduplicates, and truncates excerpts <= 280 chars', () => {
    const response =
      'Keys stay on the server [2]. Webhooks retry 3 times [1] and also respect server keys [2].';
    const result = mapCitations(response, retrieved);

    expect(result.citations).toHaveLength(2);
    expect(result.citations[0].index).toBe(2);
    expect(result.citations[0].documentId).toBe('d2');
    expect(result.citations[1].index).toBe(1);
    expect(result.citations[1].excerpt.length).toBeLessThanOrEqual(280);
    expect(result.citations[1].excerpt.endsWith('...')).toBe(true);
  });

  it('strips out-of-range phantom citation markers such as [99] and [0]', () => {
    const response = 'Webhooks retry 3 times [1] and never fail [99] or [0].';
    const result = mapCitations(response, retrieved);

    expect(result.sanitizedText).not.toContain('[99]');
    expect(result.sanitizedText).not.toContain('[0]');
    expect(result.sanitizedText).toContain('[1]');
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].index).toBe(1);
  });
});
