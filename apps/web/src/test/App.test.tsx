import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { KairoTelemetryEvent, SSEEvent } from '@kairo/core';
import { App } from '../App.js';
import { DemoFallbackApiClient } from '../data/demoReplay.js';
import { QUICKSTART_STORAGE_KEY } from '../data/snippets.js';

describe('@kairo/web Marketing & Playground', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ code: 'UNAVAILABLE', message: 'Offline' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  });

  it('renders the hero, 6 special feature cards, and toggles Light/Dark theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Grounded intelligence, dropped into any app in minutes/i,
      })
    ).toBeInTheDocument();

    const featureGrid = screen.getByTestId('feature-grid');
    expect(featureGrid.querySelectorAll('.feature-card')).toHaveLength(6);
    expect(
      screen.getByText(/Hybrid RAG \+ Zero-Hallucination Gate/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Pre-Retrieval RBAC\/ACL Security/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Adaptive Desktop & Mobile UI/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/60 fps Streaming & Inline Citations/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Universal Drop-in SDK/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Offline Queue & PWA Continuity/i)
    ).toBeInTheDocument();

    const landingRoot = screen.getByTestId('kairo-landing-root');
    expect(landingRoot).toHaveAttribute('data-theme', 'dark');

    await user.click(screen.getByTestId('landing-theme-toggle'));
    expect(landingRoot).toHaveAttribute('data-theme', 'light');
  });

  it('persists Quickstart platform tab in localStorage and shows "Copied" <= 100 ms', async () => {
    const user = userEvent.setup();
    const telemetryEvents: KairoTelemetryEvent[] = [];

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const { unmount } = render(
      <App onTelemetry={(e) => telemetryEvents.push(e)} />
    );

    const webCompTab = screen.getByTestId('quickstart-tab-web-component');
    await user.click(webCompTab);

    expect(window.localStorage.getItem(QUICKSTART_STORAGE_KEY)).toBe(
      'web-component'
    );
    expect(screen.getByTestId('quickstart-code-block').textContent).toContain(
      '<kairo-chat'
    );

    const start = performance.now();
    await user.click(screen.getByTestId('quickstart-copy-btn'));
    const elapsed = performance.now() - start;

    expect(screen.getByTestId('quickstart-copy-btn')).toHaveTextContent(
      'Copied'
    );
    expect(elapsed).toBeLessThanOrEqual(100);
    expect(writeTextMock).toHaveBeenCalledWith(
      expect.stringContaining('<kairo-chat')
    );
    expect(
      telemetryEvents.some(
        (e) =>
          e.type === 'kairo_marketing_cta_clicked' &&
          e.cta_id === 'quickstart_copy_snippet' &&
          e.framework_tab === 'web-component'
      )
    ).toBe(true);

    unmount();
    render(<App />);
    expect(
      screen.getByTestId('quickstart-tab-web-component')
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('toggles Desktop / Mobile playground frame and falls back to Demo Replay Mode on 429', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/chat/stream')) {
        return new Response(
          JSON.stringify({ code: 'RATE_LIMITED', message: 'Too many requests' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 503 });
    });

    render(<App />);

    const frame = screen.getByTestId('playground-frame');
    expect(frame).toHaveAttribute('data-preview-mode', 'desktop');

    await user.click(screen.getByTestId('preview-mode-mobile'));
    expect(frame).toHaveAttribute('data-preview-mode', 'mobile');

    await user.click(screen.getByTestId('preview-mode-desktop'));
    expect(frame).toHaveAttribute('data-preview-mode', 'desktop');

    const input = screen.getByLabelText('Message input');
    await user.type(input, 'How do I configure webhook retries?{enter}');

    await waitFor(
      () => {
        expect(screen.getByTestId('demo-replay-banner')).toHaveTextContent(
          /Demo Replay Mode/i
        );
      },
      { timeout: 3000 }
    );

    await waitFor(
      () => {
        expect(
          screen.getByText(/exponential backoff with jitter/i)
        ).toBeInTheDocument();
      },
      { timeout: 3000 }
    );
  });

  it('DemoFallbackApiClient streams grounded step, token, citations, and done events on network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch')
    );
    const onReplay = vi.fn();
    const client = new DemoFallbackApiClient({
      tokenDelayMs: 1,
      onReplayActivated: onReplay,
    });

    const events: SSEEvent[] = [];
    await client.streamChat(
      { sessionId: 's1', message: 'Tell me about RBAC security' },
      { onEvent: (ev) => events.push(ev) }
    );

    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(events.some((e) => e.event === 'step')).toBe(true);
    expect(events.some((e) => e.event === 'token')).toBe(true);
    const citationEvent = events.find((e) => e.event === 'citations');
    expect(citationEvent).toBeDefined();
    expect(events.at(-1)).toEqual({
      event: 'done',
      data: { finishReason: 'stop' },
    });
  });

  it('uses active provider from /api/v1/health in LiveDemoSection chat requests', async () => {
    const user = userEvent.setup();
    const capturedBodies: Array<Record<string, unknown>> = [];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/health')) {
        return new Response(
          JSON.stringify({
            ok: true,
            provider: 'nvidia-nim',
            indexedDocs: 2,
            indexedChunks: 4,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/chat/stream')) {
        capturedBodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              encoder.encode('event: token\ndata: {"delta":"NIM response"}\n\n')
            );
            controller.enqueue(
              encoder.encode('event: done\ndata: {"finishReason":"stop"}\n\n')
            );
            controller.close();
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        });
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    });

    render(<App />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('/api/v1/health', expect.anything());
    });

    const input = screen.getByLabelText('Message input');
    await user.type(input, 'Hello NIM{enter}');

    await waitFor(() => {
      expect(capturedBodies).toHaveLength(1);
    });
    expect(capturedBodies[0]?.provider).toBe('nvidia-nim');
  });
});
