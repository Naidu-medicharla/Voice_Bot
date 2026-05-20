import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        border: 'var(--color-border)',
        accent: 'var(--color-accent)',
        'accent-dim': 'var(--color-accent-dim)',
        amber: 'var(--color-amber)',
        danger: 'var(--color-danger)',
        text: 'var(--color-text)',
        'text-dim': 'var(--color-text-dim)',
      },
      borderRadius: {
        panel: 'var(--radius-panel)',
      },
      boxShadow: {
        'glow-accent': 'var(--glow-accent)',
        'glow-amber': 'var(--glow-amber)',
      },
      fontFamily: {
        ui: ['Rajdhani', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config
