import { useEffect, useRef } from 'react'

type Particle = {
  a: number
  r: number
  s: number
  o: number
}

export default function OrbParticles({ tint }: { tint: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const particles: Particle[] = Array.from({ length: 50 }).map((_, i) => ({
      a: (i / 50) * Math.PI * 2,
      r: 90 + Math.random() * 26,
      s: 0.002 + Math.random() * 0.004,
      o: 0.25 + Math.random() * 0.55,
    }))

    let raf = 0
    const resize = () => {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      const size = 200
      canvas.width = size * dpr
      canvas.height = size * dpr
      canvas.style.width = `${size}px`
      canvas.style.height = `${size}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const loop = () => {
      raf = requestAnimationFrame(loop)
      ctx.clearRect(0, 0, 200, 200)
      ctx.globalCompositeOperation = 'lighter'

      for (const p of particles) {
        p.a += p.s
        const x = 100 + Math.cos(p.a) * p.r
        const y = 100 + Math.sin(p.a) * p.r
        ctx.fillStyle = tint
        ctx.globalAlpha = p.o
        ctx.beginPath()
        ctx.arc(x, y, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    loop()
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(raf)
    }
  }, [tint])

  return <canvas ref={canvasRef} className="absolute inset-0" />
}
