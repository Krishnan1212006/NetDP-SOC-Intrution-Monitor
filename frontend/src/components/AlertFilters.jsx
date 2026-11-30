import { Filter, RotateCcw, Search, X } from 'lucide-react';

export default function AlertFilters({
  protocols,
  selectedProtocol,
  onProtocolChange,
  srcIpQuery,
  onSrcIpChange,
  messageQuery,
  onMessageChange,
  onClearFilters,
  filteredCount,
  totalCount,
}) {
  const hasActiveFilters =
    selectedProtocol !== 'All' ||
    srcIpQuery.trim().length > 0 ||
    messageQuery.trim().length > 0;

  return (
    <div className="space-y-3 border-b border-[#1E293B] px-5 py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-100">
            Live Alert Feed
          </h2>
          <span className="rounded-md border border-slate-800 bg-[#0B1120] px-2 py-0.5 font-mono text-xs text-slate-300">
            Showing{' '}
            <span className="font-semibold text-cyan-300">
              {filteredCount.toLocaleString()}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-100">
              {totalCount.toLocaleString()}
            </span>{' '}
            alerts
          </span>
        </div>

        {/* Protocol Filter Pills */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter alerts by protocol"
        >
          {protocols.map((proto) => {
            const active =
              selectedProtocol.toUpperCase() === proto.toUpperCase();
            return (
              <button
                key={proto}
                type="button"
                onClick={() => onProtocolChange(proto)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${
                  active
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#0B1120] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
                aria-pressed={active}
              >
                {proto}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Inputs & Clear Action */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        {/* Source IP Search */}
        <div className="relative md:col-span-4">
          <label htmlFor="filter-src-ip" className="sr-only">
            Filter by Source IP
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            id="filter-src-ip"
            type="text"
            value={srcIpQuery}
            onChange={(e) => onSrcIpChange(e.target.value)}
            placeholder="Filter Source IP (e.g. 127.0.0.1)"
            className="w-full rounded-lg border border-slate-800 bg-[#0B1120] py-2 pr-8 pl-9 font-mono text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
          />
          {srcIpQuery && (
            <button
              type="button"
              onClick={() => onSrcIpChange('')}
              aria-label="Clear Source IP filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Alert Message Search */}
        <div className="relative md:col-span-6">
          <label htmlFor="filter-alert-message" className="sr-only">
            Filter by Alert Message
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            id="filter-alert-message"
            type="text"
            value={messageQuery}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Search alert message (e.g. ICMP Echo Request)"
            className="w-full rounded-lg border border-slate-800 bg-[#0B1120] py-2 pr-8 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
          />
          {messageQuery && (
            <button
              type="button"
              onClick={() => onMessageChange('')}
              aria-label="Clear Alert Message filter"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Clear Filters Button */}
        <div className="flex items-stretch md:col-span-2">
          <button
            type="button"
            onClick={onClearFilters}
            disabled={!hasActiveFilters}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Filters</span>
          </button>
        </div>
      </div>
    </div>
  );
}
