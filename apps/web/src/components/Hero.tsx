import type { KairoTelemetryEvent } from '@kairo/core';

export interface HeroProps {
  backendOnline: boolean | null;
  onCtaClick: (ctaId: string) => void;
  onTelemetry?: (event: KairoTelemetryEvent) => void;
}

const ARCHITECTURE_HIGHLIGHTS = [
  'Zero-Docker Hono + SSE',
  'Hybrid Dense + BM25 RAG',
  'Shadow DOM <kairo-chat>',
  'WCAG 2.1 AA + 48px Touch Targets',
];

export function Hero({ backendOnline, onCtaClick }: HeroProps) {
  const statusLabel =
    backendOnline === true
      ? 'Live RAG Server Connected'
      : backendOnline === false
        ? 'Demo Replay Mode Ready'
        : 'Checking RAG Server...';

  const statusClass =
    backendOnline === true
      ? 'landing-status-pill landing-status-pill--live'
      : backendOnline === false
        ? 'landing-status-pill landing-status-pill--demo'
        : 'landing-status-pill';

  return (
    <section id="top" className="landing-hero">
      <div className="landing-container landing-hero-content">
        <span
          className={statusClass}
          role="status"
          data-testid="backend-status-badge"
        >
          {statusLabel}
        </span>

        <h1 className="landing-hero-title">
          <span className="landing-gradient-text">Grounded intelligence,</span>{' '}
          dropped into any app in minutes.
        </h1>

        <p className="landing-hero-subtitle">
          Kairo is a production-grade RAG AI Agent Chatbot and universal SDK
          for React, Web Components, and Mobile PWAs—complete with 60 fps
          streaming, verifiable inline citations, and zero-hallucination gating.
        </p>

        <div className="landing-hero-actions">
          <a
            href="#playground"
            className="landing-btn landing-btn--primary"
            onClick={() => onCtaClick('hero_try_playground')}
          >
            Try Live Playground
          </a>
          <a
            href="#quickstart"
            className="landing-btn"
            onClick={() => onCtaClick('hero_quickstart_sdk')}
          >
            Quickstart SDK
          </a>
        </div>

        <ul className="landing-highlights" aria-label="Architecture highlights">
          {ARCHITECTURE_HIGHLIGHTS.map((item) => (
            <li key={item} className="landing-highlight-chip">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
