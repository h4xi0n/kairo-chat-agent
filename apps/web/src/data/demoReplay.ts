import {
  KairoApiClient,
  KairoApiError,
  type ChatStreamRequest,
  type Citation,
  type HealthResponse,
  type SSEEvent,
} from '@kairo/core';

export interface DemoReplayScenario {
  keywords: string[];
  answer: string;
  citations: Citation[];
}

const DEMO_SCENARIOS: DemoReplayScenario[] = [
  {
    keywords: ['webhook', 'retry', 'retries', 'backoff'],
    answer:
      'Kairo configures webhook delivery retries using exponential backoff with jitter (`maxAttempts: 5`, base delay `500 ms`, cap `30 s`) [1]. Failed deliveries with `429` or `5xx` status codes are automatically re-queued, while `4xx` client errors dead-letter immediately to protect downstream quotas [2].',
    citations: [
      {
        index: 1,
        documentId: 'kairo-webhooks-md',
        title: 'kairo-webhooks.md',
        score: 0.94,
        location: 'Section: Retry Policy & Backoff',
        excerpt:
          'Webhook endpoints support exponential backoff with full jitter: maxAttempts = 5, initialDelayMs = 500, maxDelayMs = 30000. Configure via webhookRetryPolicy in server options.',
      },
      {
        index: 2,
        documentId: 'kairo-security-md',
        title: 'kairo-security.md',
        score: 0.87,
        location: 'Section: Delivery Guardrails',
        excerpt:
          'Transient 429 and 5xx responses trigger automatic retry scheduling; permanent 400/401/403 responses move directly to the dead-letter log with redacted headers.',
      },
    ],
  },
  {
    keywords: ['rbac', 'acl', 'security', 'permission', 'key', 'hallucination'],
    answer:
      'Kairo enforces **pre-retrieval RBAC/ACL filtering** before chunks enter the prompt context, ensuring unauthorized tenant documents are never retrieved or leaked [1]. Provider API keys stay strictly on `apps/server`, and a `minConfidence` gate (`0.25` default) short-circuits low-score queries with `retrieval_empty` instead of hallucinating [2].',
    citations: [
      {
        index: 1,
        documentId: 'kairo-security-md',
        title: 'kairo-security.md',
        score: 0.96,
        location: 'Section: Pre-Retrieval ACL & Isolation',
        excerpt:
          'VectorStoreAdapter.query() applies tenant/role metadata filters prior to top-K scoring, and buildGroundedPrompt() wraps untrusted context in escaped XML delimiters.',
      },
      {
        index: 2,
        documentId: 'kairo-rag-gate-md',
        title: 'kairo-rag-architecture.md',
        score: 0.91,
        location: 'Section: Zero-Hallucination Gate',
        excerpt:
          'If hybridRetrieve() returns zero chunks above minConfidence, RagAgentService emits retrieval_empty and skips the LLM call completely.',
      },
    ],
  },
  {
    keywords: ['sdk', 'react', 'embed', 'web component', 'install', 'quickstart'],
    answer:
      'Drop Kairo into any React app with `<KairoChat config={...} />` from `@kairo/react`, or into any framework (Vue, Svelte, plain HTML) via `@kairo/embed` using `<kairo-chat>` Shadow DOM isolation [1]. Both share `@kairo/core` for Zod config validation, 60 fps `requestAnimationFrame` streaming, and IndexedDB persistence [2].',
    citations: [
      {
        index: 1,
        documentId: 'kairo-sdk-guide-md',
        title: 'kairo-sdk-guide.md',
        score: 0.95,
        location: 'Section: React & Web Component Quickstart',
        excerpt:
          'Mount <KairoChat config={config} /> in React 18/19 or register <kairo-chat> via @kairo/embed with full ShadowRoot CSS encapsulation.',
      },
      {
        index: 2,
        documentId: 'kairo-core-arch-md',
        title: 'kairo-core-architecture.md',
        score: 0.89,
        location: 'Section: Shared Runtime Contracts',
        excerpt:
          'validateKairoConfig() returns a non-throwing discriminated result and renders <KairoErrorCard /> on invalid configs without crashing the host app.',
      },
    ],
  },
];

const DEFAULT_DEMO_SCENARIO: DemoReplayScenario = {
  keywords: [],
  answer:
    'Kairo combines **Hybrid Dense + BM25 retrieval** with an adaptive 3-pane desktop and touch-first mobile UI [1]. Every response streams at 60 fps with collapsible agent reasoning steps and clickable inline citations `[1]` backed by your indexed knowledge sources [2].',
  citations: [
    {
      index: 1,
      documentId: 'kairo-overview-md',
      title: 'kairo-overview.md',
      score: 0.93,
      location: 'Section: Hybrid RAG & Adaptive UI',
      excerpt:
        'Kairo pairs hybridRetrieve() (256-dim cosine + BM25 RRF fusion) with useViewportBreakpoint() to render a 3-pane desktop workspace or mobile bottom-sheet inspector.',
    },
    {
      index: 2,
      documentId: 'kairo-streaming-md',
      title: 'kairo-streaming.md',
      score: 0.88,
      location: 'Section: 60 fps SSE Streaming',
      excerpt:
        'useKairoChat batches SSE token deltas via requestAnimationFrame into an aria-live="polite" region and attaches verified [1]..[k] citations.',
    },
  ],
};

function selectDemoScenario(prompt: string): DemoReplayScenario {
  const normalized = prompt.toLowerCase();
  for (const scenario of DEMO_SCENARIOS) {
    if (scenario.keywords.some((kw) => normalized.includes(kw))) {
      return scenario;
    }
  }
  return DEFAULT_DEMO_SCENARIO;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

export interface DemoFallbackApiClientOptions {
  apiBaseUrl?: string;
  timeoutMs?: number;
  forceReplay?: boolean;
  tokenDelayMs?: number;
  onReplayActivated?: (reason: string) => void;
}

/**
 * Wraps KairoApiClient so the marketing playground tries the live backend first
 * and seamlessly falls back to deterministic Demo Replay Mode when offline,
 * rate-limited (429), or when the backend server is unreachable.
 */
export class DemoFallbackApiClient extends KairoApiClient {
  private forceReplay: boolean;
  private readonly tokenDelayMs: number;
  private readonly onReplayActivated?: (reason: string) => void;

  constructor(options?: DemoFallbackApiClientOptions) {
    super({
      apiBaseUrl: options?.apiBaseUrl ?? '/api/v1',
      timeoutMs: options?.timeoutMs ?? 8000,
    });
    this.forceReplay = options?.forceReplay ?? false;
    this.tokenDelayMs = options?.tokenDelayMs ?? 12;
    this.onReplayActivated = options?.onReplayActivated;
  }

  setForceReplay(enabled: boolean): void {
    this.forceReplay = enabled;
  }

  async checkBackendHealth(signal?: AbortSignal): Promise<HealthResponse | null> {
    if (this.forceReplay) return null;
    try {
      return await super.health(signal);
    } catch {
      return null;
    }
  }

  override async streamChat(
    request: ChatStreamRequest,
    options: {
      onEvent: (event: SSEEvent) => void;
      signal?: AbortSignal;
      timeoutMs?: number;
    }
  ): Promise<void> {
    if (this.forceReplay) {
      this.onReplayActivated?.('Demo Replay Mode enabled');
      await this.runDemoReplay(request.message, options.onEvent, options.signal);
      return;
    }

    try {
      await super.streamChat(request, options);
    } catch (err) {
      if (options.signal?.aborted) {
        throw err;
      }
      const reason =
        err instanceof KairoApiError && err.status === 429
          ? 'Rate limited (429) — switched to Demo Replay Mode'
          : 'Live server unreachable — running Demo Replay Mode';
      this.onReplayActivated?.(reason);
      await this.runDemoReplay(request.message, options.onEvent, options.signal);
    }
  }

  private async runDemoReplay(
    prompt: string,
    onEvent: (event: SSEEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const scenario = selectDemoScenario(prompt);

    onEvent({
      event: 'step',
      data: {
        stepId: 'demo-retrieval',
        type: 'retrieval',
        label: 'Searching indexed Kairo corpus (Demo Replay)',
        status: 'running',
      },
    });
    await sleep(this.tokenDelayMs * 2, signal);

    onEvent({
      event: 'step',
      data: {
        stepId: 'demo-retrieval',
        type: 'retrieval',
        label: `Retrieved ${scenario.citations.length} grounded chunks`,
        status: 'done',
      },
    });

    onEvent({
      event: 'step',
      data: {
        stepId: 'demo-synthesis',
        type: 'synthesis',
        label: 'Synthesizing cited response',
        status: 'running',
      },
    });

    const words = scenario.answer.split(' ');
    for (let i = 0; i < words.length; i += 2) {
      if (signal?.aborted) return;
      const chunk = words.slice(i, i + 2).join(' ') + (i + 2 < words.length ? ' ' : '');
      onEvent({
        event: 'token',
        data: { delta: chunk },
      });
      await sleep(this.tokenDelayMs, signal);
    }

    onEvent({
      event: 'step',
      data: {
        stepId: 'demo-synthesis',
        type: 'synthesis',
        label: 'Synthesizing cited response',
        status: 'done',
      },
    });

    onEvent({
      event: 'citations',
      data: { citations: scenario.citations },
    });

    onEvent({
      event: 'done',
      data: { finishReason: 'stop' },
    });
  }
}
