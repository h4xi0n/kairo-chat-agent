export interface FeatureItem {
  id: string;
  tag: string;
  title: string;
  description: string;
}

export const KAIRO_FEATURES: FeatureItem[] = [
  {
    id: 'hybrid-rag',
    tag: 'Zero-Hallucination Gate',
    title: 'Hybrid RAG + Zero-Hallucination Gate',
    description:
      'Combines 256-dim cosine similarity with BM25 lexical RRF fusion. Low-confidence queries short-circuit via retrieval_empty instead of fabricating answers.',
  },
  {
    id: 'rbac-security',
    tag: 'Security First',
    title: 'Pre-Retrieval RBAC/ACL Security',
    description:
      'Enforces tenant and role ACL filters before chunks enter context, isolates untrusted text in escaped XML tags, and keeps all provider keys strictly server-side.',
  },
  {
    id: 'adaptive-ui',
    tag: 'Desktop + Mobile',
    title: 'Adaptive Desktop & Mobile UI',
    description:
      'Renders a 3-pane desktop workspace (>= 1024px) with keyboard shortcuts and automatically adapts on mobile (< 768px) to a slide-over drawer and bottom-sheet inspector.',
  },
  {
    id: 'streaming-citations',
    tag: '60 fps UX',
    title: '60 fps Streaming & Inline Citations',
    description:
      'Batches SSE token deltas with requestAnimationFrame into an aria-live="polite" region, paired with collapsible agent steps and clickable [1]..[k] source chips.',
  },
  {
    id: 'universal-sdk',
    tag: 'Drop-in SDK',
    title: 'Universal Drop-in SDK (@kairo/react + <kairo-chat>)',
    description:
      'Ship declaratively with <KairoChat /> in React 18/19 or mount the framework-agnostic <kairo-chat> Shadow DOM custom element in any web stack.',
  },
  {
    id: 'offline-pwa',
    tag: 'Resilient Continuity',
    title: 'Offline Queue & PWA Continuity',
    description:
      'Persists conversation history and citations in IndexedDB with automatic localStorage fallback, queuing offline prompts for one-tap retry upon reconnect.',
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="landing-section">
      <div className="landing-container">
        <div className="landing-section-header">
          <span className="landing-eyebrow">Why Kairo</span>
          <h2 className="landing-section-title">
            Built for trustworthy answers, not fragile prototypes
          </h2>
          <p className="landing-section-desc">
            Every layer from document chunking to Shadow DOM rendering shares one
            strictly typed contract in <code>@kairo/core</code>.
          </p>
        </div>

        <div className="feature-grid" data-testid="feature-grid">
          {KAIRO_FEATURES.map((feature) => (
            <article
              key={feature.id}
              className="feature-card"
              data-testid={`feature-card-${feature.id}`}
            >
              <span className="feature-card-tag">{feature.tag}</span>
              <h3 className="feature-card-title">{feature.title}</h3>
              <p className="feature-card-desc">{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
