import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LLMProviderAdapter } from '@kairo/core/adapters';
import { MockEmbeddingAdapter } from '@kairo/core/rag';
import { createApp } from '../app.js';
import { seedDefaultKairoDocs } from '../seed/kairoDocs.js';

describe('Middleware: rateLimit & timeout (#11)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns 429 RATE_LIMIT_EXCEEDED when IP limit is exceeded and resets after windowMs', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    const { app, vectorStore, ingestionService } = createApp({
      env: { mockChunkDelayMs: 0 },
      rateLimit: { windowMs: 10_000, maxRequests: 2 },
    });
    await seedDefaultKairoDocs(vectorStore, ingestionService);

    const makeReq = () =>
      app.request('/api/v1/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.42',
        },
        body: JSON.stringify({
          sessionId: 'sess-rl',
          message: 'Kairo overview',
        }),
      });

    const r1 = await makeReq();
    expect(r1.status).toBe(200);

    const r2 = await makeReq();
    expect(r2.status).toBe(200);

    const r3 = await makeReq();
    expect(r3.status).toBe(429);
    expect(r3.headers.get('retry-after')).toBeDefined();
    const r3Json = (await r3.json()) as { code: string };
    expect(r3Json.code).toBe('RATE_LIMIT_EXCEEDED');

    // Advance fake clock past the 10s rate-limit window
    vi.advanceTimersByTime(10_001);

    const r4 = await makeReq();
    expect(r4.status).toBe(200);
  });

  it('aborts upstream stream and emits done(aborted) when request exceeds timeoutMs', async () => {
    vi.useFakeTimers();
    let abortedObserved = false;

    const slowLlm: LLMProviderAdapter = {
      async *streamChat({ signal }) {
        yield 'Starting ';
        await new Promise<void>((resolve) => {
          signal?.addEventListener(
            'abort',
            () => {
              abortedObserved = true;
              resolve();
            },
            { once: true }
          );
        });
      },
    };

    const { app, vectorStore, ingestionService } = createApp({
      timeoutMs: 100,
      providerResolver: () => ({
        provider: 'mock',
        llm: slowLlm,
        embedding: new MockEmbeddingAdapter(),
      }),
    });
    await seedDefaultKairoDocs(vectorStore, ingestionService);

    const res = await app.request('/api/v1/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'sess-timeout',
        message: 'How does Kairo score hybrid retrieval?',
      }),
    });

    expect(res.status).toBe(200);

    const readPromise = res.text();
    await vi.advanceTimersByTimeAsync(150);
    const rawSse = await readPromise;

    expect(abortedObserved).toBe(true);
    expect(rawSse).toContain('event: done');
    expect(rawSse).toContain('"finishReason":"aborted"');
  });

  it('defaults CORS to * and restricts origins when KAIRO_CORS_ORIGINS is set', async () => {
    const defaultApp = createApp().app;
    const defaultRes = await defaultApp.request('/api/v1/health', {
      headers: { Origin: 'https://any-origin.example.com' },
    });
    expect(defaultRes.status).toBe(200);
    expect(defaultRes.headers.get('access-control-allow-origin')).toBe('*');

    const restrictedApp = createApp({
      env: { KAIRO_CORS_ORIGINS: 'https://kairo.example.com, https://app.kairo.local' },
    }).app;

    const allowedRes = await restrictedApp.request('/api/v1/health', {
      headers: { Origin: 'https://app.kairo.local' },
    });
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers.get('access-control-allow-origin')).toBe('https://app.kairo.local');

    const deniedRes = await restrictedApp.request('/api/v1/health', {
      headers: { Origin: 'https://evil.example.com' },
    });
    expect(deniedRes.status).toBe(200);
    expect(deniedRes.headers.get('access-control-allow-origin')).toBeNull();
  });
});
