import { AlertTriangle, Info, RefreshCw } from 'lucide-react';

export default function ErrorBanner({
  connectionStatus,
  error,
  consecutiveFailures,
  preservedCount,
  isPaused,
  apiMessage,
  onRetry,
}) {
  if (connectionStatus !== 'error' && !apiMessage) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      {connectionStatus === 'error' && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-rose-500/35 bg-rose-950/35 px-4 py-3 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-medium text-rose-200">
                Unable to reach Sentinel API at{' '}
                <code className="rounded bg-rose-950/80 px-1.5 py-0.5 font-mono text-xs text-rose-200">
                  http://127.0.0.1:8000/api/alerts
                </code>
              </p>
              <p className="text-xs text-rose-200/80">
                {error ? `Error: ${error}. ` : ''}
                {isPaused
                  ? 'Live polling is paused.'
                  : `Automatic retry active every 2s (failed attempts: ${consecutiveFailures}).`}
                {preservedCount > 0
                  ? ` Preserving ${preservedCount} previously fetched alert ${preservedCount === 1 ? 'record' : 'records'}.`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-md border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-500/25 focus:outline-none focus:ring-2 focus:ring-rose-400/50 sm:self-center"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry Now</span>
          </button>
        </div>
      )}

      {connectionStatus === 'connected' && apiMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200"
        >
          <Info className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-amber-100">API Notice:</strong>{' '}
            {apiMessage}
          </span>
        </div>
      )}
    </div>
  );
}
