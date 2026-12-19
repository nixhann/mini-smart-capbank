"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { limitToLast, onValue, query, ref, set } from "firebase/database";
import {
  RTDB_PATHS,
  getRealtimeDb,
  isFirebaseConfigured,
  missingFirebaseEnvVars,
} from "@/lib/firebase";
import {
  getOnlineStatus,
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

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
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

    let realtimeLoaded = false;
    let historyLoaded = false;

    const markLoaded = () => {
      if (realtimeLoaded && historyLoaded) {
        setLoading(false);
      }
    };

    const realtimeRef = ref(db, RTDB_PATHS.realtime);
    const unsubscribeRealtime = onValue(
      realtimeRef,
      (snapshot) => {
        realtimeLoaded = true;
        setError(null);
        setRealtime(normalizeRealtime(snapshot.val()));
        setNowMs(Date.now());
        markLoaded();
      },
      (err) => {
        realtimeLoaded = true;
        console.error("Error reading realtime node:", err);
        setError(`Gagal membaca data realtime: ${err.message}`);
        markLoaded();
      },
    );

    const historyQuery = query(ref(db, RTDB_PATHS.history), limitToLast(30));
    const unsubscribeHistory = onValue(
      historyQuery,
      (snapshot) => {
        historyLoaded = true;
        setHistory(normalizeHistory(snapshot.val()));
        markLoaded();
      },
      (err) => {
        historyLoaded = true;
        console.error("Error reading history node:", err);
        markLoaded();
      },
    );

    return () => {
      unsubscribeRealtime();
      unsubscribeHistory();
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
