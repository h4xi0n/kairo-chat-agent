export const KAIRO_TOKENS_CSS = `:host,
.kairo-root {
  --kairo-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  --kairo-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  --kairo-bg: #ffffff;
  --kairo-surface: #f8fafc;
  --kairo-surface-elevated: #ffffff;
  --kairo-surface-muted: #f1f5f9;
  --kairo-border: #718096;
  --kairo-border-subtle: #e2e8f0;
  --kairo-text: #0f172a;
  --kairo-text-muted: #475569;
  --kairo-text-inverse: #ffffff;
  --kairo-accent: #1d4ed8;
  --kairo-accent-hover: #1e40af;
  --kairo-accent-soft: #eff6ff;
  --kairo-accent-text: #1e40af;
  --kairo-accent-ring: rgba(37, 99, 235, 0.18);
  --kairo-user-bubble-bg: linear-gradient(135deg, #1d4ed8 0%, #0e7490 100%);
  --kairo-user-bubble-text: #ffffff;
  --kairo-assistant-bubble-bg: #f8fafc;
  --kairo-assistant-bubble-text: #0f172a;
  --kairo-success: #15803d;
  --kairo-success-soft: #dcfce7;
  --kairo-warning: #a16207;
  --kairo-warning-soft: #fef9c3;
  --kairo-danger: #b91c1c;
  --kairo-danger-soft: #fee2e2;
  --kairo-focus-ring: #2563eb;
  --kairo-backdrop: rgba(15, 23, 42, 0.48);
  --kairo-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --kairo-shadow-md: 0 8px 24px rgba(15, 23, 42, 0.08);
  --kairo-shadow-lg: 0 18px 42px rgba(15, 23, 42, 0.14);
  --kairo-radius-sm: 10px;
  --kairo-radius-md: 14px;
  --kairo-radius-lg: 18px;
  --kairo-radius-full: 9999px;
}
:host([data-kairo-theme='dark']),
.kairo-root[data-kairo-theme='dark'] {
  --kairo-bg: #090d16;
  --kairo-surface: #0f1624;
  --kairo-surface-elevated: #162032;
  --kairo-surface-muted: #1b273b;
  --kairo-border: #64748b;
  --kairo-border-subtle: #1c283d;
  --kairo-text: #f8fafc;
  --kairo-text-muted: #cbd5e1;
  --kairo-text-inverse: #ffffff;
  --kairo-accent: #2563eb;
  --kairo-accent-hover: #1d4ed8;
  --kairo-accent-soft: rgba(37, 99, 235, 0.18);
  --kairo-accent-text: #93c5fd;
  --kairo-accent-ring: rgba(59, 130, 246, 0.28);
  --kairo-user-bubble-bg: linear-gradient(135deg, #2563eb 0%, #0e7490 100%);
  --kairo-user-bubble-text: #ffffff;
  --kairo-assistant-bubble-bg: #11192a;
  --kairo-assistant-bubble-text: #f8fafc;
  --kairo-success: #4ade80;
  --kairo-success-soft: rgba(21, 128, 61, 0.24);
  --kairo-warning: #facc15;
  --kairo-warning-soft: rgba(161, 98, 7, 0.26);
  --kairo-danger: #f87171;
  --kairo-danger-soft: rgba(185, 28, 28, 0.24);
  --kairo-focus-ring: #60a5fa;
  --kairo-backdrop: rgba(2, 6, 23, 0.72);
  --kairo-shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.4);
  --kairo-shadow-md: 0 8px 26px rgba(0, 0, 0, 0.48);
  --kairo-shadow-lg: 0 18px 46px rgba(0, 0, 0, 0.65);
}
@media (prefers-color-scheme: dark) {
  :host([data-kairo-theme='system']),
  .kairo-root[data-kairo-theme='system'] {
    --kairo-bg: #090d16;
    --kairo-surface: #0f1624;
    --kairo-surface-elevated: #162032;
    --kairo-surface-muted: #1b273b;
    --kairo-border: #64748b;
    --kairo-border-subtle: #1c283d;
    --kairo-text: #f8fafc;
    --kairo-text-muted: #cbd5e1;
    --kairo-text-inverse: #ffffff;
    --kairo-accent: #2563eb;
    --kairo-accent-hover: #1d4ed8;
    --kairo-accent-soft: rgba(37, 99, 235, 0.18);
    --kairo-accent-text: #93c5fd;
    --kairo-accent-ring: rgba(59, 130, 246, 0.28);
    --kairo-user-bubble-bg: linear-gradient(135deg, #2563eb 0%, #0e7490 100%);
    --kairo-user-bubble-text: #ffffff;
    --kairo-assistant-bubble-bg: #11192a;
    --kairo-assistant-bubble-text: #f8fafc;
    --kairo-success: #4ade80;
    --kairo-success-soft: rgba(21, 128, 61, 0.24);
    --kairo-warning: #facc15;
    --kairo-warning-soft: rgba(161, 98, 7, 0.26);
    --kairo-danger: #f87171;
    --kairo-danger-soft: rgba(185, 28, 28, 0.24);
    --kairo-focus-ring: #60a5fa;
    --kairo-backdrop: rgba(2, 6, 23, 0.72);
    --kairo-shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.4);
    --kairo-shadow-md: 0 8px 26px rgba(0, 0, 0, 0.48);
    --kairo-shadow-lg: 0 18px 46px rgba(0, 0, 0, 0.65);
  }
}`;

export const KAIRO_STYLES_CSS = `.kairo-root,
.kairo-root *,
.kairo-root *::before,
.kairo-root *::after { box-sizing: border-box; }
.kairo-root {
  font-family: var(--kairo-font-sans);
  color: var(--kairo-text);
  background: var(--kairo-bg);
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  position: relative;
  width: 100%;
  height: 100%;
  min-height: min(520px, calc(100dvh - 96px));
  overflow: hidden;
  border: 1px solid var(--kairo-border-subtle);
  border-radius: var(--kairo-radius-lg);
  box-shadow: var(--kairo-shadow-md);
}
.kairo-root :focus-visible { outline: 2px solid var(--kairo-focus-ring); outline-offset: 2px; }
.kairo-touch-target { min-width: 48px; min-height: 48px; }
.kairo-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-width: 48px; min-height: 48px; padding: 0 14px;
  border-radius: var(--kairo-radius-sm); border: 1px solid var(--kairo-border);
  background: var(--kairo-surface-elevated); color: var(--kairo-text);
  font-family: inherit; font-size: 0.875rem; font-weight: 500; cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease, transform 120ms ease;
}
.kairo-btn:hover:not(:disabled) { background: var(--kairo-surface-muted); border-color: var(--kairo-accent); }
.kairo-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.kairo-btn--primary { background: var(--kairo-accent); border-color: var(--kairo-accent); color: var(--kairo-text-inverse); box-shadow: 0 2px 10px var(--kairo-accent-ring); }
.kairo-btn--primary:hover:not(:disabled) { background: var(--kairo-accent-hover); border-color: var(--kairo-accent-hover); }
.kairo-btn--ghost { border-color: transparent; background: transparent; }
.kairo-btn--ghost:hover:not(:disabled) { background: var(--kairo-surface-muted); border-color: transparent; }
.kairo-shell { display: flex; flex: 1 1 auto; min-height: 0; width: 100%; position: relative; overflow: hidden; }
.kairo-sidebar { width: 260px; flex-shrink: 0; background: var(--kairo-surface); border-right: 1px solid var(--kairo-border-subtle); display: flex; flex-direction: column; min-height: 0; }
.kairo-sidebar--collapsed { display: none; }
.kairo-drawer-backdrop { position: absolute; inset: 0; background: var(--kairo-backdrop); backdrop-filter: blur(4px); z-index: 30; display: flex; }
.kairo-sidebar--drawer { position: relative; z-index: 31; width: min(300px, 85vw); height: 100%; box-shadow: var(--kairo-shadow-lg); }
.kairo-sidebar-header { padding: 12px; border-bottom: 1px solid var(--kairo-border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.kairo-sidebar-list { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: thin; scrollbar-color: var(--kairo-border) transparent; padding: 8px; display: flex; flex-direction: column; gap: 4px; }
.kairo-session-item { display: flex; align-items: center; gap: 6px; }
.kairo-session-btn { flex: 1 1 auto; justify-content: flex-start; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kairo-session-btn--active { background: var(--kairo-accent-soft); border-color: var(--kairo-accent); color: var(--kairo-accent-text); font-weight: 600; }
.kairo-main { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--kairo-bg); }
.kairo-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 16px; border-bottom: 1px solid var(--kairo-border-subtle); background: var(--kairo-surface); flex-wrap: wrap; }
.kairo-header-title-group { display: flex; align-items: center; gap: 10px; min-width: 0; }
.kairo-header-title { margin: 0; font-size: 1rem; font-weight: 600; letter-spacing: -0.01em; color: var(--kairo-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kairo-badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: var(--kairo-radius-full); font-size: 0.75rem; font-weight: 600; background: var(--kairo-surface-muted); color: var(--kairo-text-muted); border: 1px solid var(--kairo-border-subtle); }
.kairo-badge--public { background: var(--kairo-success-soft); color: var(--kairo-success); }
.kairo-badge--internal { background: var(--kairo-warning-soft); color: var(--kairo-warning); }
.kairo-badge--restricted { background: var(--kairo-danger-soft); color: var(--kairo-danger); }
.kairo-header-actions { display: flex; align-items: center; gap: 6px; }
.kairo-offline-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 16px; background: var(--kairo-warning-soft); color: var(--kairo-warning); border-bottom: 1px solid var(--kairo-border); font-size: 0.875rem; font-weight: 500; }
.kairo-messages { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior-y: contain; scrollbar-width: thin; scrollbar-color: var(--kairo-border) transparent; padding: 20px 16px; }
.kairo-messages:focus-visible { outline: 2px solid var(--kairo-focus-ring); outline-offset: -2px; }
.kairo-messages-inner { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
.kairo-welcome { background: var(--kairo-surface); border: 1px solid var(--kairo-border-subtle); border-radius: var(--kairo-radius-lg); padding: 20px; box-shadow: var(--kairo-shadow-sm); }
.kairo-starter-prompts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.kairo-starter-prompts .kairo-btn { border-radius: var(--kairo-radius-full); background: var(--kairo-surface-elevated); border-color: var(--kairo-border); font-size: 0.8125rem; padding: 6px 14px; text-align: left; height: auto; }
.kairo-starter-prompts .kairo-btn:hover:not(:disabled) { background: var(--kairo-accent-soft); border-color: var(--kairo-accent); color: var(--kairo-accent-text); }
.kairo-message { display: flex; flex-direction: column; gap: 6px; max-width: 100%; }
.kairo-message--user { align-items: flex-end; }
.kairo-message--assistant { align-items: flex-start; }
.kairo-bubble { max-width: 92%; padding: 13px 16px; border-radius: var(--kairo-radius-md); word-break: break-word; overflow-wrap: anywhere; box-shadow: var(--kairo-shadow-sm); }
.kairo-bubble--user { background: var(--kairo-user-bubble-bg); color: var(--kairo-user-bubble-text); border-bottom-right-radius: 4px; }
.kairo-bubble--assistant { background: var(--kairo-assistant-bubble-bg); color: var(--kairo-assistant-bubble-text); border: 1px solid var(--kairo-border-subtle); border-bottom-left-radius: 4px; width: 100%; }
.kairo-markdown { font-size: 0.9375rem; line-height: 1.65; }
.kairo-markdown p { margin: 0 0 8px; }
.kairo-markdown p:last-child { margin-bottom: 0; }
.kairo-markdown pre { background: var(--kairo-surface-muted); border: 1px solid var(--kairo-border-subtle); padding: 12px; border-radius: var(--kairo-radius-sm); overflow-x: auto; font-family: var(--kairo-font-mono); font-size: 0.85rem; }
.kairo-markdown code { font-family: var(--kairo-font-mono); font-size: 0.85em; background: var(--kairo-surface-muted); padding: 2px 5px; border-radius: 5px; }
.kairo-citations-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.kairo-citation-chip { min-width: 48px; min-height: 48px; padding: 0 14px; border-radius: var(--kairo-radius-full); border: 1px solid var(--kairo-accent); background: var(--kairo-accent-soft); color: var(--kairo-accent-text); font-weight: 600; font-size: 0.8125rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background-color 150ms ease, color 150ms ease, transform 120ms ease; }
.kairo-citation-chip:hover { background: var(--kairo-accent); color: var(--kairo-text-inverse); }
.kairo-steps { margin-bottom: 10px; border: 1px solid var(--kairo-border-subtle); border-radius: var(--kairo-radius-sm); background: var(--kairo-surface-elevated); overflow: hidden; }
.kairo-steps-toggle { width: 100%; justify-content: space-between; border: none; border-radius: 0; background: transparent; }
.kairo-steps-list { list-style: none; margin: 0; padding: 8px 12px 12px; display: flex; flex-direction: column; gap: 6px; border-top: 1px solid var(--kairo-border-subtle); font-size: 0.8125rem; color: var(--kairo-text-muted); }
.kairo-composer { padding: 12px 16px; border-top: 1px solid var(--kairo-border-subtle); background: var(--kairo-surface); }
.kairo-composer-inner { max-width: 760px; margin: 0 auto; display: flex; align-items: flex-end; gap: 10px; }
.kairo-textarea { flex: 1 1 auto; min-height: 48px; max-height: 160px; resize: vertical; overscroll-behavior-y: contain; padding: 12px 14px; border-radius: var(--kairo-radius-md); border: 1px solid var(--kairo-border); background: var(--kairo-bg); color: var(--kairo-text); font-family: inherit; font-size: 0.9375rem; line-height: 1.4; transition: border-color 150ms ease, box-shadow 150ms ease; }
.kairo-textarea:focus { outline: 2px solid transparent; border-color: var(--kairo-accent); box-shadow: 0 0 0 3px var(--kairo-accent-ring); }
.kairo-textarea:focus-visible { outline: 2px solid var(--kairo-focus-ring); outline-offset: 2px; }
.kairo-inspector-desktop { width: 340px; flex-shrink: 0; border-left: 1px solid var(--kairo-border-subtle); background: var(--kairo-surface); display: flex; flex-direction: column; min-height: 0; }
.kairo-inspector-tablet { position: absolute; top: 0; right: 0; bottom: 0; width: 320px; z-index: 32; background: var(--kairo-surface); border-left: 1px solid var(--kairo-border); box-shadow: var(--kairo-shadow-lg); display: flex; flex-direction: column; min-height: 0; }
.kairo-inspector-mobile { position: absolute; left: 0; right: 0; bottom: 0; max-height: 75dvh; z-index: 32; background: var(--kairo-surface-elevated); border-top: 1px solid var(--kairo-border); border-top-left-radius: var(--kairo-radius-lg); border-top-right-radius: var(--kairo-radius-lg); box-shadow: var(--kairo-shadow-lg); display: flex; flex-direction: column; min-height: 0; padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px)); }
.kairo-sheet-handle { width: 40px; height: 4px; border-radius: var(--kairo-radius-full); background: var(--kairo-border); margin: 8px auto 4px; }
.kairo-inspector-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--kairo-border-subtle); }
.kairo-inspector-body { padding: 14px; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: thin; scrollbar-color: var(--kairo-border) transparent; display: flex; flex-direction: column; gap: 10px; }
.kairo-modal-backdrop { position: absolute; inset: 0; background: var(--kairo-backdrop); backdrop-filter: blur(4px); z-index: 40; display: flex; align-items: center; justify-content: center; padding: 16px; }
.kairo-modal { width: min(560px, 100%); max-height: 85%; background: var(--kairo-surface-elevated); border: 1px solid var(--kairo-border); border-radius: var(--kairo-radius-lg); box-shadow: var(--kairo-shadow-lg); display: flex; flex-direction: column; overflow: hidden; }
.kairo-modal-body { padding: 16px; min-height: 0; overflow-y: auto; overscroll-behavior-y: contain; scrollbar-width: thin; scrollbar-color: var(--kairo-border) transparent; display: flex; flex-direction: column; gap: 12px; }
.kairo-error-card { padding: 20px; border-radius: var(--kairo-radius-md); border: 1px solid var(--kairo-danger); background: var(--kairo-danger-soft); color: var(--kairo-danger); }
.kairo-inline-error { padding: 10px 12px; border-radius: var(--kairo-radius-sm); background: var(--kairo-danger-soft); color: var(--kairo-danger); font-size: 0.875rem; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.kairo-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.kairo-file-input { min-height: 48px; min-width: 48px; padding: 10px 12px; border: 1px dashed var(--kairo-border); border-radius: var(--kairo-radius-sm); background: var(--kairo-surface); color: var(--kairo-text); cursor: pointer; font-family: inherit; font-size: 0.875rem; }
.kairo-btn--danger { background: var(--kairo-danger-soft); border-color: var(--kairo-danger); color: var(--kairo-danger); }
.kairo-composer-status { max-width: 760px; margin: 6px auto 0; font-size: 0.8125rem; color: var(--kairo-text-muted); }
@media (prefers-reduced-motion: reduce) {
  .kairo-root *, .kairo-root *::before, .kairo-root *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}`;

export const KAIRO_ALL_CSS = `${KAIRO_TOKENS_CSS}\n${KAIRO_STYLES_CSS}`;
