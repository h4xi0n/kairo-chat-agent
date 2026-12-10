export function Footer() {
  return (
    <footer id="security" className="landing-footer">
      <div className="landing-container landing-footer-grid">
        <div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.125rem' }}>
            Security, Privacy &amp; Compliance
          </h2>
          <p className="landing-section-desc">
            Provider API keys remain strictly on <code>apps/server</code> and
            are never bundled or accepted by client SDKs. All retrieved chunks
            and LLM outputs pass through strict XSS HTML sanitization, escaped
            XML prompt delimiters, and WCAG 2.1 AA accessible UI primitives.
          </p>
        </div>

        <div className="landing-footer-links" aria-label="Footer links">
          <a href="#features" className="landing-nav-link">
            Core Capabilities
          </a>
          <a href="#playground" className="landing-nav-link">
            Live Playground
          </a>
          <a href="#quickstart" className="landing-nav-link">
            SDK Quickstart
          </a>
        </div>
      </div>
    </footer>
  );
}
