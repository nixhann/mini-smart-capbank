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
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#FDF3DF] text-[#C88A1E]",
  },
  {
    key: "arus",
    label: "Arus",
    unit: "A",
    decimals: 3,
    icon: Activity,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#EAF1FA] text-[#3B6CB7]",
  },
  {
    key: "daya",
    label: "Daya Aktif",
    unit: "W",
    decimals: 1,
    icon: Flame,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#EAF5EF] text-[#2B7A56]",
  },
  {
    key: "daya_semu",
    label: "Daya Semu",
    unit: "VA",
    decimals: 1,
    icon: Bolt,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#EEF2F7] text-[#4E6B8A]",
  },
  {
    key: "daya_reaktif",
    label: "Daya Reaktif",
    unit: "VAR",
    decimals: 1,
    icon: CircleGauge,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#E6F5F3] text-[#0D756A]",
  },
  {
    key: "frekuensi",
    label: "Frekuensi",
    unit: "Hz",
    decimals: 1,
    icon: Waves,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#F3F0FA] text-[#6B5CA5]",
  },
  {
    key: "energi",
    label: "Energi Total",
    unit: "kWh",
    decimals: 3,
    icon: BatteryCharging,
    accentClass: "text-[#64748B]",
    iconBgClass: "bg-[#EAF5EF] text-[#2B7A56]",
    wideOnMobile: true,
  },
];

export function MetricsGrid({ realtime }: MetricsGridProps) {
  return (
    <section aria-label="Metrik Listrik">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748B]">
          Parameter Listrik Real-Time
        </h2>
        <span className="font-mono text-[11px] font-medium text-[#64748B]">PZEM-004T</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          const rawValue = realtime ? realtime[metric.key] : null;
          return (
            <div
              key={metric.key}
              className={`industrial-card rounded-2xl p-3.5 transition-colors hover:border-[#CFD8DC] sm:p-4 ${
                metric.wideOnMobile ? "col-span-2 sm:col-span-3 lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-[#64748B] sm:text-xs">
                  {metric.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${metric.iconBgClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold tracking-tight tabular-nums text-[#1E293B] sm:text-2xl">
                  {realtime ? formatNumber(rawValue, metric.decimals) : "--"}
                </span>
                <span className={`font-mono text-xs font-medium ${metric.accentClass}`}>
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
