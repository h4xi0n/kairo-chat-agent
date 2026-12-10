import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { JsonVectorStoreAdapter } from './adapters/jsonVectorStore.js';
import { createApp } from './app.js';
import { seedDefaultKairoDocs } from './seed/kairoDocs.js';

async function main() {
  const port = Number.parseInt(process.env.PORT ?? '8787', 10);
  const storePath = resolve(process.env.KAIRO_STORE_PATH ?? './data/kairo-store.json');

  const vectorStore = new JsonVectorStoreAdapter({ filePath: storePath });
  await vectorStore.load();

  const { app, ingestionService } = createApp({ vectorStore });
  const seededCount = await seedDefaultKairoDocs(vectorStore, ingestionService);
  if (seededCount > 0) {
    console.log(`[kairo-server] Seeded ${seededCount} default Kairo documentation files.`);
  }

  serve(
    {
      fetch: app.fetch,
      port,
    },
    (info) => {
      console.log(`[kairo-server] Listening on http://127.0.0.1:${info.port}`);
    }
  );
}

main().catch((err) => {
  console.error('[kairo-server] Fatal startup error:', err);
  process.exit(1);
});
