import { motion } from 'framer-motion'

export default function OrbRings({ color }: { color: string }) {
  return (
    <motion.svg
      className="absolute inset-0"
      viewBox="0 0 200 200"
      aria-hidden="true"
      initial={{ opacity: 0.6 }}
      animate={{ opacity: [0.35, 0.7, 0.35] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.circle
        cx="100"
        cy="100"
        r="74"
        fill="none"
        stroke={color}
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeDasharray="4 8"
        animate={{ rotate: 360 }}
        style={{ transformOrigin: '100px 100px' }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      />
      <motion.circle
        cx="100"
        cy="100"
        r="86"
        fill="none"
        stroke={color}
        strokeOpacity="0.20"
        strokeWidth="1"
        strokeDasharray="2 10"
        animate={{ rotate: -360 }}
        style={{ transformOrigin: '100px 100px' }}
        transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
      />
      <motion.circle
        cx="100"
        cy="100"
        r="95"
        fill="none"
        stroke={color}
        strokeOpacity="0.12"
        strokeWidth="1"
        animate={{ rotate: 360 }}
        style={{ transformOrigin: '100px 100px' }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      />
    </motion.svg>
  )
}
