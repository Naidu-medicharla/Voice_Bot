import type { PropsWithChildren, ReactNode } from "react";

import clsx from "clsx";

import { useAssistantStore } from "../../store/assistantStore";
import { useSettingsStore } from "../../store/settingsStore";
import BackgroundMesh from "./BackgroundMesh";
import NeonBadge from "../ui/NeonBadge";
import MagneticButton from "../ui/MagneticButton";

interface AppShellProps {
  left?: ReactNode;
  right?: ReactNode;
  bottomRight?: ReactNode;
}

export default function AppShell({
  children,
  left,
  right,
  bottomRight,
}: PropsWithChildren<AppShellProps>) {
  const state = useAssistantStore((s) => s.state);
  const online = useAssistantStore((s) => s.online);
  const isConnected = useAssistantStore((s) => s.isConnected);
  const audioLevel = useAssistantStore((s) => s.audioLevel);

  const showHistory = useSettingsStore((s) => s.showHistory);
  const showLogs = useSettingsStore((s) => s.showLogs);
  const showSettings = useSettingsStore((s) => s.showSettings);

  const setShowHistory = useSettingsStore((s) => s.setShowHistory);
  const setShowLogs = useSettingsStore((s) => s.setShowLogs);
  const setShowSettings = useSettingsStore((s) => s.setShowSettings);

  return (
    <div className="relative h-screen w-screen font-ui">
      <BackgroundMesh />

      <div className="relative h-full w-full p-4">
        <div className="flex items-center justify-between rounded-panel border border-[color:rgba(0,217,255,0.12)] bg-[color:rgba(15,23,42,0.45)] px-4 py-3 backdrop-blur-[12px]">
          <div className="flex items-center gap-4">
            <div className="text-sm font-bold tracking-[0.28em]">Bablu</div>
            <NeonBadge state={!isConnected || !online ? "offline" : state} />
          </div>

          <div className="flex items-center gap-4">
            <div className="h-2 w-48 overflow-hidden rounded-full border border-[color:rgba(0,217,255,0.15)] bg-[color:rgba(0,0,0,0.35)]">
              <div
                className="h-full bg-[color:rgba(0,217,255,0.65)] transition-[width] duration-100"
                style={{ width: `${Math.round(audioLevel * 100)}%` }}
              />
            </div>

            <div className="flex items-center gap-2">
              <MagneticButton
                label={showSettings ? "CLOSE ⚙" : "⚙"}
                onClick={() => setShowSettings(!showSettings)}
                className="px-3"
              />
              <MagneticButton
                label={showLogs ? "CLOSE LOGS" : "LOGS"}
                onClick={() => setShowLogs(!showLogs)}
              />
              <MagneticButton
                label={showHistory ? "HIDE HIST" : "HIST"}
                onClick={() => setShowHistory(!showHistory)}
              />
            </div>
          </div>
        </div>

        <div
          className={clsx(
            "mt-4 grid h-[calc(100%-72px)] gap-4",
            showHistory
              ? "grid-cols-[340px_1fr_340px]"
              : "grid-cols-[0px_1fr_340px]",
          )}
        >
          <div
            className={clsx(
              "min-w-0 transition-[width,opacity] duration-200",
              showHistory ? "opacity-100" : "opacity-0",
            )}
          >
            {left}
          </div>
          <div className="min-w-0">{children}</div>
          <div className="min-w-0 flex flex-col gap-4">
            {right}
            {bottomRight}
          </div>
        </div>
      </div>
    </div>
  );
}
