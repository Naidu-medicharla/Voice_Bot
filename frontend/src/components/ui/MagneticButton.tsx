import type { MouseEvent } from 'react'
import { useMemo, useRef } from 'react'

import clsx from 'clsx'

interface MagneticButtonProps {
  label: string
  onClick: () => void
  className?: string
}

export default function MagneticButton({ label, onClick, className }: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null)

  const handlers = useMemo(() => {
    const onMouseMove = (e: MouseEvent) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const dx = (e.clientX - (rect.left + rect.width / 2)) / rect.width
      const dy = (e.clientY - (rect.top + rect.height / 2)) / rect.height
      el.style.transform = `translate3d(${dx * 8}px, ${dy * 8}px, 0)`
    }
    const onMouseLeave = () => {
      const el = ref.current
      if (!el) return
      el.style.transform = 'translate3d(0px, 0px, 0)'
    }
    return { onMouseMove, onMouseLeave }
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      onMouseMove={handlers.onMouseMove}
      onMouseLeave={handlers.onMouseLeave}
      className={clsx(
        'relative rounded-xl border border-[color:rgba(0,217,255,0.18)] bg-[color:rgba(15,23,42,0.55)] px-3 py-2 text-sm font-semibold tracking-wide text-[color:var(--color-text)] transition-shadow duration-200 hover:shadow-[var(--glow-accent)]',
        className
      )}
    >
      <span className="pointer-events-none relative z-10">{label}</span>
      <span
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-200 hover:opacity-100"
        style={{
          background:
            'radial-gradient(circle at 30% 20%, rgba(0,217,255,0.18), transparent 55%)',
        }}
      />
    </button>
  )
}
