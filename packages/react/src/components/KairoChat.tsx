import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  KairoApiClient,
  PendingQueue,
  SessionStore,
  validateKairoConfig,
  type Citation,
  type KairoConfig,
  type ThemeMode,
} from '@kairo/core';
import { useKairoChat } from '../hooks/useKairoChat.js';
import { useKairoSession } from '../hooks/useKairoSession.js';
import { useViewportBreakpoint } from '../hooks/useViewportBreakpoint.js';
import { ChatHeader } from './ChatHeader.js';
import { CitationInspector } from './CitationInspector.js';
import { ComposerBar } from './ComposerBar.js';
import { KairoErrorCard } from './KairoErrorCard.js';
import { KnowledgeSourcesPanel } from './KnowledgeSourcesPanel.js';
import { MessageList } from './MessageList.js';
import { OfflineQueueBanner } from './OfflineQueueBanner.js';
import { SessionSidebar } from './SessionSidebar.js';

export interface KairoChatProps {
  config: unknown;
  className?: string;
  apiClient?: KairoApiClient;
  sessionStore?: SessionStore;
  pendingQueue?: PendingQueue;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class KairoErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected UI error.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error captured in isolated Kairo boundary without crashing host app
  }

  render() {
    if (this.state.hasError) {
      return (
        <KairoErrorCard
          title="Kairo UI Error"
          errorMessage={this.state.message}
        />
      );
    }
    return this.props.children;
  }
}

interface ValidatedKairoChatProps {
  config: KairoConfig;
  className?: string;
  apiClient?: KairoApiClient;
  sessionStore?: SessionStore;
  pendingQueue?: PendingQueue;
}

const THEME_ORDER: ThemeMode[] = ['light', 'dark', 'system'];

function ValidatedKairoChat({
  config,
  className,
  apiClient: injectedClient,
  sessionStore,
  pendingQueue,
}: ValidatedKairoChatProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const initStartRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now()
  );
  const viewport = useViewportBreakpoint(rootRef);

  const [theme, setTheme] = useState<ThemeMode>(config.theme);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(viewport.isDesktop);
  const [sourcesOpen, setSourcesOpen] = useState<boolean>(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);

  useEffect(() => {
    setTheme(config.theme);
  }, [config.theme]);

  useEffect(() => {
    setSidebarOpen(viewport.isDesktop);
  }, [viewport.isDesktop]);

  useEffect(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const duration = Math.max(0, Math.round(now - initStartRef.current));
    config.onTelemetry?.({
      type: 'kairo_sdk_initialized',
      platform: viewport.telemetryViewport,
      theme: config.theme,
      status: 'success',
      init_duration_ms: duration,
    });
    // Emit once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apiClient = useMemo(
    () =>
      injectedClient ??
      new KairoApiClient({
        apiBaseUrl: config.apiBaseUrl,
        timeoutMs: config.timeoutMs,
        authToken: config.authToken,
      }),
    [injectedClient, config.apiBaseUrl, config.timeoutMs, config.authToken]
  );

  const session = useKairoSession({ sessionStore, pendingQueue });
  const chat = useKairoChat({
    config,
    session,
    apiClient,
    viewport: viewport.telemetryViewport,
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectedCitation && viewport.isDesktop) {
        setSelectedCitation(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCitation, viewport.isDesktop]);

  const handleOpenCitation = (citation: Citation) => {
    setSelectedCitation(citation);
    config.onTelemetry?.({
      type: 'kairo_citation_opened',
      session_id: session.activeSessionId,
      citation_index: citation.index,
      source_type: 'document',
      viewport: viewport.telemetryViewport,
    });
  };

  const handleCycleTheme = () => {
    setTheme((prev) => {
      const idx = THEME_ORDER.indexOf(prev);
      return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    });
  };

  return (
    <div
      ref={rootRef}
      className={className ? `kairo-root ${className}` : 'kairo-root'}
      data-kairo-theme={theme}
      data-viewport={viewport.breakpoint}
      data-testid="kairo-chat-root"
    >
      <div className="kairo-shell">
        <SessionSidebar
          sessions={session.sessions}
          activeSessionId={session.activeSessionId}
          isDesktop={viewport.isDesktop}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onSelectSession={session.selectSession}
          onCreateSession={() => void session.createSession()}
          onDeleteSession={(id) => void session.deleteSession(id)}
        />

        <div className="kairo-main">
          <ChatHeader
            agentName={config.agentName}
            provider={config.modelProvider}
            theme={theme}
            sourcesCount={config.knowledgeSources.length}
            onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
            onOpenSources={() => setSourcesOpen(true)}
            onCycleTheme={handleCycleTheme}
          />

          <OfflineQueueBanner
            isOffline={chat.isOffline}
            pendingCount={session.pendingPrompts.length}
            onRetry={() => void chat.retryOfflineQueue()}
          />

          <MessageList
            messages={session.activeSession.messages}
            welcomeMessage={config.welcomeMessage}
            starterPrompts={config.starterPrompts}
            onSelectStarterPrompt={(prompt) => void chat.sendMessage(prompt)}
            onOpenCitation={handleOpenCitation}
            onRetry={() => void chat.retryLast()}
          />

          <ComposerBar
            uiState={chat.uiState}
            sessionId={session.activeSessionId}
            onSend={(prompt) => void chat.sendMessage(prompt)}
            onStop={chat.stopStreaming}
          />
        </div>

        <CitationInspector
          citation={selectedCitation}
          breakpoint={viewport.breakpoint}
          onClose={() => setSelectedCitation(null)}
        />
      </div>

      <KnowledgeSourcesPanel
        isOpen={sourcesOpen}
        config={config}
        apiClient={apiClient}
        onClose={() => setSourcesOpen(false)}
      />
    </div>
  );
}

/**
 * Declarative Kairo RAG Chatbot component with built-in config validation,
 * isolated error boundary, adaptive Desktop/Tablet/Mobile layout, and streaming citations.
 */
export function KairoChat(props: KairoChatProps) {
  const validation = useMemo(() => validateKairoConfig(props.config), [props.config]);

  useEffect(() => {
    if (!validation.ok && props.config && typeof props.config === 'object') {
      const maybeTelemetry = (props.config as { onTelemetry?: unknown }).onTelemetry;
      if (typeof maybeTelemetry === 'function') {
        (maybeTelemetry as (e: unknown) => void)({
          type: 'kairo_sdk_initialized',
          platform: 'desktop',
          theme: 'system',
          status: 'error',
          init_duration_ms: 0,
        });
      }
    }
  }, [validation, props.config]);

  if (!validation.ok) {
    return <KairoErrorCard issues={validation.issues} />;
  }

  return (
    <KairoErrorBoundary>
      <ValidatedKairoChat
        config={validation.config}
        className={props.className}
        apiClient={props.apiClient}
        sessionStore={props.sessionStore}
        pendingQueue={props.pendingQueue}
      />
    </KairoErrorBoundary>
  );
}
