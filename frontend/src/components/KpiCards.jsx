import { Database, Network, Radio, Workflow } from 'lucide-react';

export default function KpiCards({ metrics, isInitialLoading }) {
  const cards = [
    {
      id: 'total',
      label: 'Total Alerts',
      value: metrics.total,
      detail: 'Returned alert records',
      badge: 'LIVE COUNT',
      ratio: metrics.total > 0 ? 1 : 0,
      icon: Database,
      accentBorder: 'hover:border-cyan-500/40',
      iconStyle: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-400',
      barColor: 'bg-cyan-400',
      badgeStyle: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300',
    },
    {
      id: 'tcp',
      label: 'TCP Alerts',
      value: metrics.tcp.count,
      detail: `${metrics.tcp.percentage} of returned records`,
      badge: metrics.tcp.percentage,
      ratio: metrics.tcp.ratio,
      icon: Network,
      accentBorder: 'hover:border-sky-500/40',
      iconStyle: 'border-sky-500/25 bg-sky-500/10 text-sky-400',
      barColor: 'bg-sky-400',
      badgeStyle: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
    },
    {
      id: 'udp',
      label: 'UDP Alerts',
      value: metrics.udp.count,
      detail: `${metrics.udp.percentage} of returned records`,
      badge: metrics.udp.percentage,
      ratio: metrics.udp.ratio,
      icon: Workflow,
      accentBorder: 'hover:border-violet-500/40',
      iconStyle: 'border-violet-500/25 bg-violet-500/10 text-violet-400',
      barColor: 'bg-violet-400',
      badgeStyle: 'border-violet-500/25 bg-violet-500/10 text-violet-300',
    },
    {
      id: 'icmp',
      label: 'ICMP Alerts',
      value: metrics.icmp.count,
      detail: `${metrics.icmp.percentage} of returned records`,
      badge: metrics.icmp.percentage,
      ratio: metrics.icmp.ratio,
      icon: Radio,
      accentBorder: 'hover:border-amber-500/40',
      iconStyle: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
      barColor: 'bg-amber-400',
      badgeStyle: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    },
  ];

  return (
    <section aria-label="Alert overview metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const barWidth = `${Math.max(0, Math.min(100, card.ratio * 100))}%`;

          return (
            <div
              key={card.id}
              className={`rounded-xl border border-[#1E293B] bg-[#0F172A]/90 p-5 transition-colors ${card.accentBorder}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {card.label}
                  </p>
                  {isInitialLoading ? (
                    <div className="h-9 w-20 animate-pulse rounded bg-slate-800" />
                  ) : (
                    <p className="font-mono text-3xl font-semibold tracking-tight text-slate-50">
                      {card.value.toLocaleString()}
                    </p>
                  )}
                </div>

                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${card.iconStyle}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">{card.detail}</span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium ${card.badgeStyle}`}
                >
                  {isInitialLoading ? '—' : card.badge}
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${card.barColor}`}
                  style={{ width: isInitialLoading ? '0%' : barWidth }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
