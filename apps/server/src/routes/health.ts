import { Hono } from 'hono';
import type { ModelProvider } from '@kairo/core/schema';
import type { JsonVectorStoreAdapter } from '../adapters/jsonVectorStore.js';

export function createHealthRoutes(options: {
  vectorStore: JsonVectorStoreAdapter;
  defaultProvider: () => ModelProvider;
}): Hono {
  const router = new Hono();

  router.get('/health', (c) => {
    const stats = options.vectorStore.getStats();
    return c.json(
      {
        ok: true,
        provider: options.defaultProvider(),
        indexedDocs: stats.indexedDocs,
        indexedChunks: stats.indexedChunks,
      },
      200
    );
  });

  return router;
}
