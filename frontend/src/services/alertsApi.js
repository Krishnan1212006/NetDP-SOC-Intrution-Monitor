import { normalizeAlerts } from '../utils/alertsTransform.js';

const ALERTS_ENDPOINT = '/api/alerts';

/**
 * Fetch alert records from the FastAPI backend via Vite's /api proxy.
 * Accepts `{ count, alerts, message? }` (Sentinel API format) and defensively handles bare arrays.
 */
export async function fetchAlerts({ signal } = {}) {
  const response = await fetch(ALERTS_ENDPOINT, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText || 'Error'}`.trim());
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Invalid JSON response from /api/alerts');
  }

  let rawAlerts;
  let apiMessage = null;
  let reportedCount = null;

  if (Array.isArray(payload)) {
    rawAlerts = payload;
    reportedCount = payload.length;
  } else if (payload && typeof payload === 'object' && Array.isArray(payload.alerts)) {
    rawAlerts = payload.alerts;
    reportedCount = typeof payload.count === 'number' ? payload.count : payload.alerts.length;
    apiMessage = typeof payload.message === 'string' && payload.message.trim()
      ? payload.message.trim()
      : null;
  } else {
    throw new Error('Unexpected response structure from /api/alerts');
  }

  const alerts = normalizeAlerts(rawAlerts);

  return {
    alerts,
    reportedCount,
    apiMessage,
    fetchedAt: new Date(),
  };
}
