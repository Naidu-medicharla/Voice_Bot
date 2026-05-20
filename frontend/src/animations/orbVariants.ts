import type { Variants } from 'framer-motion'

export const orbVariants: Variants = {
  idle: {
    scale: [1, 1.03, 1],
    opacity: 0.55,
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
  },
  listening: {
    scale: [1, 1.08, 1],
    opacity: 1,
    transition: { duration: 0.8, repeat: Infinity, ease: 'easeInOut' },
  },
  thinking: {
    scale: 1.05,
    opacity: 0.9,
    rotate: [0, 5, -5, 0],
    transition: { duration: 0.3, repeat: Infinity },
  },
  responding: {
    scale: [1, 1.12, 1, 1.08, 1],
    opacity: 1,
    transition: { duration: 0.4, repeat: Infinity },
  },
  error: {
    x: [0, -6, 6, -4, 4, 0],
    transition: { duration: 0.5, repeat: Infinity },
  },
  offline: {
    opacity: 0.35,
  },
}
