import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';

function ProtocolTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-lg border border-slate-700 bg-[#0B1120]/95 px-3 py-2 text-xs shadow-xl">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="font-mono font-semibold text-slate-100">
          {item.protocol}
        </span>
      </div>
      <p className="mt-1 font-mono text-slate-300">
        {item.count.toLocaleString()}{' '}
        {item.count === 1 ? 'record' : 'records'} ({item.percentage})
      </p>
    </div>
  );
}

export default function ProtocolChart({
  breakdown,
  totalAlerts,
  isInitialLoading,
  activeProtocol,
  onSelectProtocol,
}) {
  return (
    <div className="flex flex-col rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <PieChartIcon className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Alerts by Protocol
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Observed protocol share across returned records
          </p>
        </div>
        {activeProtocol !== 'All' && (
          <button
            type="button"
            onClick={() => onSelectProtocol('All')}
            className="cursor-pointer rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300 hover:border-slate-600 hover:text-white"
          >
            Reset: {activeProtocol}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-center">
        {isInitialLoading ? (
          <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/50">
            <p className="font-mono text-xs text-slate-400">
              Loading protocol breakdown...
            </p>
          </div>
        ) : breakdown.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#0B1120]/50 px-4 text-center">
            <PieChartIcon className="h-7 w-7 text-slate-600" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-slate-300">
              No protocol data available
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Protocol distribution will populate when alerts are returned by /api/alerts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            {/* Donut Chart */}
            <div className="relative h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="count"
                    nameKey="protocol"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={breakdown.length > 1 ? 3 : 0}
                    stroke="#0F172A"
                    strokeWidth={2}
                    isAnimationActive={false}
                    onClick={(entry) => {
                      if (!entry?.protocol || !onSelectProtocol) return;
                      onSelectProtocol(
                        activeProtocol.toUpperCase() === entry.protocol
                          ? 'All'
                          : entry.protocol
                      );
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {breakdown.map((entry) => (
                      <Cell key={entry.protocol} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ProtocolTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Total Label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-semibold text-slate-50">
                  {totalAlerts.toLocaleString()}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                  Records
                </span>
              </div>
            </div>

            {/* Interactive Breakdown Legend */}
            <div className="space-y-2">
              {breakdown.map((item) => {
                const isSelected =
                  activeProtocol.toUpperCase() === item.protocol;
                return (
                  <button
                    key={item.protocol}
                    type="button"
                    onClick={() =>
                      onSelectProtocol(isSelected ? 'All' : item.protocol)
                    }
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-cyan-500/50 bg-cyan-500/10'
                        : 'border-slate-800/90 bg-[#0B1120]/70 hover:border-slate-700 hover:bg-slate-900/90'
                    }`}
                    aria-pressed={isSelected}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono text-xs font-semibold text-slate-200">
                        {item.protocol}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-xs">
                      <span className="font-semibold text-slate-100">
                        {item.count.toLocaleString()}
                      </span>
                      <span className="w-12 text-right text-[11px] text-slate-400">
                        {item.percentage}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
