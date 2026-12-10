import type { ThemeMode } from '@kairo/core';

export interface ChatHeaderProps {
  agentName: string;
  provider: string;
  theme: ThemeMode;
  sourcesCount: number;
  onToggleSidebar: () => void;
  onOpenSources: () => void;
  onCycleTheme: () => void;
}

export function ChatHeader({
  agentName,
  provider,
  theme,
  sourcesCount,
  onToggleSidebar,
  onOpenSources,
  onCycleTheme,
}: ChatHeaderProps) {
  return (
    <header className="kairo-header">
      <div className="kairo-header-title-group">
        <button
          type="button"
          className="kairo-btn kairo-btn--ghost kairo-touch-target"
          onClick={onToggleSidebar}
          aria-label="Toggle chat history"
        >
          ☰
        </button>
        <h2 className="kairo-header-title">{agentName}</h2>
        <span className="kairo-badge" aria-label={`Model provider ${provider}`}>
          {provider}
        </span>
      </div>

      <div className="kairo-header-actions">
        <button
          type="button"
          className="kairo-btn kairo-touch-target"
          onClick={onOpenSources}
          aria-label="Knowledge Sources"
        >
          Sources ({sourcesCount})
        </button>
        <button
          type="button"
          className="kairo-btn kairo-touch-target"
          onClick={onCycleTheme}
          aria-label={`Switch theme (current: ${theme})`}
        >
          Theme: {theme}
        </button>
      </div>
    </header>
  );
}
