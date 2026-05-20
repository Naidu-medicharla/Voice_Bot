import { useCallback, useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'

import type { AssistantState } from '../../types/assistant.types'

interface Props {
  analyserRef: MutableRefObject<AnalyserNode | null>
  state: AssistantState
}

export default function WaveformVisualizer({ analyserRef, state }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const analyser = analyserRef.current
    if (!canvas || !analyser) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const timeData = new Uint8Array(analyser.fftSize)
    const freqData = new Uint8Array(analyser.frequencyBinCount)

    const loop = () => {
      const cvs = canvasRef.current
      const an = analyserRef.current
      if (!cvs || !an) return

      ctx.clearRect(0, 0, w, h)

      if (state === 'responding') {
        an.getByteFrequencyData(freqData)
        const bars = 50
        const step = Math.floor(freqData.length / bars)
        const barW = w / bars

        for (let i = 0; i < bars; i++) {
          const v = freqData[i * step] / 255
          const barH = Math.max(2, v * h)
          const x = i * barW
          const y = h - barH

          const grad = ctx.createLinearGradient(0, y, 0, h)
          grad.addColorStop(0, 'rgba(0,217,255,0.9)')
          grad.addColorStop(1, 'rgba(245,158,11,0.85)')

          ctx.fillStyle = grad
          ctx.fillRect(x + 1, y, barW - 2, barH)
        }
      } else {
        an.getByteTimeDomainData(timeData)
        ctx.lineWidth = 2
        const dim = state === 'idle' || state === 'offline'
        ctx.strokeStyle = dim ? 'rgba(148,163,184,0.35)' : 'rgba(0,217,255,0.9)'
        ctx.shadowColor = dim ? 'transparent' : 'rgba(0,217,255,0.35)'
        ctx.shadowBlur = dim ? 0 : 10

        ctx.beginPath()
        const sliceWidth = w / timeData.length
        let x = 0
        for (let i = 0; i < timeData.length; i++) {
          const v = timeData[i] / 128.0
          const y = (v * h) / 2
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
          x += sliceWidth
        }
        ctx.stroke()
      }

      requestAnimationFrame(loop)
    }

    requestAnimationFrame(loop)
  }, [analyserRef, state])

  useEffect(() => {
    draw()
  }, [draw])

  return <canvas ref={canvasRef} className="h-10 w-full" />
}
