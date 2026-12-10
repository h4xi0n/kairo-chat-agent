export interface OfflineQueueBannerProps {
  isOffline: boolean;
  pendingCount: number;
  onRetry: () => void;
}

export function OfflineQueueBanner({
  isOffline,
  pendingCount,
  onRetry,
}: OfflineQueueBannerProps) {
  if (!isOffline && pendingCount === 0) return null;

  return (
    <div className="kairo-offline-banner" role="status" aria-live="polite">
      <span>
        {isOffline
          ? `Offline — ${pendingCount} queued prompt${pendingCount === 1 ? '' : 's'} saved locally.`
          : `${pendingCount} queued prompt${pendingCount === 1 ? '' : 's'} ready to send.`}
      </span>
      {pendingCount > 0 ? (
        <button
          type="button"
          className="kairo-btn kairo-touch-target"
          onClick={onRetry}
          disabled={isOffline}
          aria-label="Retry queued prompts"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
