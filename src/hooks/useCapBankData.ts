"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { get, limitToLast, onValue, query, ref, set } from "firebase/database";
import {
  RTDB_PATHS,
  getRealtimeDb,
  isFirebaseConfigured,
  missingFirebaseEnvVars,
} from "@/lib/firebase";
import {
  appendRollingHistory,
  createLiveHistoryPoint,
  getOnlineStatus,
  mergeInitialHistory,
  normalizeHistory,
  normalizeRealtime,
  normalizeSsr,
} from "@/lib/format";
import type {
  CapBankControlCommand,
  CapBankHistoryPoint,
  CapBankMode,
  CapBankRealtime,
  SsrArray,
} from "@/lib/types";

export interface UseCapBankDataResult {
  realtime: CapBankRealtime | null;
  history: CapBankHistoryPoint[];
  loading: boolean;
  error: string | null;
  firebaseReady: boolean;
  missingEnvVars: string[];
  online: boolean;
  diffSeconds: number | null;
  isWaitingResponse: boolean;
  isSending: boolean;
  controlError: string | null;
  lastCommandAt: number | null;
  sendControlCommand: (mode: CapBankMode, ssr: SsrArray) => Promise<boolean>;
  clearControlError: () => void;
}

const WAIT_RESPONSE_DURATION_MS = 3000;
const LIVE_CHART_INTERVAL_MS = 3000;
const MAX_HISTORY_POINTS = 30;

export function useCapBankData(): UseCapBankDataResult {
  const [realtime, setRealtime] = useState<CapBankRealtime | null>(null);
  const [history, setHistory] = useState<CapBankHistoryPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isWaitingResponse, setIsWaitingResponse] = useState<boolean>(false);
  const [controlError, setControlError] = useState<string | null>(null);
  const [lastCommandAt, setLastCommandAt] = useState<number | null>(null);

  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRealtimeRef = useRef<CapBankRealtime | null>(null);

  // Timer evaluasi status ONLINE/OFFLINE setiap 1 detik
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Rolling buffer interval setiap 3 detik (membaca latestRealtimeRef tanpa reset interval)
  useEffect(() => {
    const chartInterval = setInterval(() => {
      const latest = latestRealtimeRef.current;
      if (!latest) {
        return;
      }

      const now = Date.now();
      const { online: isDeviceFresh } = getOnlineStatus(latest.waktu, now);
      if (!isDeviceFresh) {
        return;
      }

      const nextPoint = createLiveHistoryPoint(latest, now);
      setHistory((prev) =>
        appendRollingHistory(prev, nextPoint, MAX_HISTORY_POINTS),
      );
    }, LIVE_CHART_INTERVAL_MS);

    return () => clearInterval(chartInterval);
  }, []);

  useEffect(() => {
    return () => {
      if (waitTimerRef.current) {
        clearTimeout(waitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const db = getRealtimeDb();
    if (!db) {
      setLoading(false);
      setError("Tidak dapat terhubung ke Firebase Realtime Database.");
      return;
    }

    let isMounted = true;
    let realtimeLoaded = false;
    let historyLoaded = false;

    const markLoaded = () => {
      if (isMounted && realtimeLoaded && historyLoaded) {
        setLoading(false);
      }
    };

    // 1. Ambil maksimal 30 data awal dari /capacitor_bank/history sekali saat mount
    const historyQuery = query(
      ref(db, RTDB_PATHS.history),
      limitToLast(MAX_HISTORY_POINTS),
    );
    get(historyQuery)
      .then((snapshot) => {
        if (!isMounted) return;
        const initialPoints = normalizeHistory(snapshot.val());
        setHistory((prev) =>
          mergeInitialHistory(initialPoints, prev, MAX_HISTORY_POINTS),
        );
      })
      .catch((err: unknown) => {
        console.error("Error reading initial history node:", err);
      })
      .finally(() => {
        historyLoaded = true;
        markLoaded();
      });

    // 2. Listener real-time /capacitor_bank/realtime -> simpan ke ref & update rolling buffer
    const realtimeRef = ref(db, RTDB_PATHS.realtime);
    const unsubscribeRealtime = onValue(
      realtimeRef,
      (snapshot) => {
        realtimeLoaded = true;
        const now = Date.now();
        const normalized = normalizeRealtime(snapshot.val());

        latestRealtimeRef.current = normalized;
        setError(null);
        setRealtime(normalized);
        setNowMs(now);

        if (normalized && getOnlineStatus(normalized.waktu, now).online) {
          const livePoint = createLiveHistoryPoint(normalized, now);
          setHistory((prev) =>
            appendRollingHistory(prev, livePoint, MAX_HISTORY_POINTS),
          );
        }

        markLoaded();
      },
      (err) => {
        realtimeLoaded = true;
        console.error("Error reading realtime node:", err);
        setError(`Gagal membaca data realtime: ${err.message}`);
        markLoaded();
      },
    );

    return () => {
      isMounted = false;
      unsubscribeRealtime();
    };
  }, []);

  const { online, diffSeconds } = useMemo(
    () => getOnlineStatus(realtime?.waktu, nowMs),
    [realtime?.waktu, nowMs],
  );

  const sendControlCommand = useCallback(
    async (mode: CapBankMode, ssr: SsrArray): Promise<boolean> => {
      const db = getRealtimeDb();
      if (!db) {
        setControlError("Firebase belum dikonfigurasi.");
        return false;
      }

      const payload: CapBankControlCommand = {
        cmd_id: Date.now(),
        mode: mode === "MANUAL" ? "MANUAL" : "AUTO",
        ssr: normalizeSsr(ssr),
      };

      setControlError(null);
      setIsSending(true);
      setIsWaitingResponse(true);
      setLastCommandAt(payload.cmd_id);

      if (waitTimerRef.current) {
        clearTimeout(waitTimerRef.current);
      }
      waitTimerRef.current = setTimeout(() => {
        setIsWaitingResponse(false);
        waitTimerRef.current = null;
      }, WAIT_RESPONSE_DURATION_MS);

      try {
        await set(ref(db, RTDB_PATHS.control), payload);
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Gagal mengirim perintah kontrol.";
        console.error("Error writing control command:", err);
        setControlError(message);
        setIsWaitingResponse(false);
        if (waitTimerRef.current) {
          clearTimeout(waitTimerRef.current);
          waitTimerRef.current = null;
        }
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [],
  );

  const clearControlError = useCallback(() => {
    setControlError(null);
  }, []);

  return {
    realtime,
    history,
    loading,
    error,
    firebaseReady: isFirebaseConfigured,
    missingEnvVars: missingFirebaseEnvVars,
    online,
    diffSeconds,
    isWaitingResponse,
    isSending,
    controlError,
    lastCommandAt,
    sendControlCommand,
    clearControlError,
  };
}
