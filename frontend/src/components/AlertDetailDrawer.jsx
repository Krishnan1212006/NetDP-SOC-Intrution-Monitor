import { useEffect, useState } from 'react';
import { Check, Clock, Code2, Copy, FileJson, X } from 'lucide-react';
import { formatEndpoint } from '../utils/alertsTransform';

export default function AlertDetailDrawer({ alert, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [alert]);

  useEffect(() => {
    if (!alert) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alert, onClose]);

  if (!alert) return null;

  const formattedJson = JSON.stringify(alert.raw, null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const tsNote = (() => {
    if (!alert.timestamp) return 'No timestamp present in record.';
    if (!alert.parsedTimestamp.valid) {
      return `Unparseable timestamp (${alert.parsedTimestamp.reason}) — excluded from time-series chart.`;
    }
    if (!alert.parsedTimestamp.hasYear || !alert.parsedTimestamp.hasTimezone) {
      return 'Snort timestamp omits year and/or timezone — preserved verbatim without assuming current year or local timezone.';
    }
    return 'Full timestamp with explicit year and timezone.';
  })();

  const summaryFields = [
    { label: 'Timestamp (Raw)', value: alert.timestamp ?? '—', mono: true },
    { label: 'Protocol', value: alert.rawProtocol ?? '—', mono: true },
    { label: 'Rule ID', value: alert.ruleId ?? '—', mono: true },
    { label: 'Snort Action', value: alert.action ?? '—', mono: true },
    {
      label: 'Source Endpoint',
      value: formatEndpoint(alert.srcAddr, alert.srcPort),
      mono: true,
    },
    {
      label: 'Destination Endpoint',
      value: formatEndpoint(alert.dstAddr, alert.dstPort),
      mono: true,
    },
    { label: 'Packet #', value: alert.pktNum ?? '—', mono: true },
    { label: 'Classification', value: alert.classification ?? '—', mono: true },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-[#0B1120] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <FileJson className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="alert-drawer-title"
                className="text-sm font-semibold text-slate-100"
              >
                Alert Record Inspector
              </h2>
              <p className="mt-0.5 font-mono text-xs text-slate-400">
                {alert.ruleId ? `Rule ${alert.ruleId}` : 'Read-only raw telemetry'}
                {alert.pktNum ? ` • Packet #${alert.pktNum}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close alert inspector"
            className="cursor-pointer rounded-md border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Alert Message */}
          <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Alert Message
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-100">
              {alert.message ?? '—'}
            </p>
          </div>

          {/* Structured Fields */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {summaryFields.map((field) => (
              <div
                key={field.label}
                className="rounded-lg border border-slate-800/90 bg-[#0F172A]/80 px-3.5 py-2.5"
              >
                <p className="text-[11px] text-slate-400">{field.label}</p>
                <p
                  className={`mt-1 truncate text-xs text-slate-100 ${
                    field.mono ? 'font-mono' : ''
                  }`}
                  title={String(field.value)}
                >
                  {field.value}
                </p>
              </div>
            ))}
          </div>

          {/* Timestamp Integrity Note */}
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-300">
            <Clock
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span>{tsNote}</span>
          </div>

          {/* Raw JSON Payload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Code2 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>Raw JSON Payload</span>
              </div>
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#070B14] p-4 font-mono text-xs leading-relaxed text-cyan-200/95">
              <code>{formattedJson}</code>
            </pre>
          </div>
        </div>
      </aside>
    </div>
  );
}
