import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAlerts } from '../services/alertsApi';

export const POLL_INTERVAL_MS = 2000;

/**
 * Reliable 2000ms polling hook for /api/alerts:
 * - Prevents overlapping requests using chained timeouts + in-flight tracking.
 * - Cleans up active requests via AbortController on unmount or pause.
 * - Guards against out-of-order delayed responses with a monotonic sequence number.
 * - Preserves the last successfully fetched alerts if subsequent requests fail.
 */
export function useAlertsPolling() {
  const [alerts, setAlerts] = useState([]);
  const [apiMessage, setApiMessage] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connecting' | 'connected' | 'error'
  const [error, setError] = useState(null);
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);
  const [lastSuccessfulRefresh, setLastSuccessfulRefresh] = useState(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const isMountedRef = useRef(true);
  const isPausedRef = useRef(false);
  const inFlightRef = useRef(false);
  const abortControllerRef = useRef(null);
  const timerRef = useRef(null);
  const requestSeqRef = useRef(0);
  const lastAppliedSeqRef = useRef(0);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const executePollRef = useRef(null);

  const scheduleNextPoll = useCallback(() => {
    clearScheduledTimer();
    if (!isMountedRef.current || isPausedRef.current) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (isMountedRef.current && !isPausedRef.current && executePollRef.current) {
        executePollRef.current();
      }
    }, POLL_INTERVAL_MS);
  }, [clearScheduledTimer]);

  const executePoll = useCallback(async () => {
    if (!isMountedRef.current || inFlightRef.current) {
      return;
    }

    clearScheduledTimer();
    inFlightRef.current = true;
    setIsRefreshing(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const seq = ++requestSeqRef.current;

    try {
      const result = await fetchAlerts({ signal: controller.signal });

      // Ignore if unmounted, aborted, or superseded by a newer completed response
      if (!isMountedRef.current || controller.signal.aborted) return;
      if (seq < lastAppliedSeqRef.current) return;

      lastAppliedSeqRef.current = seq;
      setAlerts(result.alerts);
      setApiMessage(result.apiMessage);
      setConnectionStatus('connected');
      setError(null);
      setConsecutiveFailures(0);
      setLastSuccessfulRefresh(result.fetchedAt);
      setIsInitialLoading(false);
    } catch (err) {
      if (err?.name === 'AbortError' || !isMountedRef.current) {
        return;
      }
      if (seq < lastAppliedSeqRef.current) {
        return;
      }

      // Preserve last successfully fetched alerts; only update error/connection status
      lastAppliedSeqRef.current = seq;
      setConnectionStatus('error');
      setError(err instanceof Error ? err.message : 'Unable to reach /api/alerts');
      setConsecutiveFailures((prev) => prev + 1);
      setIsInitialLoading(false);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsRefreshing(false);
        if (!isPausedRef.current) {
          scheduleNextPoll();
        }
      }
    }
  }, [clearScheduledTimer, scheduleNextPoll]);

  executePollRef.current = executePoll;

  useEffect(() => {
    isMountedRef.current = true;
    executePoll();

    return () => {
      isMountedRef.current = false;
      clearScheduledTimer();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [clearScheduledTimer, executePoll]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      const nextPaused = !prev;
      isPausedRef.current = nextPaused;

      if (nextPaused) {
        clearScheduledTimer();
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
          abortControllerRef.current = null;
        }
        inFlightRef.current = false;
        setIsRefreshing(false);
      } else {
        executePoll();
      }
      return nextPaused;
    });
  }, [clearScheduledTimer, executePoll]);

  const refreshNow = useCallback(() => {
    if (inFlightRef.current) return;
    executePoll();
  }, [executePoll]);

  return {
    alerts,
    apiMessage,
    connectionStatus,
    error,
    consecutiveFailures,
    lastSuccessfulRefresh,
    isInitialLoading,
    isRefreshing,
    isPaused,
    pollIntervalMs: POLL_INTERVAL_MS,
    togglePause,
    refreshNow,
  };
}
