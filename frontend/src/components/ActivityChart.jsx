import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3, Clock } from 'lucide-react';
import { buildActivityBuckets } from '../utils/timestamps';

const GRANULARITY_OPTIONS = [
  { id: 'auto', label: 'Auto' },
  { id: 'second', label: '1s' },
  { id: 'minute', label: '1m' },
  { id: 'hour', label: '1h' },
];

const GRANULARITY_LABELS = {
  second: 'Per-second observed buckets',
  minute: 'Per-minute observed buckets',
  hour: 'Per-hour observed buckets',
};

function ActivityTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0]?.payload;
  if (!bucket) return null;

  const protoEntries = Object.entries(bucket.protocols || {}).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="rounded-lg border border-slate-700 bg-[#0B1120]/95 px-3 py-2.5 text-xs shadow-xl">
      <p className="font-mono font-medium text-cyan-300">{bucket.label}</p>
      <p className="mt-1 text-slate-200">
        Alert records:{' '}
        <span className="font-mono font-semibold text-white">
          {bucket.count}
        </span>
      </p>
      {protoEntries.length > 0 && (
        <div className="mt-1.5 space-y-0.5 border-t border-slate-800 pt-1.5">
          {protoEntries.map(([proto, count]) => (
            <div
              key={proto}
              className="flex items-center justify-between gap-4 font-mono text-[11px] text-slate-400"
            >
              <span>{proto}</span>
              <span className="text-slate-200">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ActivityChart({ alerts, isInitialLoading }) {
  const [requestedGranularity, setRequestedGranularity] = useState('auto');

  const { buckets, granularity, stats } = useMemo(
    () => buildActivityBuckets(alerts, requestedGranularity),
    [alerts, requestedGranularity]
  );

  const hasYearOrTzOmission =
    stats.missingYearCount > 0 || stats.missingTimezoneCount > 0;

  return (
    <div className="flex flex-col rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Alert Activity Over Time
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {GRANULARITY_LABELS[granularity]} •{' '}
            {buckets.length} observed {buckets.length === 1 ? 'bucket' : 'buckets'}
          </p>
        </div>

        {/* Bucket Granularity Switcher */}
        <div
          className="inline-flex self-start rounded-md border border-slate-800 bg-[#0B1120] p-0.5"
          role="group"
          aria-label="Time bucket granularity"
        >
          {GRANULARITY_OPTIONS.map((opt) => {
            const active = requestedGranularity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRequestedGranularity(opt.id)}
                className={`cursor-pointer rounded px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                aria-pressed={active}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Honest Timestamp Integrity Indicators */}
      {(hasYearOrTzOmission || stats.invalidCount > 0 || stats.hasMixedFormats) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          {hasYearOrTzOmission && (
            <span className="inline-flex items-center gap-1.5 rounded border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-slate-300">
              <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
              Source timestamps omit year/timezone — grouped by raw log clock without gap fabrication
            </span>
          )}
          {stats.invalidCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-amber-200">
              <AlertCircle className="h-3 w-3 text-amber-400" aria-hidden="true" />
              {stats.invalidCount} alert{' '}
              {stats.invalidCount === 1 ? 'record' : 'records'} excluded
              (unparseable timestamp)
            </span>
          )}
          {stats.hasMixedFormats && (
            <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-amber-200">
              Mixed timestamp formats detected
            </span>
          )}
        </div>
      )}

      {/* Chart Body */}
      <div className="mt-4 h-[260px] w-full">
        {isInitialLoading ? (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/50">
            <p className="font-mono text-xs text-slate-400">
              Loading alert telemetry...
            </p>
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/50 px-4 text-center">
            <BarChart3 className="h-7 w-7 text-slate-600" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-slate-300">
              No alert records to plot
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Observed time buckets will appear automatically as alerts arrive from /api/alerts.
            </p>
          </div>
        ) : buckets.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-amber-500/30 bg-amber-950/10 px-4 text-center">
            <AlertCircle className="h-7 w-7 text-amber-400" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-amber-200">
              Timestamps could not be parsed reliably
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              All {stats.invalidCount} returned alert records had missing or invalid timestamps and were excluded.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={buckets}
              margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="netdpBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity={0.45} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="#1E293B"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="axisLabel"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={{ stroke: '#1E293B' }}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<ActivityTooltip />}
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
              />
              <Bar
                dataKey="count"
                name="Alert Records"
                fill="url(#netdpBarGradient)"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
