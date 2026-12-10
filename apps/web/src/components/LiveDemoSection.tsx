import { useMemo, useState } from 'react';
import { KairoChat } from '@kairo/react';
import type { KairoTelemetryEvent, ModelProvider, ThemeMode } from '@kairo/core';
import type { DemoFallbackApiClient } from '../data/demoReplay.js';

export type PreviewFrameMode = 'desktop' | 'mobile';

export interface LiveDemoSectionProps {
  theme: Exclude<ThemeMode, 'system'>;
  apiClient: DemoFallbackApiClient;
  modelProvider?: ModelProvider;
  replayActive: boolean;
  replayReason: string | null;
  onToggleForceReplay: () => void;
  forceReplay: boolean;
  onTelemetry?: (event: KairoTelemetryEvent) => void;
}

export function LiveDemoSection({
  theme,
  apiClient,
  modelProvider = 'mock',
  replayActive,
  replayReason,
  onToggleForceReplay,
  forceReplay,
  onTelemetry,
}: LiveDemoSectionProps) {
  const [previewMode, setPreviewMode] = useState<PreviewFrameMode>('desktop');

  const chatConfig = useMemo(
    () => ({
      agentName: 'Kairo',
      apiBaseUrl: '/api/v1',
      modelProvider,
      theme,
      welcomeMessage:
        'Ask anything about Kairo RAG, RBAC/ACL security, webhook retries, or SDK integration.',
      starterPrompts: [
        'How do I configure webhook retries?',
        'How does Kairo prevent hallucinations and enforce RBAC?',
        'How do I embed <kairo-chat> or <KairoChat />?',
      ],
      knowledgeSources: [
        { id: 'kairo-overview', title: 'kairo-overview.md', type: 'document' as const },
        { id: 'kairo-webhooks', title: 'kairo-webhooks.md', type: 'document' as const },
        { id: 'kairo-security', title: 'kairo-security.md', type: 'document' as const },
      ],
      onTelemetry,
    }),
    [theme, modelProvider, onTelemetry]
  );

  return (
    <section id="playground" className="landing-section">
      <div className="landing-container">
        <div className="landing-section-header">
          <span className="landing-eyebrow">Interactive Showcase</span>
          <h2 className="landing-section-title">
            Live &lt;KairoChat /&gt; Playground
          </h2>
          <p className="landing-section-desc">
            Test grounded streaming, collapsible agent steps, and clickable
            citations across Desktop and Mobile frames. If the local RAG server
            is offline or rate-limited, Kairo automatically switches to{' '}
            <strong>Demo Replay Mode</strong>.
          </p>
        </div>

        <div className="playground-toolbar">
          <div
            className="playground-toggle-group"
            role="group"
            aria-label="Preview viewport mode"
          >
            <button
              type="button"
              className="landing-tab"
              aria-pressed={previewMode === 'desktop'}
              data-testid="preview-mode-desktop"
              onClick={() => setPreviewMode('desktop')}
            >
              Desktop (3-Pane)
            </button>
            <button
              type="button"
              className="landing-tab"
              aria-pressed={previewMode === 'mobile'}
              data-testid="preview-mode-mobile"
              onClick={() => setPreviewMode('mobile')}
            >
              Mobile (390px)
            </button>
          </div>

          <button
            type="button"
            className="landing-btn"
            onClick={onToggleForceReplay}
            aria-pressed={forceReplay}
            data-testid="toggle-demo-replay-btn"
          >
            {forceReplay ? 'Use Live Server First' : 'Simulate Demo Replay'}
          </button>
        </div>

        {replayActive ? (
          <div
            className="demo-replay-banner"
            role="status"
            data-testid="demo-replay-banner"
          >
            <span>
              <strong>Demo Replay Mode</strong> —{' '}
              {replayReason ??
                'Streaming deterministic grounded responses with verified citations.'}
            </span>
          </div>
        ) : null}

        <div
          className={
            previewMode === 'mobile'
              ? 'playground-frame playground-frame--mobile'
              : 'playground-frame playground-frame--desktop'
          }
          data-testid="playground-frame"
          data-preview-mode={previewMode}
        >
          <KairoChat config={chatConfig} apiClient={apiClient} />
        </div>
      </div>
    </section>
  );
}
