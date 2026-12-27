"use client";

import {
  Activity,
  BatteryCharging,
  Bolt,
  CircleGauge,
  Flame,
  Waves,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { CapBankRealtime } from "@/lib/types";

interface MetricsGridProps {
  realtime: CapBankRealtime | null;
}

interface MetricDefinition {
  key: keyof Pick<
    CapBankRealtime,
    | "tegangan"
    | "arus"
    | "daya"
    | "daya_semu"
    | "daya_reaktif"
    | "frekuensi"
    | "energi"
  >;
  label: string;
  unit: string;
  decimals: number;
  icon: LucideIcon;
  accentClass: string;
  iconBgClass: string;
  wideOnMobile?: boolean;
}

const METRICS: MetricDefinition[] = [
  {
    key: "tegangan",
    label: "Tegangan",
    unit: "V",
    decimals: 1,
    icon: Zap,
    accentClass: "text-[#92400E]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#92400E]",
  },
  {
    key: "arus",
    label: "Arus",
    unit: "A",
    decimals: 3,
    icon: Activity,
    accentClass: "text-[#1E3A5F]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#1E3A5F]",
  },
  {
    key: "daya",
    label: "Daya Aktif",
    unit: "W",
    decimals: 1,
    icon: Flame,
    accentClass: "text-[#166534]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#166534]",
  },
  {
    key: "daya_semu",
    label: "Daya Semu",
    unit: "VA",
    decimals: 1,
    icon: Bolt,
    accentClass: "text-[#1E3A5F]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#1E3A5F]",
  },
  {
    key: "daya_reaktif",
    label: "Daya Reaktif",
    unit: "VAR",
    decimals: 1,
    icon: CircleGauge,
    accentClass: "text-[#155E75]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#155E75]",
  },
  {
    key: "frekuensi",
    label: "Frekuensi",
    unit: "Hz",
    decimals: 1,
    icon: Waves,
    accentClass: "text-[#4C1D95]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#4C1D95]",
  },
  {
    key: "energi",
    label: "Energi Total",
    unit: "kWh",
    decimals: 3,
    icon: BatteryCharging,
    accentClass: "text-[#166534]",
    iconBgClass: "border-[#94A3B8] bg-[#C0CBD7] text-[#166534]",
    wideOnMobile: true,
  },
];

export function MetricsGrid({ realtime }: MetricsGridProps) {
  return (
    <section aria-label="Metrik Listrik">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#334155]">
          Parameter Listrik Real-Time
        </h2>
        <span className="font-mono text-[11px] font-medium text-[#334155]">PZEM-004T</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          const rawValue = realtime ? realtime[metric.key] : null;
          return (
            <div
              key={metric.key}
              className={`industrial-card rounded-2xl p-3.5 transition-colors hover:border-[#7E91A8] sm:p-4 ${
                metric.wideOnMobile ? "col-span-2 sm:col-span-3 lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-[#334155] sm:text-xs">
                  {metric.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${metric.iconBgClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold tracking-tight tabular-nums text-[#0F172A] sm:text-2xl">
                  {realtime ? formatNumber(rawValue, metric.decimals) : "--"}
                </span>
                <span className={`font-mono text-xs font-semibold ${metric.accentClass}`}>
                  {metric.unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
