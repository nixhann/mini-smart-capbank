"use client";

import { Clock, Cpu, Wifi, WifiOff } from "lucide-react";
import { formatDatePart, formatRelativeDiff, formatShortTime } from "@/lib/format";

interface HeaderProps {
  waktu: string | null | undefined;
  online: boolean;
  diffSeconds: number | null;
  hasData: boolean;
}

export function Header({ waktu, online, diffSeconds, hasData }: HeaderProps) {
  const clockText = formatShortTime(waktu);
  const dateText = formatDatePart(waktu);
  const relText = hasData ? formatRelativeDiff(diffSeconds) : "Menunggu data...";

  return (
    <header className="sticky top-0 z-30 border-b border-[#94A3B8] bg-[#C2CCD8]/95 shadow-sm backdrop-blur-md pt-safe">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#27496D] text-[#E2E8F0] shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-[#0F172A] sm:text-xl">
                Mini Smart CapBank
              </h1>
              <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-[#334155]">
                IoT Power Factor Monitor
              </p>
            </div>
          </div>

          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider sm:hidden ${
              online
                ? "border-[#86B39E] bg-[#BDD6CA] text-[#14532D]"
                : "border-[#C28C8C] bg-[#DFC1C1] text-[#7F1D1D]"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {online && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#166534] opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  online ? "bg-[#166534]" : "bg-[#991B1B]"
                }`}
              />
            </span>
            {online ? "ONLINE" : "OFFLINE"}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-2 rounded-xl border border-[#94A3B8] bg-[#C0CBD7] px-3 py-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#334155]" />
            <div className="flex flex-col leading-tight">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A] sm:text-sm">
                  {clockText}
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-[#334155]">
                  WIB
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#334155]">
                {hasData ? `${dateText} • ${relText}` : relText}
              </span>
            </div>
          </div>

          <div
            className={`hidden shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold tracking-wider sm:inline-flex ${
              online
                ? "border-[#86B39E] bg-[#BDD6CA] text-[#14532D]"
                : "border-[#C28C8C] bg-[#DFC1C1] text-[#7F1D1D]"
            }`}
          >
            {online ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            <span>{online ? "ONLINE" : "OFFLINE"}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
