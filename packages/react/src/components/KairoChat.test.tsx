import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KairoApiClient, MemoryKeyValueBackend, PendingQueue, SessionStore } from '@kairo/core';
import { KairoChat } from './KairoChat.js';

describe('#12 <KairoChat /> & <KairoErrorCard />', () => {
  it('mounts branding, theme, welcome message, starter prompts and emits kairo_sdk_initialized', () => {
    const onTelemetry = vi.fn();
    const sessionStore = new SessionStore(new MemoryKeyValueBackend());
    const pendingQueue = new PendingQueue(new MemoryKeyValueBackend());
    const apiClient = new KairoApiClient({
      fetchImpl: vi.fn(),
    });

    render(
      <KairoChat
        config={{
          agentName: 'Kairo Docs Assistant',
          modelProvider: 'mock',
          theme: 'dark',
          welcomeMessage: 'Welcome to Kairo!',
          starterPrompts: ['How does Kairo work?', 'Explain citations'],
          knowledgeSources: [
            { id: 'doc-1', title: 'Architecture Guide', type: 'document', visibility: 'public' },
          ],
          onTelemetry,
        }}
        apiClient={apiClient}
        sessionStore={sessionStore}
        pendingQueue={pendingQueue}
      />
    );

    const root = screen.getByTestId('kairo-chat-root');
    expect(root).toHaveAttribute('data-kairo-theme', 'dark');
    expect(screen.getByText('Kairo Docs Assistant')).toBeInTheDocument();
    expect(screen.getByText('Welcome to Kairo!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'How does Kairo work?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explain citations' })).toBeInTheDocument();

    expect(onTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'kairo_sdk_initialized',
        theme: 'dark',
        status: 'success',
      })
    );
  });

  it('mounts sanitized <KairoErrorCard /> on invalid config without crashing host', () => {
    render(
      <KairoChat
        config={{
          agentName: '',
          modelProvider: 'invalid-provider-sk-1234567890abcdefghijklmnop',
          knowledgeSources: [],
          theme: 'light',
        }}
      />
    );

    const errorCard = screen.getByTestId('kairo-error-card');
    expect(errorCard).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Kairo Configuration Error');
    expect(errorCard.textContent).not.toContain('sk-1234567890abcdefghijklmnop');
  });
});
