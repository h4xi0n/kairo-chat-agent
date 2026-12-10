import { describe, expect, it } from 'vitest';
import { validateKairoConfig } from '../config/validate.js';

describe('validateKairoConfig (#1)', () => {
  it('returns { ok: true, config } with defaults for valid configuration', () => {
    const result = validateKairoConfig({
      agentName: 'Kairo Docs Assistant',
      modelProvider: 'mock',
      knowledgeSources: [
        { id: 'doc-1', title: 'Getting Started', type: 'inline', content: 'Hello Kairo' },
      ],
      theme: 'system',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.agentName).toBe('Kairo Docs Assistant');
      expect(result.config.apiBaseUrl).toBe('/api/v1');
      expect(result.config.minConfidence).toBe(0.25);
      expect(result.config.topK).toBe(5);
      expect(result.config.timeoutMs).toBe(15000);
    }
  });

  it('returns { ok: false, issues } without throwing for null or invalid inputs', () => {
    const nullResult = validateKairoConfig(null);
    expect(nullResult.ok).toBe(false);

    const invalidResult = validateKairoConfig({
      agentName: '',
      modelProvider: 'unknown-provider',
      knowledgeSources: 'not-an-array',
      theme: 'neon',
    });
    expect(invalidResult.ok).toBe(false);
    if (!invalidResult.ok) {
      expect(invalidResult.issues.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('rejects unknown fields (like apiKey) and redacts secret-like strings in error output', () => {
    const throwingProxy = new Proxy(
      {},
      {
        get() {
          throw new Error('Failed reading sk-proj-secret1234567890abcdef');
        },
      }
    );

    const proxyResult = validateKairoConfig(throwingProxy);
    expect(proxyResult.ok).toBe(false);
    if (!proxyResult.ok) {
      const joined = proxyResult.issues.map((i) => i.message).join(' ');
      expect(joined).not.toContain('sk-proj-secret1234567890abcdef');
      expect(joined).toContain('[REDACTED]');
    }

    const strictResult = validateKairoConfig({
      agentName: 'Kairo',
      modelProvider: 'openai',
      knowledgeSources: [],
      theme: 'light',
      apiKey: 'sk-live-1234567890',
    });
    expect(strictResult.ok).toBe(false);
  });

  it('supports optional audience, authToken, and domainPreset (healthcare | general)', () => {
    const result = validateKairoConfig({
      agentName: 'St. Jude Patient Portal',
      modelProvider: 'mock',
      knowledgeSources: [
        {
          id: 'doc-1',
          title: 'Discharge FAQ',
          type: 'inline',
          content: 'Follow up with your care team.',
          visibility: 'public',
          allowedRoles: ['patient', 'staff', 'admin'],
        },
      ],
      theme: 'light',
      audience: 'patient',
      authToken: 'tok_patient_session_123',
      domainPreset: 'healthcare',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.audience).toBe('patient');
      expect(result.config.authToken).toBe('tok_patient_session_123');
      expect(result.config.domainPreset).toBe('healthcare');
    }
  });
});
