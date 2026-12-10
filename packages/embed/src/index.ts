import type { KairoApiClient, PendingQueue, SessionStore } from '@kairo/core';
import { KairoChatElement, registerKairoElement } from './kairoElement.js';

export { KairoChatElement, registerKairoElement } from './kairoElement.js';

/**
 * Optional dependency overrides for {@link Kairo.init}.
 */
export interface KairoInitOptions {
  apiClient?: KairoApiClient;
  sessionStore?: SessionStore;
  pendingQueue?: PendingQueue;
}

/**
 * Imperative handle returned by {@link Kairo.init} for updating config or unmounting.
 */
export interface KairoInstance {
  element: KairoChatElement;
  update: (config: unknown) => void;
  destroy: () => void;
}

registerKairoElement();

/**
 * Imperative mount helper for embedding `<kairo-chat>` in any DOM or vanilla JS host.
 */
export const Kairo = {
  init(
    config: unknown,
    target?: string | HTMLElement,
    options?: KairoInitOptions
  ): KairoInstance {
    if (typeof document === 'undefined') {
      throw new Error('Kairo.init requires a browser DOM environment.');
    }

    registerKairoElement();

    let host: HTMLElement | null = null;
    let createdWrapper = false;

    if (typeof target === 'string') {
      host = document.querySelector<HTMLElement>(target);
      if (!host) {
        throw new Error(`Kairo.init: target element "${target}" not found.`);
      }
    } else if (target instanceof HTMLElement) {
      host = target;
    } else {
      host = document.createElement('div');
      host.setAttribute('data-kairo-container', 'true');
      document.body.appendChild(host);
      createdWrapper = true;
    }

    const element = document.createElement('kairo-chat') as KairoChatElement;
    if (options?.apiClient) element.apiClient = options.apiClient;
    if (options?.sessionStore) element.sessionStore = options.sessionStore;
    if (options?.pendingQueue) element.pendingQueue = options.pendingQueue;
    element.config = config;
    host.appendChild(element);

    return {
      element,
      update(nextConfig: unknown) {
        element.config = nextConfig;
      },
      destroy() {
        element.destroy();
        if (createdWrapper && host?.parentNode) {
          host.parentNode.removeChild(host);
        }
      },
    };
  },
};
