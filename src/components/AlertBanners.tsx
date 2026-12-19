"use client";

import { AlertTriangle, PlugZap, ShieldAlert, Wrench } from "lucide-react";
import type { CapBankRealtime } from "@/lib/types";

interface AlertBannersProps {
  realtime: CapBankRealtime | null;
  firebaseReady: boolean;
  missingEnvVars: string[];
  error: string | null;
}

export function AlertBanners({
  realtime,
  firebaseReady,
  missingEnvVars,
  error,
}: AlertBannersProps) {
  const showPzemError = realtime !== null && realtime.pzem_valid === false;
  const showLowPfWarning =
    realtime !== null &&
    realtime.pzem_valid === true &&
    realtime.daya >= 10 &&
    realtime.pf > 0 &&
    realtime.pf < 0.85;

  if (firebaseReady && !error && !showPzemError && !showLowPfWarning) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2.5">
      {!firebaseReady && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-amber-100"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <Wrench className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-amber-200">
              Konfigurasi Firebase belum lengkap
            </p>
            <p className="mt-0.5 text-amber-100/80">
              Salin file <code className="rounded bg-amber-950/60 px-1 py-0.5 font-mono text-[11px]">.env.example</code> menjadi{" "}
              <code className="rounded bg-amber-950/60 px-1 py-0.5 font-mono text-[11px]">.env.local</code> dan isi kredensial Firebase Realtime Database.
            </p>
            {missingEnvVars.length > 0 && (
              <p className="mt-1.5 break-all font-mono text-[11px] text-amber-300/90">
                Belum diisi: {missingEnvVars.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-500/45 bg-rose-500/12 p-3.5 text-rose-100"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-rose-200">Koneksi Data Bermasalah</p>
            <p className="mt-0.5 text-rose-100/85">{error}</p>
          </div>
        </div>
      )}

      {showPzemError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-rose-500/60 bg-rose-500/15 p-3.5 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.16)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/25 text-rose-300">
            <PlugZap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-rose-200">
              PZEM ERROR! Periksa kabel/sensor
            </p>
            <p className="text-xs text-rose-200/80">
              Sensor PZEM-004T tidak mengirim pembacaan valid ke ESP32.
            </p>
          </div>
        </div>
      )}

      {showLowPfWarning && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-amber-500/55 bg-amber-500/14 p-3.5 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.12)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-amber-200">
              Faktor Daya Rendah (PF &lt; 0.85)
            </p>
            <p className="text-xs text-amber-100/80">
              Nilai PF saat ini{" "}
              <span className="font-mono font-semibold text-amber-200">
                {realtime.pf.toFixed(2)}
              </span>{" "}
              pada beban{" "}
              <span className="font-mono font-semibold text-amber-200">
                {realtime.daya.toFixed(1)} W
              </span>
              . Perlu kompensasi kapasitor bank.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
