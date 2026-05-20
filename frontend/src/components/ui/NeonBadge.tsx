import { motion } from 'framer-motion'

import type { AssistantState } from '../../types/assistant.types'

const cfg: Record<AssistantState, { label: string; dot: string; glow: string; anim?: any }> = {
  idle: { label: 'IDLE', dot: 'rgba(148,163,184,0.6)', glow: 'none' },
  listening: {
    label: 'LISTENING',
    dot: 'var(--color-accent)',
    glow: 'var(--glow-accent)',
    anim: { scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] },
  },
  thinking: {
    label: 'THINKING',
    dot: 'var(--color-amber)',
    glow: 'var(--glow-amber)',
    anim: { rotate: [0, 360] },
  },
  responding: {
    label: 'RESPONDING',
    dot: 'rgba(34,197,94,1)',
    glow: '0 0 20px rgba(34,197,94,0.4)',
    anim: { opacity: [0.4, 1, 0.6, 1] },
  },
  error: { label: 'ERROR', dot: 'var(--color-danger)', glow: '0 0 20px rgba(239,68,68,0.4)' },
  offline: { label: 'OFFLINE', dot: 'var(--color-danger)', glow: '0 0 20px rgba(239,68,68,0.4)' },
}

export default function NeonBadge({ state }: { state: AssistantState }) {
  const c = cfg[state]
  return (
    <div className="flex items-center gap-2 font-ui text-xs tracking-[0.2em]">
      <motion.span
        className="h-2.5 w-2.5 rounded-full"
        style={{ background: c.dot, boxShadow: c.glow }}
        animate={c.anim}
        transition={{ duration: state === 'thinking' ? 1.2 : 0.9, repeat: Infinity, ease: 'linear' }}
      />
      <span className="text-[color:var(--color-text)]" style={{ textShadow: c.glow }}>
        {c.label}
      </span>
    </div>
  )
}
