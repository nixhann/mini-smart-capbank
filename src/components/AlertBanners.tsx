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
          className="flex items-start gap-3 rounded-2xl border border-[#C2A978] bg-[#DFD3B6] p-3.5 text-[#78350F] shadow-sm"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D2C19A] text-[#78350F]">
            <Wrench className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-[#78350F]">
              Konfigurasi Firebase belum lengkap
            </p>
            <p className="mt-0.5 text-[#78350F]">
              Salin file <code className="rounded bg-[#D2C19A] px-1 py-0.5 font-mono text-[11px] text-[#78350F]">.env.example</code> menjadi{" "}
              <code className="rounded bg-[#D2C19A] px-1 py-0.5 font-mono text-[11px] text-[#78350F]">.env.local</code> dan isi kredensial Firebase Realtime Database.
            </p>
            {missingEnvVars.length > 0 && (
              <p className="mt-1.5 break-all font-mono text-[11px] text-[#92400E]">
                Belum diisi: {missingEnvVars.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#C28C8C] bg-[#DFC1C1] p-3.5 text-[#7F1D1D] shadow-sm"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D1A8A8] text-[#7F1D1D]">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-[#7F1D1D]">Koneksi Data Bermasalah</p>
            <p className="mt-0.5 text-[#7F1D1D]">{error}</p>
          </div>
        </div>
      )}

      {showPzemError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#C28C8C] bg-[#DFC1C1] p-3.5 text-[#7F1D1D] shadow-sm"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C28C8C] bg-[#D1A8A8] text-[#7F1D1D]">
            <PlugZap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-[#7F1D1D]">
              PZEM ERROR! Periksa kabel/sensor
            </p>
            <p className="text-xs text-[#7F1D1D]">
              Sensor PZEM-004T tidak mengirim pembacaan valid ke ESP32.
            </p>
          </div>
        </div>
      )}

      {showLowPfWarning && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#C2A978] bg-[#DFD3B6] p-3.5 text-[#78350F] shadow-sm"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C2A978] bg-[#D2C19A] text-[#78350F]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-[#78350F]">
              Faktor Daya Rendah (PF &lt; 0.85)
            </p>
            <p className="text-xs text-[#78350F]">
              Nilai PF saat ini{" "}
              <span className="font-mono font-semibold text-[#78350F]">
                {realtime.pf.toFixed(2)}
              </span>{" "}
              pada beban{" "}
              <span className="font-mono font-semibold text-[#78350F]">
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
