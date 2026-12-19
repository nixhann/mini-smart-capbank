"use client";

import { useCapBankData } from "@/hooks/useCapBankData";
import { AlertBanners } from "./AlertBanners";
import { ControlPanel } from "./ControlPanel";
import { Header } from "./Header";
import { MetricsGrid } from "./MetricsGrid";
import { NotificationToggle } from "./NotificationToggle";
import { PowerFactorCard } from "./PowerFactorCard";
import { TrendCharts } from "./TrendCharts";

export function Dashboard() {
  const {
    realtime,
    history,
    loading,
    error,
    firebaseReady,
    missingEnvVars,
    online,
    diffSeconds,
    isWaitingResponse,
    isSending,
    controlError,
    sendControlCommand,
    clearControlError,
  } = useCapBankData();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        waktu={realtime?.waktu}
        online={online}
        diffSeconds={diffSeconds}
        hasData={realtime !== null}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6">
        <NotificationToggle />

        <AlertBanners
          realtime={realtime}
          firebaseReady={firebaseReady}
          missingEnvVars={missingEnvVars}
          error={error}
        />

        <PowerFactorCard realtime={realtime} loading={loading} />

        <MetricsGrid realtime={realtime} />

        <ControlPanel
          realtime={realtime}
          firebaseReady={firebaseReady}
          isWaitingResponse={isWaitingResponse}
          isSending={isSending}
          controlError={controlError}
          onSendCommand={sendControlCommand}
          onClearError={clearControlError}
        />

        <TrendCharts history={history} loading={loading} />
      </main>

      <footer className="mt-4 border-t border-slate-800/70 bg-[#060b14]/80 pb-safe">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-1.5 px-4 py-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <p className="text-xs text-slate-500">
            Mini Smart CapBank • IoT Monitoring &amp; Control
          </p>
          <p className="text-xs font-semibold tracking-wide text-slate-300">
            Nihan • Khalid • Prima
          </p>
        </div>
      </footer>
    </div>
  );
}
