"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  Lock,
  LockOpen,
  Power,
  PowerOff,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { normalizeSsr } from "@/lib/format";
import type { CapBankMode, CapBankRealtime, SsrArray } from "@/lib/types";

const SESSION_UNLOCK_KEY = "capbank_control_unlocked";
const CONFIGURED_PIN = (process.env.NEXT_PUBLIC_CONTROL_PIN ?? "").trim();

interface ControlPanelProps {
  realtime: CapBankRealtime | null;
  firebaseReady: boolean;
  isWaitingResponse: boolean;
  isSending: boolean;
  controlError: string | null;
  onSendCommand: (mode: CapBankMode, ssr: SsrArray) => Promise<boolean>;
  onClearError: () => void;
}

export function ControlPanel({
  realtime,
  firebaseReady,
  isWaitingResponse,
  isSending,
  controlError,
  onSendCommand,
  onClearError,
}: ControlPanelProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SESSION_UNLOCK_KEY);
      if (saved === "true") {
        setIsUnlocked(true);
      }
    } catch {
      // sessionStorage might be restricted in private browsing
    }
  }, []);

  const currentMode: CapBankMode = realtime?.mode ?? "AUTO";
  const currentSsr: SsrArray = normalizeSsr(realtime?.ssr);
  const canSend = isUnlocked && firebaseReady && !isSending;
  const canToggleIndividualSsr = canSend && currentMode === "MANUAL";

  const handleOpenPinModal = () => {
    setPinInput("");
    setPinError(null);
    setPinModalOpen(true);
  };

  const handleClosePinModal = () => {
    setPinModalOpen(false);
    setPinInput("");
    setPinError(null);
  };

  const handlePinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!CONFIGURED_PIN) {
      setPinError(
        "NEXT_PUBLIC_CONTROL_PIN belum diatur di file .env.local.",
      );
      return;
    }

    if (pinInput.trim() === CONFIGURED_PIN) {
      setIsUnlocked(true);
      setPinModalOpen(false);
      setPinInput("");
      setPinError(null);
      try {
        window.sessionStorage.setItem(SESSION_UNLOCK_KEY, "true");
      } catch {
        // Ignore storage write errors
      }
      return;
    }

    setPinError("PIN salah. Silakan coba lagi.");
    setPinInput("");
  };

  const handleLock = () => {
    setIsUnlocked(false);
    try {
      window.sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore storage write errors
    }
  };

  const handleModeChange = async (targetMode: CapBankMode) => {
    if (!canSend || targetMode === currentMode) {
      return;
    }
    // Saat pindah AUTO -> MANUAL, pertahankan status array ssr terakhir dari /realtime
    // agar relay yang sedang aktif tidak tiba-tiba mati.
    const preservedSsr: SsrArray = normalizeSsr(realtime?.ssr);
    await onSendCommand(targetMode, preservedSsr);
  };

  const handleToggleSsr = async (index: number) => {
    if (!canToggleIndividualSsr) {
      return;
    }
    const nextSsr: SsrArray = [...currentSsr] as SsrArray;
    nextSsr[index] = nextSsr[index] === 1 ? 0 : 1;
    await onSendCommand("MANUAL", nextSsr);
  };

  const handleAllOff = async () => {
    if (!canSend) {
      return;
    }
    await onSendCommand("MANUAL", [0, 0, 0, 0, 0]);
  };

  return (
    <section className="industrial-card rounded-3xl p-4 sm:p-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-cyan-400">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-50 sm:text-base">
              Panel Kontrol SSR
            </h2>
            <p className="text-[11px] text-slate-400">
              Status selalu sinkron dari <code className="font-mono text-slate-300">/realtime</code>
            </p>
          </div>
        </div>

        {isUnlocked ? (
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 active:scale-[0.98]"
          >
            <LockOpen className="h-3.5 w-3.5" />
            <span>Kunci</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleOpenPinModal}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 active:scale-[0.98]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Buka Kontrol</span>
          </button>
        )}
      </div>

      {/* Waiting indicator after sending command */}
      {isWaitingResponse && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-2.5 text-xs font-medium text-cyan-200"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
          <span>Menunggu respons alat...</span>
        </div>
      )}

      {/* Control Error */}
      {controlError && (
        <div className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{controlError}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="rounded p-0.5 text-rose-300 hover:bg-rose-500/20"
            aria-label="Tutup pesan error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          <span>Mode Operasi</span>
          <span className="font-mono text-slate-300">
            Saat ini:{" "}
            <span
              className={
                currentMode === "AUTO" ? "text-emerald-300" : "text-cyan-300"
              }
            >
              {currentMode}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-950/75 p-1.5">
          <button
            type="button"
            onClick={() => handleModeChange("AUTO")}
            disabled={!canSend || currentMode === "AUTO"}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-bold tracking-wider transition sm:text-sm ${
              currentMode === "AUTO"
                ? "border border-emerald-500/45 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.2)]"
                : "border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
            } disabled:cursor-not-allowed ${!isUnlocked && currentMode !== "AUTO" ? "opacity-50" : ""}`}
          >
            <Sparkles className="h-4 w-4" />
            <span>AUTO</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("MANUAL")}
            disabled={!canSend || currentMode === "MANUAL"}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-bold tracking-wider transition sm:text-sm ${
              currentMode === "MANUAL"
                ? "border border-cyan-500/45 bg-cyan-500/20 text-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.2)]"
                : "border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
            } disabled:cursor-not-allowed ${!isUnlocked && currentMode !== "MANUAL" ? "opacity-50" : ""}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>MANUAL</span>
          </button>
        </div>

        {isUnlocked && currentMode === "AUTO" && (
          <p className="mt-2 text-[11px] text-slate-400">
            Pindah ke <span className="font-semibold text-cyan-300">MANUAL</span> untuk mengaktifkan toggle SSR 1–5 (relay aktif tetap dipertahankan).
          </p>
        )}
        {!isUnlocked && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-300/85">
            <Lock className="h-3 w-3 shrink-0" />
            Kontrol terkunci. Tekan &ldquo;Buka Kontrol&rdquo; dan masukkan PIN untuk mengubah mode atau relay.
          </p>
        )}
      </div>

      {/* 5 SSR Toggle Buttons */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Step Kapasitor (SSR 1 – 5)
          </span>
          <span className="font-mono text-[11px] text-slate-300">
            Aktif:{" "}
            <span className="font-bold text-emerald-300">
              {realtime ? realtime.jumlah_ssr : 0}
            </span>
            /5
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {currentSsr.map((bit, index) => {
            const isOn = bit === 1;
            const ssrNumber = index + 1;
            return (
              <button
                key={ssrNumber}
                type="button"
                onClick={() => handleToggleSsr(index)}
                disabled={!canToggleIndividualSsr}
                aria-pressed={isOn}
                className={`group flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-3 transition active:scale-[0.97] ${
                  isOn
                    ? "border-emerald-500/55 bg-emerald-500/18 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                    : "border-slate-800 bg-slate-900/75 text-slate-400"
                } ${
                  canToggleIndividualSsr
                    ? isOn
                      ? "cursor-pointer hover:bg-emerald-500/25"
                      : "cursor-pointer hover:border-slate-600 hover:bg-slate-800/80 hover:text-slate-200"
                    : "cursor-not-allowed opacity-85"
                } ${index === 4 ? "col-span-2 sm:col-span-1" : ""}`}
              >
                <div className="flex items-center gap-1.5">
                  <Power
                    className={`h-4 w-4 transition ${
                      isOn ? "text-emerald-300" : "text-slate-500"
                    }`}
                  />
                  <span className="text-xs font-bold tracking-wide text-slate-100">
                    SSR {ssrNumber}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${
                    isOn
                      ? "bg-emerald-400/20 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOn ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                  />
                  {isOn ? "ON" : "OFF"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* All Off Button */}
      <div className="mt-4 border-t border-slate-800/80 pt-4">
        <button
          type="button"
          onClick={handleAllOff}
          disabled={!canSend}
          className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition active:scale-[0.99] ${
            canSend
              ? "cursor-pointer border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
              : "cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500"
          }`}
        >
          <PowerOff className="h-4 w-4" />
          <span>Matikan Semua SSR</span>
        </button>
      </div>

      {/* PIN Modal */}
      {pinModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-modal-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-700/80 bg-[#0d1526] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-300">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3
                    id="pin-modal-title"
                    className="text-base font-bold text-slate-50"
                  >
                    Masukkan PIN Kontrol
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sesi terbuka disimpan di tab ini.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClosePinModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                aria-label="Tutup dialog PIN"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePinSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="control-pin-input"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  PIN Angka
                </label>
                <input
                  id="control-pin-input"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError(null);
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-slate-50 placeholder:tracking-normal placeholder:text-slate-600 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                />
              </div>

              {pinError && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {pinError}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleClosePinModal}
                  className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl border border-amber-500/50 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/30"
                >
                  Buka Kunci
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
