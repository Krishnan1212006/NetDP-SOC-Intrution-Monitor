import {
  Activity,
  Clock,
  HelpCircle,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { formatClientTimestamp } from '../utils/timestamps';

export default function HeaderBar({
  connectionStatus,
  lastSuccessfulRefresh,
  isPaused,
  isRefreshing,
  pollIntervalMs,
  onTogglePause,
  onRefreshNow,
}) {
  const intervalSeconds = Math.round(pollIntervalMs / 1000);

  const apiBadge = (() => {
    if (connectionStatus === 'connected') {
      return {
        label: 'Connected',
        icon: Wifi,
        classes:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
        dotClass: 'bg-emerald-400',
      };
    }
    if (connectionStatus === 'error') {
      return {
        label: 'Disconnected / Error',
        icon: WifiOff,
        classes: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
        dotClass: 'bg-rose-400',
      };
    }
    return {
      label: 'Connecting...',
      icon: Activity,
      classes: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
      dotClass: 'bg-cyan-400 animate-pulse',
    };
  })();

  const ApiIcon = apiBadge.icon;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B1120]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Branding */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_-6px_rgba(34,211,238,0.45)]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-mono text-base font-semibold tracking-wider text-slate-100 sm:text-lg">
                  NetDP{' '}
                  <span className="font-normal text-cyan-400/80">//</span>{' '}
                  <span className="text-slate-300">SOC MONITOR</span>
                </h1>
                <span className="hidden rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:inline-block">
                  Read-Only
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Intrusion Detection Telemetry &amp; Snort Alert Feed
              </p>
            </div>
          </div>

          {/* System Status Strip & Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* API Connection Status */}
            <div
              className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium ${apiBadge.classes}`}
              role="status"
              aria-live="polite"
            >
              <span
                className={`h-2 w-2 rounded-full ${apiBadge.dotClass} ${
                  connectionStatus === 'connected' && !isPaused ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              />
              <ApiIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-slate-400">API:</span>
              <span>{apiBadge.label}</span>
            </div>

            {/* Snort Engine Status - Explicitly Unknown */}
            <div
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/25 bg-slate-900/90 px-2.5 py-1.5 text-xs text-amber-200/90"
              title="The Sentinel FastAPI service does not expose a Snort process health endpoint."
            >
              <HelpCircle
                className="h-3.5 w-3.5 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <span className="text-slate-400">Snort Engine:</span>
              <span className="font-medium text-amber-300">
                Unknown (No Health Endpoint)
              </span>
            </div>

            {/* Last Successful Refresh & Poll Interval */}
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300">
              <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-slate-400">Last sync:</span>
              <span className="font-mono font-medium text-slate-100">
                {formatClientTimestamp(lastSuccessfulRefresh)}
              </span>
              <span className="text-slate-700" aria-hidden="true">
                |
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                  isPaused ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPaused
                      ? 'bg-amber-400'
                      : isRefreshing
                        ? 'bg-cyan-300'
                        : 'bg-cyan-500/70'
                  }`}
                  aria-hidden="true"
                />
                {isPaused ? 'Paused' : `${intervalSeconds}s interval`}
              </span>
            </div>

            {/* Live Feed Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePause}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/50 ${
                  isPaused
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                    : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
                }`}
                aria-pressed={isPaused}
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume Live Feed</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause Live Feed</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onRefreshNow}
                disabled={isRefreshing}
                title="Poll /api/alerts immediately"
                aria-label="Poll /api/alerts immediately"
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
