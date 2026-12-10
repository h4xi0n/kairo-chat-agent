import { redactSecrets, type ConfigValidationIssue } from '@kairo/core';

export interface KairoErrorCardProps {
  title?: string;
  issues?: ConfigValidationIssue[];
  errorMessage?: string;
}

/**
 * Isolated error card rendered when Kairo configuration is invalid or an
 * internal UI error occurs. Never crashes the host application and redacts secrets.
 */
export function KairoErrorCard({
  title = 'Kairo Configuration Error',
  issues,
  errorMessage,
}: KairoErrorCardProps) {
  return (
    <div className="kairo-root" data-testid="kairo-error-card">
      <div className="kairo-error-card" role="alert" aria-live="assertive">
        <h2 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 700 }}>{title}</h2>
        {errorMessage ? (
          <p style={{ margin: '0 0 8px' }}>{redactSecrets(errorMessage)}</p>
        ) : null}
        {issues && issues.length > 0 ? (
          <ul style={{ margin: 0, paddingLeft: '18px' }}>
            {issues.map((issue, idx) => (
              <li key={`${issue.path}-${idx}`}>
                {issue.path ? <strong>{issue.path}: </strong> : null}
                {redactSecrets(issue.message)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
