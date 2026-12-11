import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  KairoApiClient,
  MemoryKeyValueBackend,
  PendingQueue,
  SessionStore,
} from '@kairo/core';
import { KAIRO_ALL_CSS } from '@kairo/react';
import { Kairo, KairoChatElement, registerKairoElement } from './index.js';

function createTestDeps() {
  return {
    apiClient: new KairoApiClient({ fetchImpl: vi.fn() }),
    sessionStore: new SessionStore(new MemoryKeyValueBackend()),
    pendingQueue: new PendingQueue(new MemoryKeyValueBackend()),
  };
}

describe('#15 @kairo/embed <kairo-chat> & Kairo.init()', () => {
  it('auto-registers <kairo-chat> safely and guards duplicate registration', () => {
    expect(customElements.get('kairo-chat')).toBe(KairoChatElement);
    expect(() => registerKairoElement()).not.toThrow();
  });

  it('attaches open ShadowRoot, injects scoped styles, and renders valid attribute config inside Shadow DOM', async () => {
    const deps = createTestDeps();
    const el = document.createElement('kairo-chat') as KairoChatElement;
    el.apiClient = deps.apiClient;
    el.sessionStore = deps.sessionStore;
    el.pendingQueue = deps.pendingQueue;
    el.setAttribute('title', 'Kairo Embedded');
    el.setAttribute('theme', 'dark');
    el.setAttribute('endpoint', '/api/v1');
    el.setAttribute('domain-preset', 'healthcare');
    el.setAttribute('audience', 'staff');
    el.setAttribute('auth-token', 'demo-token');

    await act(async () => {
      document.body.appendChild(el);
    });

    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.mode).toBe('open');

    const styleEl = el.shadowRoot?.querySelector('style[data-kairo-styles="true"]');
    expect(styleEl).not.toBeNull();
    expect(styleEl?.textContent).toContain(KAIRO_ALL_CSS);

    // Scoped styles stay inside Shadow DOM and do not leak to document.head
    expect(document.head.querySelector('style[data-kairo-styles="true"]')).toBeNull();

    await waitFor(() => {
      const chatRoot = el.shadowRoot?.querySelector('[data-testid="kairo-chat-root"]');
      expect(chatRoot).not.toBeNull();
      expect(chatRoot?.getAttribute('data-kairo-theme')).toBe('dark');
      expect(el.shadowRoot?.textContent).toContain('Kairo Embedded');
    });

    // Host light DOM remains isolated from internal chat nodes
    expect(document.body.querySelector('[data-testid="kairo-chat-root"]')).toBeNull();

    await act(async () => {
      el.destroy();
    });
    expect(document.body.contains(el)).toBe(false);
  });

  it('renders sanitized KairoErrorCard inside Shadow DOM when config is invalid', async () => {
    const deps = createTestDeps();
    const el = document.createElement('kairo-chat') as KairoChatElement;
    el.apiClient = deps.apiClient;
    el.sessionStore = deps.sessionStore;
    el.pendingQueue = deps.pendingQueue;
    el.config = {
      agentName: '',
      modelProvider: 'sk-1234567890abcdefghijklmnop',
      knowledgeSources: [],
      theme: 'light',
    };

    await act(async () => {
      document.body.appendChild(el);
    });

    await waitFor(() => {
      const errorCard = el.shadowRoot?.querySelector('[role="alert"]');
      expect(errorCard).not.toBeNull();
      expect(errorCard?.textContent).not.toContain('sk-1234567890abcdefghijklmnop');
    });

    await act(async () => {
      el.destroy();
    });
  });

  it('mounts, updates, and destroys via Kairo.init()', async () => {
    const host = document.createElement('div');
    host.id = 'kairo-mount-target';
    document.body.appendChild(host);

    const deps = createTestDeps();
    const onTelemetry = vi.fn();

    let instance!: ReturnType<typeof Kairo.init>;
    await act(async () => {
      instance = Kairo.init(
        {
          agentName: 'Init Widget',
          modelProvider: 'mock',
          knowledgeSources: [],
          theme: 'light',
          welcomeMessage: 'Hello from Kairo.init',
          onTelemetry,
        },
        '#kairo-mount-target',
        deps
      );
    });

    await waitFor(() => {
      expect(instance.element.shadowRoot?.textContent).toContain('Init Widget');
      expect(instance.element.shadowRoot?.textContent).toContain('Hello from Kairo.init');
    });

    expect(onTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'kairo_sdk_initialized',
        theme: 'light',
        status: 'success',
      })
    );

    await act(async () => {
      instance.update({
        agentName: 'Updated Widget',
        modelProvider: 'mock',
        knowledgeSources: [],
        theme: 'dark',
      });
    });

    await waitFor(() => {
      expect(instance.element.shadowRoot?.textContent).toContain('Updated Widget');
      const root = instance.element.shadowRoot?.querySelector('[data-testid="kairo-chat-root"]');
      expect(root?.getAttribute('data-kairo-theme')).toBe('dark');
    });

    await act(async () => {
      instance.destroy();
    });
    expect(host.querySelector('kairo-chat')).toBeNull();
  });

  it('includes scroll containment rules and system theme tokens in synced KAIRO_ALL_CSS', () => {
    expect(KAIRO_ALL_CSS).toContain('overscroll-behavior-y: contain');
    expect(KAIRO_ALL_CSS).toContain('min-height: 0');
    expect(KAIRO_ALL_CSS).toContain("data-kairo-theme='system'");
    expect(KAIRO_ALL_CSS).toContain('@media (prefers-color-scheme: dark)');
  });
});
