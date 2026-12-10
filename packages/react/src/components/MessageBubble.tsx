import { useMemo } from 'react';
import type { ChatMessage, Citation } from '@kairo/core';
import { renderSafeMarkdownHtml } from '../utils/markdown.js';
import { AgentStepsAccordion } from './AgentStepsAccordion.js';

export interface MessageBubbleProps {
  message: ChatMessage;
  onOpenCitation: (citation: Citation) => void;
  onRetry?: () => void;
}

export function MessageBubble({
  message,
  onOpenCitation,
  onRetry,
}: MessageBubbleProps) {
  const safeHtml = useMemo(
    () => (message.role === 'assistant' ? renderSafeMarkdownHtml(message.content) : ''),
    [message.role, message.content]
  );

  if (message.role === 'user') {
    return (
      <article
        className="kairo-message kairo-message--user"
        aria-label="You"
        data-testid={`kairo-msg-${message.id}`}
        data-status={message.status}
      >
        <div className="kairo-bubble kairo-bubble--user">
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.content}</p>
          {message.status === 'queued' ? (
            <span
              className="kairo-badge"
              style={{ marginTop: '6px' }}
              aria-label="Queued offline"
            >
              Queued offline
            </span>
          ) : null}
        </div>
      </article>
    );
  }

  return (
    <article
      className="kairo-message kairo-message--assistant"
      aria-label="Assistant"
      data-testid={`kairo-msg-${message.id}`}
      data-status={message.status}
    >
      <div className="kairo-bubble kairo-bubble--assistant">
        {message.steps && message.steps.length > 0 ? (
          <AgentStepsAccordion
            steps={message.steps}
            messageStatus={message.status}
          />
        ) : null}

        <div
          className="kairo-markdown"
          data-status={message.status}
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />

        {message.citations && message.citations.length > 0 ? (
          <div className="kairo-citations-row" aria-label="Citations">
            {message.citations.map((citation) => (
              <button
                key={`${citation.documentId}-${citation.index}`}
                type="button"
                className="kairo-citation-chip kairo-touch-target"
                onClick={() => onOpenCitation(citation)}
                aria-label={`[${citation.index}] ${citation.title}`}
              >
                [{citation.index}] {citation.title}
              </button>
            ))}
          </div>
        ) : null}

        {message.status === 'error' && message.errorMessage ? (
          <div className="kairo-inline-error" role="alert" style={{ marginTop: '10px' }}>
            <span>{message.errorMessage}</span>
            {onRetry ? (
              <button
                type="button"
                className="kairo-btn kairo-touch-target"
                onClick={onRetry}
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
