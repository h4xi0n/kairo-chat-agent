import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ChatUiState } from '../hooks/useKairoChat.js';

export interface ComposerBarProps {
  uiState: ChatUiState;
  sessionId?: string;
  onSend: (prompt: string) => void;
  onStop: () => void;
}

export function ComposerBar({ uiState, sessionId, onSend, onStop }: ComposerBarProps) {
  const [value, setValue] = useState('');
  const [streamingNotice, setStreamingNotice] = useState<string | null>(null);
  const draftsRef = useRef<Record<string, string>>({});
  const activeSessionRef = useRef<string | undefined>(sessionId);
  const isStreaming = uiState === 'streaming';

  useEffect(() => {
    if (!isStreaming) {
      setStreamingNotice(null);
    }
  }, [isStreaming]);

  useEffect(() => {
    const prevSessionId = activeSessionRef.current;
    if (prevSessionId === sessionId) return;
    activeSessionRef.current = sessionId;
    setValue(sessionId ? draftsRef.current[sessionId] ?? '' : '');
    setStreamingNotice(null);
  }, [sessionId]);

  const handleChange = (nextValue: string) => {
    setValue(nextValue);
    if (sessionId) {
      draftsRef.current[sessionId] = nextValue;
    }
  };

  const handleSubmit = () => {
    if (isStreaming) {
      setStreamingNotice('Response in progress — wait for completion or press Stop.');
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) return;
    setValue('');
    if (sessionId) {
      delete draftsRef.current[sessionId];
    }
    setStreamingNotice(null);
    onSend(trimmed);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="kairo-composer">
      <div className="kairo-composer-inner">
        <textarea
          className="kairo-textarea"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything about your knowledge base..."
          aria-label="Message input"
          rows={1}
        />
        {isStreaming ? (
          <button
            type="button"
            className="kairo-btn kairo-touch-target"
            onClick={onStop}
            aria-label="Stop generating"
          >
            Stop
          </button>
        ) : (
          <button
            type="button"
            className="kairo-btn kairo-btn--primary kairo-touch-target"
            onClick={handleSubmit}
            disabled={!value.trim()}
            aria-label="Send message"
          >
            Send
          </button>
        )}
      </div>
      {streamingNotice ? (
        <div className="kairo-composer-status" role="status" aria-live="polite">
          {streamingNotice}
        </div>
      ) : null}
    </div>
  );
}
