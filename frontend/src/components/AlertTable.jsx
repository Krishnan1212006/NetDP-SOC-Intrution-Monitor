import { AlertCircle, ChevronRight, Code2, Inbox, SearchX } from 'lucide-react';
import { formatEndpoint } from '../utils/alertsTransform';

function getProtocolBadgeClasses(protocol) {
  switch ((protocol || '').toUpperCase()) {
    case 'TCP':
      return 'border-sky-500/35 bg-sky-500/10 text-sky-300';
    case 'UDP':
      return 'border-violet-500/35 bg-violet-500/10 text-violet-300';
    case 'ICMP':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-300';
    default:
      return 'border-slate-700 bg-slate-800/80 text-slate-300';
  }
}

function getActionBadgeClasses(action) {
  switch ((action || '').toLowerCase()) {
    case 'allow':
    case 'pass':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    case 'alert':
    case 'log':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
    case 'drop':
    case 'block':
    case 'reject':
      return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
    default:
      return 'border-slate-700 bg-slate-800/80 text-slate-400';
  }
}

export default function AlertTable({
  alerts,
  totalCount,
  isInitialLoading,
  selectedAlertId,
  onSelectAlert,
  onClearFilters,
}) {
  if (isInitialLoading) {
    return (
      <div className="space-y-2 p-5" aria-busy="true" aria-label="Loading alerts">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="h-11 w-full animate-pulse rounded-lg border border-slate-800/60 bg-slate-900/60"
          />
        ))}
      </div>
    );
  }

  if (totalCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-[#0B1120] text-slate-500">
          <Inbox className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-sm font-medium text-slate-200">
          No alerts returned by Sentinel API
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          <code className="font-mono text-slate-300">GET /api/alerts</code>{' '}
          returned an empty list. New Snort alerts written to{' '}
          <code className="font-mono text-slate-300">logs/alert_json.txt</code>{' '}
          will appear here automatically.
        </p>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-[#0B1120] text-slate-500">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-sm font-medium text-slate-200">
          No alerts match the active filters
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          {totalCount.toLocaleString()} alert{' '}
          {totalCount === 1 ? 'record is' : 'records are'} currently available
          from the API.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 cursor-pointer rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25"
        >
          Clear All Filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[#1E293B] bg-[#0B1120]/70 font-mono text-[11px] uppercase tracking-wider text-slate-400">
            <th scope="col" className="px-4 py-3 font-medium">
              Timestamp
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Source IP
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Destination IP
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Protocol
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Rule ID
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Alert Message
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Action
            </th>
            <th scope="col" className="w-10 px-3 py-3 text-right font-medium">
              <span className="sr-only">Inspect JSON</span>
              <Code2 className="ml-auto h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {alerts.map((alert) => {
            const isSelected = selectedAlertId === alert.id;
            const invalidTs = alert.timestamp && !alert.parsedTimestamp.valid;

            return (
              <tr
                key={alert.id}
                tabIndex={0}
                role="button"
                aria-label={`Inspect raw JSON for alert ${alert.ruleId || alert.index}`}
                onClick={() => onSelectAlert(alert)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAlert(alert);
                  }
                }}
                className={`group cursor-pointer transition-colors focus:bg-cyan-500/10 focus:outline-none ${
                  isSelected
                    ? 'bg-cyan-500/10'
                    : 'hover:bg-slate-800/45'
                }`}
              >
                {/* Timestamp */}
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-200">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{alert.timestamp ?? '—'}</span>
                    {invalidTs && (
                      <AlertCircle
                        className="h-3.5 w-3.5 text-amber-400"
                        title="Unparseable timestamp (excluded from time-series chart)"
                      />
                    )}
                  </div>
                </td>

                {/* Source IP */}
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-200">
                  {formatEndpoint(alert.srcAddr, alert.srcPort)}
                </td>

                {/* Destination IP */}
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-300">
                  {formatEndpoint(alert.dstAddr, alert.dstPort)}
                </td>

                {/* Protocol */}
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${getProtocolBadgeClasses(
                      alert.protocol
                    )}`}
                  >
                    {alert.rawProtocol ? alert.protocol : '—'}
                  </span>
                </td>

                {/* Rule ID */}
                <td className="whitespace-nowrap px-4 py-3">
                  {alert.ruleId ? (
                    <span className="inline-flex rounded border border-slate-700/80 bg-[#0B1120] px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                      {alert.ruleId}
                    </span>
                  ) : (
                    <span className="font-mono text-slate-500">—</span>
                  )}
                </td>

                {/* Alert Message */}
                <td className="max-w-md px-4 py-3 text-slate-200">
                  <span className="line-clamp-2">
                    {alert.message ?? (
                      <span className="font-mono text-slate-500">—</span>
                    )}
                  </span>
                </td>

                {/* Action (Read-Only Snort Action Field) */}
                <td className="whitespace-nowrap px-4 py-3">
                  {alert.action ? (
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium lowercase ${getActionBadgeClasses(
                        alert.action
                      )}`}
                    >
                      {alert.action}
                    </span>
                  ) : (
                    <span className="font-mono text-slate-500">—</span>
                  )}
                </td>

                {/* Inspect Chevron */}
                <td className="px-3 py-3 text-right">
                  <ChevronRight
                    className="ml-auto h-4 w-4 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-400"
                    aria-hidden="true"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
