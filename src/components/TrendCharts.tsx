"use client";

import { useEffect, useMemo, useState } from "react";
import { LineChart as LineChartIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CapBankHistoryPoint } from "@/lib/types";

type ChartTab = "pf" | "daya" | "arus";

interface TrendChartsProps {
  history: CapBankHistoryPoint[];
  loading: boolean;
}

interface TabConfig {
  id: ChartTab;
  label: string;
  shortLabel: string;
  unit: string;
  color: string;
  gradientId: string;
  decimals: number;
}

const TABS: TabConfig[] = [
  {
    id: "pf",
    label: "Power Factor",
    shortLabel: "PF",
    unit: "",
    color: "#27496D",
    gradientId: "pfGradient",
    decimals: 3,
  },
  {
    id: "daya",
    label: "Daya Aktif",
    shortLabel: "Daya (W)",
    unit: "W",
    color: "#1E3A5F",
    gradientId: "dayaGradient",
    decimals: 1,
  },
  {
    id: "arus",
    label: "Arus Beban",
    shortLabel: "Arus (A)",
    unit: "A",
    color: "#92400E",
    gradientId: "arusGradient",
    decimals: 3,
  },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: CapBankHistoryPoint;
  }>;
  tab: TabConfig;
}

function CustomTooltip({ active, payload, tab }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const entry = payload[0];
  const point = entry?.payload;
  const val = typeof entry?.value === "number" ? entry.value : 0;

  return (
    <div className="rounded-xl border border-[#7E91A8] bg-[#C0CBD7] px-3 py-2 text-xs shadow-lg">
      <p className="font-mono text-[10px] text-[#334155]">
        {point?.waktu || point?.label || "--"}
      </p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: tab.color }}
        />
        <span className="text-[#334155]">{tab.label}:</span>
        <span className="font-mono font-bold text-[#0F172A]">
          {val.toFixed(tab.decimals)}
          {tab.unit ? ` ${tab.unit}` : ""}
        </span>
      </p>
      {tab.id === "pf" && point && (
        <p className="mt-0.5 pl-3.5 font-mono text-[10px] text-[#334155]">
          SSR aktif: {point.jumlah_ssr}/5 • Daya: {point.daya.toFixed(1)} W
        </p>
      )}
    </div>
  );
}

export function TrendCharts({ history, loading }: TrendChartsProps) {
  const [activeTab, setActiveTab] = useState<ChartTab>("pf");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const stats = useMemo(() => {
    if (history.length === 0) {
      return null;
    }
    const values = history.map((item) => item[activeTab]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((acc, v) => acc + v, 0) / values.length;
    const latest = values[values.length - 1] ?? 0;
    return { min, max, avg, latest };
  }, [history, activeTab]);

  return (
    <section className="industrial-card rounded-3xl p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#94A3B8] bg-[#C0CBD7] text-[#1E3A5F]">
            <LineChartIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-[#0F172A] sm:text-base">
              Grafik Tren Riwayat
            </h2>
            <p className="text-[11px] text-[#334155]">
              {history.length} / 30 titik • buffer{" "}
              <code className="font-mono text-[#0F172A]">/history</code> + live 3 dtk
            </p>
          </div>
        </div>

        {/* Segmented Tab Selector */}
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#94A3B8] bg-[#C0CBD7] p-1">
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                  isActive
                    ? "bg-[#27496D] text-[#E2E8F0] shadow-sm"
                    : "text-[#334155] hover:text-[#0F172A]"
                }`}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Summary Strip */}
      {stats && (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#94A3B8] bg-[#C0CBD7] p-2.5 text-center sm:gap-3 sm:p-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#334155]">
              Min
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A] sm:text-sm">
              {stats.min.toFixed(currentTab.decimals)}
              {currentTab.unit ? ` ${currentTab.unit}` : ""}
            </p>
          </div>
          <div className="border-x border-[#94A3B8]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#334155]">
              Rata-rata
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A] sm:text-sm">
              {stats.avg.toFixed(currentTab.decimals)}
              {currentTab.unit ? ` ${currentTab.unit}` : ""}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#334155]">
              Maks
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#0F172A] sm:text-sm">
              {stats.max.toFixed(currentTab.decimals)}
              {currentTab.unit ? ` ${currentTab.unit}` : ""}
            </p>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="mt-4 h-[240px] w-full sm:h-[270px]">
        {!mounted ? (
          <div className="flex h-full items-center justify-center rounded-2xl border border-[#94A3B8] bg-[#C0CBD7] text-xs text-[#334155]">
            Menyiapkan grafik...
          </div>
        ) : history.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[#8FA0B5] bg-[#C0CBD7]/70 px-4 text-center">
            <p className="text-sm font-medium text-[#0F172A]">
              {loading ? "Memuat riwayat..." : "Belum ada data riwayat"}
            </p>
            <p className="text-xs text-[#334155]">
              Grafik otomatis terisi setelah ESP32 mengirim data ke{" "}
              <code className="font-mono text-[#0F172A]">/capacitor_bank/history</code>.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={history}
              margin={{ top: 10, right: 10, left: -12, bottom: 2 }}
            >
              <defs>
                <linearGradient id={currentTab.gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={currentTab.color} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={currentTab.color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 4"
                stroke="#AEBAC8"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#334155", fontSize: 10, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={{ stroke: "#94A3B8" }}
                tickLine={false}
                minTickGap={28}
              />
              <YAxis
                tick={{ fill: "#334155", fontSize: 10, fontFamily: "var(--font-jetbrains-mono)" }}
                axisLine={false}
                tickLine={false}
                width={48}
                domain={
                  activeTab === "pf"
                    ? [0, 1]
                    : ["auto", "auto"]
                }
                tickFormatter={(value: number) =>
                  activeTab === "pf"
                    ? value.toFixed(2)
                    : activeTab === "arus"
                      ? value.toFixed(2)
                      : String(Math.round(value))
                }
              />
              <Tooltip content={<CustomTooltip tab={currentTab} />} />
              {activeTab === "pf" && (
                <>
                  <ReferenceLine
                    y={0.95}
                    stroke="#27496D"
                    strokeDasharray="4 4"
                    strokeOpacity={0.75}
                    label={{
                      value: "0.95",
                      position: "insideTopRight",
                      fill: "#1E3A5F",
                      fontSize: 10,
                    }}
                  />
                  <ReferenceLine
                    y={0.85}
                    stroke="#B45309"
                    strokeDasharray="4 4"
                    strokeOpacity={0.8}
                    label={{
                      value: "0.85",
                      position: "insideBottomRight",
                      fill: "#92400E",
                      fontSize: 10,
                    }}
                  />
                </>
              )}
              <Area
                type="monotone"
                dataKey={activeTab}
                stroke={currentTab.color}
                strokeWidth={2.25}
                fillOpacity={1}
                fill={`url(#${currentTab.gradientId})`}
                dot={
                  history.length <= 2
                    ? { r: 3, fill: currentTab.color, strokeWidth: 0 }
                    : false
                }
                activeDot={{
                  r: 5,
                  fill: currentTab.color,
                  stroke: "#D3DCE6",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
