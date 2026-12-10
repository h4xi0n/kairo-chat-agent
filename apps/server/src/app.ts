import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { DocumentParserAdapter } from '@kairo/core/adapters';
import { DEFAULT_TIMEOUT_MS } from '@kairo/core/schema';
import { JsonVectorStoreAdapter } from './adapters/jsonVectorStore.js';
import {
  createProviderResolver,
  type ProviderResolver,
  type ServerEnvConfig,
} from './adapters/llmProviders.js';
import { PdfTextExtractor } from './adapters/pdfExtractor.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRateLimiter, type RateLimiterOptions } from './middleware/rateLimit.js';
import { createChatRoutes } from './routes/chat.js';
import { createDocumentRoutes } from './routes/documents.js';
import { createHealthRoutes } from './routes/health.js';
import { IngestionService } from './services/ingestionService.js';
import { RagAgentService } from './services/ragAgentService.js';

export interface CreateAppOptions {
  vectorStore?: JsonVectorStoreAdapter;
  parser?: DocumentParserAdapter;
  providerResolver?: ProviderResolver;
  env?: ServerEnvConfig;
  rateLimit?: RateLimiterOptions;
  timeoutMs?: number;
}

export interface KairoServerApp {
  app: Hono;
  vectorStore: JsonVectorStoreAdapter;
  ingestionService: IngestionService;
  ragAgentService: RagAgentService;
}

function resolveCorsOrigin(rawOrigins: string | undefined): string | string[] {
  const trimmed = rawOrigins?.trim();
  if (!trimmed || trimmed === '*') {
    return '*';
  }
  const origins = trimmed
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : '*';
}

export function createApp(options: CreateAppOptions = {}): KairoServerApp {
  const env = options.env ?? process.env;
  const vectorStore = options.vectorStore ?? new JsonVectorStoreAdapter();
  const parser = options.parser ?? new PdfTextExtractor();
  const providerResolver = options.providerResolver ?? createProviderResolver(env);

  const defaultResolved = providerResolver();
  const ingestionService = new IngestionService(
    vectorStore,
    parser,
    defaultResolved.embedding
  );
  const domainPreset = env.KAIRO_DOMAIN_PRESET === 'general' ? 'general' : 'healthcare';
  const ragAgentService = new RagAgentService(
    vectorStore,
    providerResolver,
    domainPreset
  );

  const app = new Hono();
  app.onError(errorHandler);

  app.use(
    '/api/*',
    cors({
      origin: resolveCorsOrigin(env.KAIRO_CORS_ORIGINS),
      allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Kairo-Auth-Token'],
    })
  );

  app.use('/api/v1/*', createAuthMiddleware(env));
  app.use('/api/v1/chat/*', createRateLimiter(options.rateLimit));

  const api = new Hono();
  api.route(
    '/',
    createHealthRoutes({
      vectorStore,
      defaultProvider: () => providerResolver().provider,
    })
  );
  api.route('/', createDocumentRoutes({ vectorStore, ingestionService }));
  api.route(
    '/',
    createChatRoutes({
      ragAgentService,
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    })
  );

  app.route('/api/v1', api);

  return {
    app,
    vectorStore,
    ingestionService,
    ragAgentService,
  };
}
