import { describe, expect, it } from 'vitest';
import { chunkDocument } from '../rag/chunker.js';

describe('chunkDocument (#2)', () => {
  it('preserves Markdown heading locations and splits long sections at <= 512 chars without mid-word breaks', () => {
    const paragraphA = Array.from(
      { length: 45 },
      (_, i) => `wordA${i}`
    ).join(' ');
    const paragraphB = Array.from(
      { length: 45 },
      (_, i) => `wordB${i}`
    ).join(' ');

    const markdown = [
      '# Introduction',
      paragraphA,
      '',
      paragraphB,
      '',
      '## Webhook Retries',
      'Webhooks retry up to 3 times with exponential backoff (1s, 4s, 16s) when returning HTTP 5xx.',
    ].join('\n');

    const chunks = chunkDocument({
      documentId: 'doc-webhooks',
      title: 'Webhooks Guide',
      content: markdown,
      maxChars: 512,
      overlapChars: 64,
      createdAt: 1700000000000,
    });

    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks[0].documentId).toBe('doc-webhooks');
    expect(chunks[0].chunkIndex).toBe(0);
    expect(chunks[0].location).toBe('Introduction');

    const lastChunk = chunks[chunks.length - 1];
    expect(lastChunk.location).toBe('Introduction > Webhook Retries');
    expect(lastChunk.chunkIndex).toBe(chunks.length - 1);

    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(512);
      // Verify no mid-word truncation at start or end of multi-chunk intro
      if (chunk.location === 'Introduction') {
        const tokens = chunk.content.replace(/^#\s+Introduction\s*/, '').trim().split(/\s+/);
        for (const tok of tokens) {
          expect(tok).toMatch(/^word[AB]\d+$/);
        }
      }
    }
  });

  it('returns empty array for blank content', () => {
    expect(
      chunkDocument({ documentId: 'empty', title: 'Empty', content: '   \n\t  ' })
    ).toEqual([]);
  });
});
