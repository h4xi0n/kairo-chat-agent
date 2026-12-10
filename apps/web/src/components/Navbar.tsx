import type { ThemeMode } from '@kairo/core';

export interface NavbarProps {
  theme: Exclude<ThemeMode, 'system'>;
  onToggleTheme: () => void;
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  return (
    <header className="landing-nav">
      <div className="landing-container landing-nav-inner">
        <a href="#top" className="landing-brand" aria-label="Kairo Home">
          <img
            src="/favicon.svg"
            alt=""
            width={28}
            height={28}
            aria-hidden="true"
          />
          <span>Kairo</span>
        </a>

        <nav className="landing-nav-links" aria-label="Primary navigation">
          <a href="#features" className="landing-nav-link">
            Features
          </a>
          <a href="#playground" className="landing-nav-link">
            Live Playground
          </a>
          <a href="#quickstart" className="landing-nav-link">
            Quickstart
          </a>
          <a href="#security" className="landing-nav-link">
            Security
          </a>
          <button
            type="button"
            className="landing-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            data-testid="landing-theme-toggle"
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </nav>
      </div>
    </header>
  );
}
