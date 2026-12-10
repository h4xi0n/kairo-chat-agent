import { useCallback, useEffect, useMemo, useState } from 'react';
import type { KairoTelemetryEvent, ModelProvider, ThemeMode } from '@kairo/core';
import { Navbar } from './components/Navbar.js';
import { Hero } from './components/Hero.js';
import { FeatureGrid } from './components/FeatureGrid.js';
import { LiveDemoSection } from './components/LiveDemoSection.js';
import { QuickstartSection } from './components/QuickstartSection.js';
import { Footer } from './components/Footer.js';
import { DemoFallbackApiClient } from './data/demoReplay.js';
import { getStoredQuickstartTab, type QuickstartPlatform } from './data/snippets.js';

export interface AppProps {
  onTelemetry?: (event: KairoTelemetryEvent) => void;
}

export function App({ onTelemetry }: AppProps) {
  const [theme, setTheme] = useState<Exclude<ThemeMode, 'system'>>('dark');
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [modelProvider, setModelProvider] = useState<ModelProvider>('mock');
  const [replayActive, setReplayActive] = useState<boolean>(false);
  const [replayReason, setReplayReason] = useState<string | null>(null);
  const [forceReplay, setForceReplay] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const apiClient = useMemo(
    () =>
      new DemoFallbackApiClient({
        apiBaseUrl: '/api/v1',
        timeoutMs: 6000,
        onReplayActivated: (reason) => {
          setReplayActive(true);
          setReplayReason(reason);
        },
      }),
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    void apiClient.checkBackendHealth(controller.signal).then((health) => {
      if (controller.signal.aborted) return;
      const isOnline = Boolean(health?.ok);
      setBackendOnline(isOnline);
      setModelProvider(isOnline && health?.provider ? health.provider : 'mock');
    });
    return () => controller.abort();
  }, [apiClient]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleForceReplay = useCallback(() => {
    setForceReplay((prev) => {
      const next = !prev;
      apiClient.setForceReplay(next);
      setReplayActive(next);
      setReplayReason(
        next ? 'Demo Replay Mode enabled manually' : null
      );
      return next;
    });
  }, [apiClient]);

  const handleCtaClick = useCallback(
    (ctaId: string, frameworkTab?: QuickstartPlatform) => {
      const viewport =
        typeof window !== 'undefined' && window.innerWidth < 768
          ? 'mobile'
          : 'desktop';
      onTelemetry?.({
        type: 'kairo_marketing_cta_clicked',
        cta_id: ctaId,
        framework_tab: frameworkTab ?? getStoredQuickstartTab(),
        viewport,
      });
    },
    [onTelemetry]
  );

  const activeProvider: ModelProvider =
    backendOnline && !replayActive && !forceReplay ? modelProvider : 'mock';

  return (
    <div className="landing-shell" data-theme={theme} data-testid="kairo-landing-root">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <Navbar theme={theme} onToggleTheme={handleToggleTheme} />
      <main id="main-content">
        <Hero
          backendOnline={backendOnline}
          onCtaClick={(id) => handleCtaClick(id)}
          onTelemetry={onTelemetry}
        />
        <FeatureGrid />
        <LiveDemoSection
          theme={theme}
          apiClient={apiClient}
          modelProvider={activeProvider}
          replayActive={replayActive}
          replayReason={replayReason}
          forceReplay={forceReplay}
          onToggleForceReplay={handleToggleForceReplay}
          onTelemetry={onTelemetry}
        />
        <QuickstartSection onCtaClick={handleCtaClick} />
      </main>
      <Footer />
    </div>
  );
}
