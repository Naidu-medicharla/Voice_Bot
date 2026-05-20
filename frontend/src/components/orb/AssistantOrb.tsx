import { motion } from 'framer-motion'

import { orbVariants } from '../../animations/orbVariants'
import type { AssistantState } from '../../types/assistant.types'
import OrbParticles from './OrbParticles'
import OrbRings from './OrbRings'

const palette: Record<AssistantState, { core: string; glow: string; ring: string; particle: string }> = {
  idle: {
    core: 'radial-gradient(circle at 30% 20%, rgba(10,22,40,1) 0%, rgba(0,217,255,0.08) 55%, rgba(3,7,18,1) 100%)',
    glow: '0 0 24px rgba(0,217,255,0.16)',
    ring: 'rgba(0,217,255,0.65)',
    particle: 'rgba(0,217,255,0.7)',
  },
  listening: {
    core: 'radial-gradient(circle at 30% 20%, rgba(10,22,40,1) 0%, rgba(0,217,255,0.18) 60%, rgba(3,7,18,1) 100%)',
    glow: '0 0 28px rgba(0,217,255,0.35)',
    ring: 'rgba(0,217,255,0.9)',
    particle: 'rgba(0,217,255,0.9)',
  },
  thinking: {
    core: 'radial-gradient(circle at 30% 20%, rgba(20,12,2,1) 0%, rgba(245,158,11,0.16) 60%, rgba(3,7,18,1) 100%)',
    glow: '0 0 26px rgba(245,158,11,0.35)',
    ring: 'rgba(245,158,11,0.95)',
    particle: 'rgba(245,158,11,0.9)',
  },
  responding: {
    core: 'radial-gradient(circle at 30% 20%, rgba(2,18,10,1) 0%, rgba(34,197,94,0.16) 60%, rgba(3,7,18,1) 100%)',
    glow: '0 0 26px rgba(34,197,94,0.35)',
    ring: 'rgba(34,197,94,0.95)',
    particle: 'rgba(34,197,94,0.9)',
  },
  error: {
    core: 'radial-gradient(circle at 30% 20%, rgba(20,2,2,1) 0%, rgba(239,68,68,0.14) 60%, rgba(3,7,18,1) 100%)',
    glow: '0 0 26px rgba(239,68,68,0.35)',
    ring: 'rgba(239,68,68,0.95)',
    particle: 'rgba(239,68,68,0.9)',
  },
  offline: {
    core: 'radial-gradient(circle at 30% 20%, rgba(10,10,10,1) 0%, rgba(239,68,68,0.06) 60%, rgba(3,7,18,1) 100%)',
    glow: '0 0 18px rgba(239,68,68,0.18)',
    ring: 'rgba(239,68,68,0.65)',
    particle: 'rgba(239,68,68,0.5)',
  },
}

export default function AssistantOrb({ state }: { state: AssistantState }) {
  const c = palette[state]

  const pulseActive = state === 'listening' || state === 'responding'

  return (
    <div className="relative mx-auto h-[320px] w-[320px]">
      <motion.div
        className="relative h-full w-full rounded-full"
        variants={orbVariants}
        animate={state}
        style={{ willChange: 'transform' }}
      >
        <div className="absolute inset-0 rounded-full" style={{ background: c.core }} />
        <div
          className="absolute inset-2 rounded-full border border-[color:rgba(255,255,255,0.06)] bg-[color:rgba(15,23,42,0.25)] backdrop-blur-[12px]"
          style={{ boxShadow: c.glow }}
        />
        <div className="absolute inset-0 rounded-full" style={{ boxShadow: c.glow }} />

        <OrbRings color={c.ring} />
        <OrbParticles tint={c.particle} />

        {pulseActive && (
          <>
            <motion.div
              className="absolute inset-0 rounded-full border border-[color:rgba(0,217,255,0.25)]"
              initial={{ scale: 1, opacity: 0.0 }}
              animate={{ scale: [1, 1.35], opacity: [0.35, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.div
              className="absolute inset-0 rounded-full border border-[color:rgba(0,217,255,0.18)]"
              initial={{ scale: 1, opacity: 0.0 }}
              animate={{ scale: [1, 1.55], opacity: [0.25, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut', delay: 0.25 }}
            />
          </>
        )}
      </motion.div>
    </div>
  )
}
