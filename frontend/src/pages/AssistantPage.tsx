import { useMemo, useState } from "react";
import { websocketService } from "../services/websocketService";
import { useLogStore } from "../store/logStore";

import AppShell from "../components/layout/AppShell";
import WaveformVisualizer from "../components/audio/WaveformVisualizer";
import AssistantOrb from "../components/orb/AssistantOrb";
import ConversationPanel from "../components/panels/ConversationPanel";
import LogsPanel from "../components/panels/LogsPanel";
import SettingsDrawer from "../components/panels/SettingsDrawer";
import StatusPanel from "../components/panels/StatusPanel";
import GlassCard from "../components/ui/GlassCard";
import MagneticButton from "../components/ui/MagneticButton";
import { useAudioPlayer } from "../hooks/useAudioPlayer";
import { useAssistantState } from "../hooks/useAssistantState";
import { useMicrophone } from "../hooks/useMicrophone";
import { useWebSocket } from "../hooks/useWebSocket";
import { useAssistantStore } from "../store/assistantStore";
import { useSettingsStore } from "../store/settingsStore";

export default function AssistantPage() {
  const sessionId = useMemo(
    () =>
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    [],
  );

  const { send } = useWebSocket(sessionId);
  const { analyser, permissionError, beginUtterance } = useMicrophone({
    sessionId,
    send,
  });
  useAudioPlayer();
  useAssistantState();

  const state = useAssistantStore((s) => s.state);
  const online = useAssistantStore((s) => s.online);
  const isCapturing = useAssistantStore((s) => s.isCapturing);
  const transcript = useAssistantStore((s) => s.currentTranscript);
  const response = useAssistantStore((s) => s.currentResponse);

  const showLogs = useSettingsStore((s) => s.showLogs);
  const showSettings = useSettingsStore((s) => s.showSettings);

  return (
    <AppShell
      left={<ConversationPanel />}
      right={<StatusPanel />}
      bottomRight={
        <>
          {showSettings && <SettingsDrawer />}
          {showLogs && <LogsPanel />}
        </>
      }
    >
      <div className="grid h-full grid-rows-[1fr_auto_auto] gap-4">
        <div className="flex items-center justify-center">
          <div className="w-full max-w-[720px]">
            <AssistantOrb state={state} />
            <div className="mt-6">
              <WaveformVisualizer analyserRef={analyser} state={state} />
            </div>
          </div>
        </div>

        <GlassCard className="p-3">
          <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">
            STATE
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <div>
              {state.toUpperCase()} · {online ? "ONLINE" : "OFFLINE"}
            </div>
            <MagneticButton
              label={isCapturing ? "LISTENING…" : "SPEAK"}
              onClick={() => {
                if (!isCapturing) beginUtterance();
              }}
              className="px-4"
            />
          </div>
        </GlassCard>

        <GlassCard className="p-3">
          <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">
            TRANSCRIPT
          </div>
          <div className="mt-2 text-sm text-[color:var(--color-text)]">
            {transcript ||
              (permissionError ? `MIC ERROR: ${permissionError}` : "...")}
          </div>
          <div className="mt-2 font-mono text-xs text-[color:var(--color-text-dim)]">
            {response}
          </div>
          <div className="mt-3 flex gap-2">
            <TextInput send={send} sessionId={sessionId} />
          </div>
        </GlassCard>
      </div>
    </AppShell>
  );
}

function TextInput({
  send,
  sessionId,
}: {
  send: (msg: any) => void;
  sessionId: string;
}) {
  const [text, setText] = useState("");
  const pushLog = useLogStore((s) => s.push);

  return (
    <div className="flex w-full gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Send text (start with 'Bablu legu' to activate)"
        className="flex-1 rounded border px-3 py-2 text-sm"
      />
      <button
        onClick={() => {
          // User attempted to send empty text
          if (!text || !text.trim()) {
            pushLog("warning", "attempted_send_empty");
            // Notify backend of the client event if connected for auditing
            if (websocketService.isOpen()) {
              websocketService.send({
                type: "client_event",
                session_id: sessionId,
                event: "send_empty",
              });
            }
            return;
          }

          // Normal send: ensure WS is open
          if (!websocketService.isOpen()) {
            pushLog("error", "ws_not_open_could_not_send");
            return;
          }

          send({ type: "text_message", session_id: sessionId, text });
          setText("");
        }}
        className="rounded bg-[color:var(--color-accent)] px-4 py-2 text-sm font-semibold"
      >
        Send
      </button>
    </div>
  );
}
