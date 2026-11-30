import { useMemo, useState } from 'react';
import HeaderBar from './components/HeaderBar';
import ErrorBanner from './components/ErrorBanner';
import KpiCards from './components/KpiCards';
import ActivityChart from './components/ActivityChart';
import ProtocolChart from './components/ProtocolChart';
import AlertFilters from './components/AlertFilters';
import AlertTable from './components/AlertTable';
import AlertDetailDrawer from './components/AlertDetailDrawer';
import { useAlertsPolling } from './hooks/useAlertsPolling';
import {
  computeKpiMetrics,
  computeProtocolBreakdown,
  filterAlerts,
  getAvailableProtocols,
} from './utils/alertsTransform';

export default function App() {
  const {
    alerts,
    apiMessage,
    connectionStatus,
    error,
    consecutiveFailures,
    lastSuccessfulRefresh,
    isInitialLoading,
    isRefreshing,
    isPaused,
    pollIntervalMs,
    togglePause,
    refreshNow,
  } = useAlertsPolling();

  const [selectedProtocol, setSelectedProtocol] = useState('All');
  const [srcIpQuery, setSrcIpQuery] = useState('');
  const [messageQuery, setMessageQuery] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);

  const metrics = useMemo(() => computeKpiMetrics(alerts), [alerts]);
  const protocolBreakdown = useMemo(
    () => computeProtocolBreakdown(alerts),
    [alerts]
  );
  const availableProtocols = useMemo(
    () => getAvailableProtocols(alerts),
    [alerts]
  );

  const filteredAlerts = useMemo(
    () =>
      filterAlerts(alerts, {
        protocol: selectedProtocol,
        srcIpQuery,
        messageQuery,
      }),
    [alerts, selectedProtocol, srcIpQuery, messageQuery]
  );

  const handleClearFilters = () => {
    setSelectedProtocol('All');
    setSrcIpQuery('');
    setMessageQuery('');
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      <HeaderBar
        connectionStatus={connectionStatus}
        lastSuccessfulRefresh={lastSuccessfulRefresh}
        isPaused={isPaused}
        isRefreshing={isRefreshing}
        pollIntervalMs={pollIntervalMs}
        onTogglePause={togglePause}
        onRefreshNow={refreshNow}
      />

      <main className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <ErrorBanner
          connectionStatus={connectionStatus}
          error={error}
          consecutiveFailures={consecutiveFailures}
          preservedCount={alerts.length}
          isPaused={isPaused}
          apiMessage={apiMessage}
          onRetry={refreshNow}
        />

        {/* Top Row: KPI Overview Cards */}
        <KpiCards metrics={metrics} isInitialLoading={isInitialLoading} />

        {/* Middle Row: Data Visualizations */}
        <section
          aria-label="Alert visualizations"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <div className="lg:col-span-7">
            <ActivityChart alerts={alerts} isInitialLoading={isInitialLoading} />
          </div>
          <div className="lg:col-span-5">
            <ProtocolChart
              breakdown={protocolBreakdown}
              totalAlerts={metrics.total}
              isInitialLoading={isInitialLoading}
              activeProtocol={selectedProtocol}
              onSelectProtocol={setSelectedProtocol}
            />
          </div>
        </section>

        {/* Bottom Section: Interactive Live Alert Feed */}
        <section
          aria-label="Live alert table and filters"
          className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A]/90"
        >
          <AlertFilters
            protocols={availableProtocols}
            selectedProtocol={selectedProtocol}
            onProtocolChange={setSelectedProtocol}
            srcIpQuery={srcIpQuery}
            onSrcIpChange={setSrcIpQuery}
            messageQuery={messageQuery}
            onMessageChange={setMessageQuery}
            onClearFilters={handleClearFilters}
            filteredCount={filteredAlerts.length}
            totalCount={alerts.length}
          />

          <AlertTable
            alerts={filteredAlerts}
            totalCount={alerts.length}
            isInitialLoading={isInitialLoading}
            selectedAlertId={selectedAlert?.id ?? null}
            onSelectAlert={setSelectedAlert}
            onClearFilters={handleClearFilters}
          />
        </section>

        <footer className="flex flex-col gap-1 border-t border-slate-800/80 pt-4 pb-6 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono">
            NetDP // SOC Monitor — Read-only telemetry interface
          </p>
          <p className="font-mono">
            Endpoint: <span className="text-slate-400">GET /api/alerts</span>{' '}
            (proxied to{' '}
            <span className="text-slate-400">http://127.0.0.1:8000</span>)
          </p>
        </footer>
      </main>

      <AlertDetailDrawer
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
      />
    </div>
  );
}
