import type { PropsWithChildren } from 'react'

import clsx from 'clsx'

interface GlassCardProps {
  className?: string
}

export default function GlassCard({ children, className }: PropsWithChildren<GlassCardProps>) {
  return (
    <div
      className={clsx(
        'rounded-panel border border-[color:var(--color-border)] bg-[color:rgba(15,23,42,0.6)] backdrop-blur-[12px] shadow-[0_4px_24px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)]',
        className
      )}
    >
      {children}
    </div>
  )
}
