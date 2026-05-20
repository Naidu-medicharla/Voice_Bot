import clsx from 'clsx'

import { useAssistantStore } from '../../store/assistantStore'
import { formatTime } from '../../utils/formatters'
import GlassCard from '../ui/GlassCard'

function Dot({ ok, color }: { ok: boolean; color: string }) {
  return (
    <span
      className={clsx('inline-block h-2 w-2 rounded-full', ok ? '' : 'opacity-30')}
      style={{ background: color, boxShadow: ok ? `0 0 14px ${color}` : 'none' }}
    />
  )
}

export default function StatusPanel() {
  const isConnected = useAssistantStore((s) => s.isConnected)
  const state = useAssistantStore((s) => s.state)
  const online = useAssistantStore((s) => s.online)
  const duration = useAssistantStore((s) => s.sessionDuration)

  const ready = isConnected && online && state !== 'error'

  return (
    <GlassCard className="p-3">
      <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">SYSTEM STATUS</div>

      <div className="mt-3 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[color:var(--color-text-dim)]">STT</span>
          <Dot ok={ready} color="rgba(0,217,255,1)" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[color:var(--color-text-dim)]">LLM</span>
          <Dot ok={ready} color="rgba(245,158,11,1)" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[color:var(--color-text-dim)]">TTS</span>
          <Dot ok={ready} color="rgba(34,197,94,1)" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[color:var(--color-text-dim)]">WS</span>
          <Dot ok={isConnected} color="rgba(0,217,255,1)" />
        </div>

        <div className="pt-2 font-mono text-xs text-[color:var(--color-text-dim)]">
          Session: {formatTime(duration)}
        </div>
      </div>
    </GlassCard>
  )
}
