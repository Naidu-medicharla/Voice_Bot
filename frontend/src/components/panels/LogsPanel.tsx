import { useLogStore } from '../../store/logStore'
import GlassCard from '../ui/GlassCard'

export default function LogsPanel() {
  const entries = useLogStore((s) => s.entries)

  return (
    <GlassCard className="h-full p-3">
      <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">SYSTEM LOGS</div>
      <div className="mt-3 h-[calc(100%-24px)] overflow-auto font-mono text-xs text-[color:var(--color-text-dim)]">
        {entries.map((e) => (
          <div key={e.id} className="mb-1">
            <span className="mr-2 opacity-60">&gt;</span>
            <span className={e.level === 'error' ? 'text-[color:var(--color-danger)]' : e.level === 'warning' ? 'text-[color:var(--color-amber)]' : ''}>
              {e.message}
            </span>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}
