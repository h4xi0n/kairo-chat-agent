import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  KairoApiClient,
  MemoryKeyValueBackend,
  PendingQueue,
  SessionStore,
  type SSEEvent,
} from '@kairo/core';
import { KairoChat } from './KairoChat.js';

function createMockStreamClient(events: SSEEvent[]): KairoApiClient {
  const client = new KairoApiClient({ fetchImpl: vi.fn() });
  vi.spyOn(client, 'streamChat').mockImplementation(async (_req, options) => {
    for (const event of events) {
      if (options.signal?.aborted) break;
      options.onEvent(event);
    }
  });
  return client;
}

describe('#13 Streaming, Citations & Sanitization', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(16);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('batches tokens into aria-live="polite", collapses steps to "Thought & Sources", opens CitationInspector, and strips XSS', async () => {
    const onTelemetry = vi.fn();
    const client = createMockStreamClient([
      {
        event: 'step',
        data: {
          stepId: 's1',
          type: 'retrieval',
          label: 'Searching knowledge base',
          status: 'done',
          detail: 'Found 1 match',
        },
      },
      {
        event: 'token',
        data: {
          delta:
            'Kairo uses hybrid search [1]. <script>alert(1)</script><img src=x onerror=alert(1)>',
        },
      },
      {
        event: 'citations',
        data: {
          citations: [
            {
              index: 1,
              documentId: 'doc-arch',
              title: 'RAG Architecture',
              score: 0.92,
              excerpt: 'Hybrid dense + BM25 retrieval <script>evil()</script>',
              location: 'Section 2',
            },
          ],
        },
      },
      {
        event: 'done',
        data: { finishReason: 'stop' },
      },
    ]);

    render(
      <KairoChat
        config={{
          agentName: 'Kairo Test',
          modelProvider: 'mock',
          theme: 'light',
          knowledgeSources: [],
          onTelemetry,
        }}
        apiClient={client}
        sessionStore={new SessionStore(new MemoryKeyValueBackend())}
        pendingQueue={new PendingQueue(new MemoryKeyValueBackend())}
      />
    );

    const input = screen.getByLabelText('Message input');
    fireEvent.change(input, { target: { value: 'How does retrieval work?' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: false });

    await waitFor(() => {
      const markdownNode = document.querySelector('.kairo-markdown[data-status="complete"]');
      expect(markdownNode).not.toBeNull();
      expect(markdownNode?.textContent).toContain('Kairo uses hybrid search [1].');
      expect(markdownNode?.innerHTML).not.toContain('<script');
      expect(markdownNode?.innerHTML).not.toContain('onerror');
    });

    // AgentStepsAccordion collapses to "Thought & Sources" when complete
    const accordionToggle = screen.getByRole('button', { name: /Thought & Sources/i });
    expect(accordionToggle).toHaveAttribute('aria-expanded', 'false');

    // Clicking [1] opens CitationInspector & emits kairo_citation_opened
    const citationBtn = screen.getByRole('button', { name: /\[1\] RAG Architecture/i });
    await act(async () => {
      fireEvent.click(citationBtn);
    });

    const inspector = screen.getByTestId('kairo-citation-inspector');
    expect(inspector).toBeInTheDocument();
    expect(inspector.textContent).toContain('Hybrid dense + BM25 retrieval');
    expect(inspector.innerHTML).not.toContain('<script');

    expect(onTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'kairo_citation_opened',
        citation_index: 1,
      })
    );
  });
});
