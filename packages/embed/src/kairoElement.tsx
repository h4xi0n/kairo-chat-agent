import { createRoot, type Root } from 'react-dom/client';
import type { KairoApiClient, PendingQueue, SessionStore } from '@kairo/core';
import { KAIRO_ALL_CSS, KairoChat } from '@kairo/react';

const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);

const OBSERVED_ATTRIBUTES = [
  'endpoint',
  'theme',
  'title',
  'domain-preset',
  'audience',
  'auth-token',
  'agent-name',
  'model-provider',
  'welcome-message',
] as const;

const HOST_LAYOUT_CSS = `:host { display: block; width: 100%; height: 100%; }
.kairo-shadow-mount { width: 100%; height: 100%; }`;

/**
 * Framework-agnostic `<kairo-chat>` Custom Element rendering {@link KairoChat}
 * inside an isolated Shadow DOM root with bundled `@kairo/react` styles.
 */
export class KairoChatElement extends BaseHTMLElement {
  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES;
  }

  private _config: unknown = undefined;
  private _hasExplicitConfig = false;
  private _apiClient?: KairoApiClient;
  private _sessionStore?: SessionStore;
  private _pendingQueue?: PendingQueue;
  private _shadowRootRef: ShadowRoot | null = null;
  private _mountNode: HTMLDivElement | null = null;
  private _reactRoot: Root | null = null;

  constructor() {
    super();
    if (typeof this.attachShadow === 'function') {
      this._shadowRootRef = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    }
  }

  get config(): unknown {
    return this._config;
  }

  set config(value: unknown) {
    this._config = value;
    this._hasExplicitConfig = true;
    if (this.isConnected) {
      this.render();
    }
  }

  get apiClient(): KairoApiClient | undefined {
    return this._apiClient;
  }

  set apiClient(value: KairoApiClient | undefined) {
    this._apiClient = value;
    if (this.isConnected) {
      this.render();
    }
  }

  get sessionStore(): SessionStore | undefined {
    return this._sessionStore;
  }

  set sessionStore(value: SessionStore | undefined) {
    this._sessionStore = value;
    if (this.isConnected) {
      this.render();
    }
  }

  get pendingQueue(): PendingQueue | undefined {
    return this._pendingQueue;
  }

  set pendingQueue(value: PendingQueue | undefined) {
    this._pendingQueue = value;
    if (this.isConnected) {
      this.render();
    }
  }

  connectedCallback(): void {
    this.ensureShadowStructure();
    this.render();
  }

  attributeChangedCallback(
    _name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    if (oldValue !== newValue && this.isConnected) {
      this.render();
    }
  }

  disconnectedCallback(): void {
    this.unmountReact();
  }

  destroy(): void {
    this.unmountReact();
    this.remove();
  }

  private ensureShadowStructure(): void {
    if (!this._shadowRootRef) {
      this._shadowRootRef = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    }

    if (!this._shadowRootRef.querySelector('style[data-kairo-styles]')) {
      const styleEl = document.createElement('style');
      styleEl.setAttribute('data-kairo-styles', 'true');
      styleEl.textContent = `${HOST_LAYOUT_CSS}\n${KAIRO_ALL_CSS}`;
      this._shadowRootRef.appendChild(styleEl);
    }

    if (!this._mountNode) {
      const existingMount = this._shadowRootRef.querySelector<HTMLDivElement>(
        '.kairo-shadow-mount'
      );
      if (existingMount) {
        this._mountNode = existingMount;
      } else {
        const mount = document.createElement('div');
        mount.className = 'kairo-shadow-mount';
        this._shadowRootRef.appendChild(mount);
        this._mountNode = mount;
      }
    }
  }

  private resolveConfig(): unknown {
    const attrOverrides: Record<string, unknown> = {};

    const endpoint = this.getAttribute('endpoint');
    if (endpoint !== null) attrOverrides.apiBaseUrl = endpoint;

    const theme = this.getAttribute('theme');
    if (theme !== null) attrOverrides.theme = theme;

    const title = this.getAttribute('title') ?? this.getAttribute('agent-name');
    if (title !== null) attrOverrides.agentName = title;

    const domainPreset = this.getAttribute('domain-preset');
    if (domainPreset !== null) attrOverrides.domainPreset = domainPreset;

    const audience = this.getAttribute('audience');
    if (audience !== null) attrOverrides.audience = audience;

    const authToken = this.getAttribute('auth-token');
    if (authToken !== null) attrOverrides.authToken = authToken;

    const modelProvider = this.getAttribute('model-provider');
    if (modelProvider !== null) attrOverrides.modelProvider = modelProvider;

    const welcomeMessage = this.getAttribute('welcome-message');
    if (welcomeMessage !== null) attrOverrides.welcomeMessage = welcomeMessage;

    if (this._hasExplicitConfig) {
      if (
        typeof this._config === 'object' &&
        this._config !== null &&
        !Array.isArray(this._config)
      ) {
        return {
          ...(this._config as Record<string, unknown>),
          ...attrOverrides,
        };
      }
      return this._config;
    }

    return {
      agentName: 'Kairo Assistant',
      modelProvider: 'mock',
      knowledgeSources: [],
      theme: 'light',
      ...attrOverrides,
    };
  }

  private render(): void {
    if (!this._mountNode) {
      return;
    }

    if (!this._reactRoot) {
      this._reactRoot = createRoot(this._mountNode);
    }

    this._reactRoot.render(
      <KairoChat
        config={this.resolveConfig()}
        apiClient={this._apiClient}
        sessionStore={this._sessionStore}
        pendingQueue={this._pendingQueue}
      />
    );
  }

  private unmountReact(): void {
    if (this._reactRoot) {
      this._reactRoot.unmount();
      this._reactRoot = null;
    }
  }
}

/**
 * Registers the `<kairo-chat>` Custom Element if running in a browser and not yet defined.
 */
export function registerKairoElement(tagName = 'kairo-chat'): void {
  if (
    typeof window !== 'undefined' &&
    typeof customElements !== 'undefined' &&
    !customElements.get(tagName)
  ) {
    customElements.define(tagName, KairoChatElement);
  }
}
