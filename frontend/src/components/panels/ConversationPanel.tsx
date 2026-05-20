import { AnimatePresence, motion } from 'framer-motion'

import { useConversationStore } from '../../store/conversationStore'
import GlassCard from '../ui/GlassCard'

export default function ConversationPanel() {
  const messages = useConversationStore((s) => s.messages)

  return (
    <GlassCard className="h-full p-3">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-bold tracking-[0.22em] text-[color:var(--color-text-dim)]">CONVERSATION</div>
      </div>

      <div className="h-[calc(100%-24px)] overflow-auto pr-1">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
            >
              <div
                className={
                  'mb-2 max-w-[92%] rounded-xl border px-3 py-2 text-sm leading-relaxed ' +
                  (m.role === 'user'
                    ? 'border-[color:rgba(0,217,255,0.22)] bg-[color:rgba(0,217,255,0.06)]'
                    : 'border-[color:rgba(245,158,11,0.20)] bg-[color:rgba(245,158,11,0.05)]')
                }
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="text-[10px] tracking-[0.2em] text-[color:var(--color-text-dim)]">
                    {m.role === 'user' ? '🧑' : '⬡'}
                  </span>
                  <span className="font-mono text-[10px] text-[color:var(--color-text-dim)]">
                    {new Date(m.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div>{m.content}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </GlassCard>
  )
}
