import {
  DEFAULT_MIN_CONFIDENCE,
  DEFAULT_TIMEOUT_MS,
  DEFAULT_TOP_K,
} from '../schema/api.js';
import { KairoConfigSchema, type KairoConfig } from '../schema/config.js';
import { redactSecrets } from '../security/redact.js';

export interface ConfigValidationIssue {
  path: string;
  message: string;
}

export type ValidateKairoConfigResult =
  | { ok: true; config: KairoConfig }
  | { ok: false; issues: ConfigValidationIssue[] };

/**
 * Validates raw SDK configuration without throwing into the host application.
 * Redacts any secret-like strings from validation error messages.
 */
export function validateKairoConfig(raw: unknown): ValidateKairoConfigResult {
  try {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        ok: false,
        issues: [
          {
            path: '',
            message: 'Kairo configuration must be a non-null object.',
          },
        ],
      };
    }

    const parsed = KairoConfigSchema.safeParse(raw);
    if (!parsed.success) {
      const issues: ConfigValidationIssue[] = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: redactSecrets(issue.message),
      }));
      return { ok: false, issues };
    }

    const normalized: KairoConfig = {
      ...parsed.data,
      apiBaseUrl: parsed.data.apiBaseUrl ?? '/api/v1',
      minConfidence: parsed.data.minConfidence ?? DEFAULT_MIN_CONFIDENCE,
      topK: parsed.data.topK ?? DEFAULT_TOP_K,
      timeoutMs: parsed.data.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      domainPreset: parsed.data.domainPreset ?? 'general',
    };

    return { ok: true, config: normalized };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Invalid configuration object';
    return {
      ok: false,
      issues: [
        {
          path: '',
          message: redactSecrets(rawMessage),
        },
      ],
    };
  }
}
