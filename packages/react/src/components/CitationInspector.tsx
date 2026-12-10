import { useEffect, useRef } from 'react';
import { sanitizeMarkdownHtml, type Citation } from '@kairo/core';
import { useFocusTrap } from '../hooks/useFocusTrap.js';
import type { ViewportBreakpoint } from '../hooks/useViewportBreakpoint.js';

export interface CitationInspectorProps {
  citation: Citation | null;
  breakpoint: ViewportBreakpoint;
  onClose: () => void;
}

export function CitationInspector({
  citation,
  breakpoint,
  onClose,
}: CitationInspectorProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const swipeStartYRef = useRef<number | null>(null);
  const isModalOverlay = citation !== null && breakpoint !== 'desktop';

  useFocusTrap(containerRef, isModalOverlay, onClose);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [citation?.index, citation?.documentId]);

  if (!citation) return null;

  const panelClass =
    breakpoint === 'mobile'
      ? 'kairo-inspector-mobile'
      : breakpoint === 'tablet'
        ? 'kairo-inspector-tablet'
        : 'kairo-inspector-desktop';

  const safeExcerpt = sanitizeMarkdownHtml(citation.excerpt);

  const handleSwipeStart = (clientY: number) => {
    if (breakpoint !== 'mobile') return;
    swipeStartYRef.current = clientY;
  };

  const handleSwipeEnd = (clientY: number) => {
    if (breakpoint !== 'mobile' || swipeStartYRef.current === null) return;
    const deltaY = clientY - swipeStartYRef.current;
    swipeStartYRef.current = null;
    if (deltaY > 48) {
      onClose();
    }
  };

  const panel = (
    <aside
      ref={containerRef}
      className={panelClass}
      role={isModalOverlay ? 'dialog' : 'region'}
      aria-modal={isModalOverlay ? true : undefined}
      aria-label={`Citation ${citation.index} details`}
      data-testid="kairo-citation-inspector"
      data-presentation={breakpoint === 'mobile' ? 'bottom-sheet' : 'side-panel'}
    >
      {breakpoint === 'mobile' ? (
        <div
          className="kairo-sheet-handle"
          aria-hidden="true"
          onTouchStart={(e) => {
            if (e.touches[0]) handleSwipeStart(e.touches[0].clientY);
          }}
          onTouchEnd={(e) => {
            if (e.changedTouches[0]) handleSwipeEnd(e.changedTouches[0].clientY);
          }}
          onPointerDown={(e) => handleSwipeStart(e.clientY)}
          onPointerUp={(e) => handleSwipeEnd(e.clientY)}
        />
      ) : null}
      <div
        className="kairo-inspector-header"
        onTouchStart={(e) => {
          if (e.touches[0]) handleSwipeStart(e.touches[0].clientY);
        }}
        onTouchEnd={(e) => {
          if (e.changedTouches[0]) handleSwipeEnd(e.changedTouches[0].clientY);
        }}
      >
        <strong>
          Source [{citation.index}] — {citation.title}
        </strong>
        <button
          type="button"
          className="kairo-btn kairo-btn--ghost kairo-touch-target"
          onClick={onClose}
          aria-label="Close citation inspector"
        >
          ✕
        </button>
      </div>
      <div ref={bodyRef} className="kairo-inspector-body">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <span className="kairo-badge">
            Confidence: {Math.round(citation.score * 100)}%
          </span>
          {citation.location ? (
            <span className="kairo-badge">{citation.location}</span>
          ) : null}
        </div>
        <div
          className="kairo-markdown"
          style={{
            padding: '12px',
            borderRadius: 'var(--kairo-radius-sm)',
            background: 'var(--kairo-bg)',
            border: '1px solid var(--kairo-border-subtle)',
          }}
          dangerouslySetInnerHTML={{ __html: safeExcerpt }}
        />
      </div>
    </aside>
  );

  if (isModalOverlay) {
    return (
      <div
        className="kairo-drawer-backdrop"
        data-testid="kairo-citation-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {panel}
      </div>
    );
  }

  return panel;
}
