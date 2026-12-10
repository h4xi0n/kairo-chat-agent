import { useEffect, useRef } from 'react';
import type { ChatMessage, Citation } from '@kairo/core';
import { MessageBubble } from './MessageBubble.js';

export interface MessageListProps {
  messages: ChatMessage[];
  welcomeMessage?: string;
  starterPrompts?: string[];
  onSelectStarterPrompt: (prompt: string) => void;
  onOpenCitation: (citation: Citation) => void;
  onRetry: () => void;
}

export function MessageList({
  messages,
  welcomeMessage,
  starterPrompts,
  onSelectStarterPrompt,
  onOpenCitation,
  onRetry,
}: MessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);

  const lastMessage = messages[messages.length - 1];
  const isStreaming = lastMessage?.status === 'streaming';
  const latestErrorId = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.status === 'error')?.id;

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom <= 80;
  };

  useEffect(() => {
    if (!isNearBottomRef.current) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bottomRef.current?.scrollIntoView?.({
      behavior: isStreaming || prefersReducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages.length, lastMessage?.content, isStreaming]);

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="kairo-messages"
      role="log"
      aria-label="Conversation"
      data-testid="kairo-message-list"
    >
      {isStreaming ? (
        <div className="kairo-sr-only" role="status" aria-live="polite">
          Assistant is responding
        </div>
      ) : null}
      <div className="kairo-messages-inner">
        {messages.length === 0 ? (
          welcomeMessage || (starterPrompts && starterPrompts.length > 0) ? (
            <div className="kairo-welcome">
              {welcomeMessage ? <p style={{ margin: 0 }}>{welcomeMessage}</p> : null}
              {starterPrompts && starterPrompts.length > 0 ? (
                <div className="kairo-starter-prompts">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="kairo-btn kairo-touch-target"
                      onClick={() => onSelectStarterPrompt(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="kairo-welcome">
              <p style={{ margin: 0 }}>Ask a question below to start the conversation.</p>
            </div>
          )
        ) : null}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onOpenCitation={onOpenCitation}
            onRetry={
              message.status === 'error' && message.id === latestErrorId ? onRetry : undefined
            }
          />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
