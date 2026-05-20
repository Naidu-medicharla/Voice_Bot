import { useEffect, useMemo, useRef, useState } from 'react'

import { websocketService } from '../services/websocketService'
import { base64ToArrayBuffer } from '../utils/audioUtils'
import type { ServerMessage } from '../types/websocket.types'

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const audioEl = useMemo(() => {
    const el = new Audio()
    el.autoplay = true
    el.onplay = () => setIsPlaying(true)
    el.onended = () => setIsPlaying(false)
    el.onpause = () => setIsPlaying(false)
    audioRef.current = el
    return el
  }, [])

  useEffect(() => {
    const off = websocketService.onMessage((msg: ServerMessage) => {
      if (msg.type !== 'tts_audio') return
      try {
        const buf = base64ToArrayBuffer(msg.data)
        const blob = new Blob([buf], { type: 'audio/wav' })
        const url = URL.createObjectURL(blob)
        audioEl.src = url
        audioEl.play().catch(() => {})
        audioEl.onended = () => {
          setIsPlaying(false)
          URL.revokeObjectURL(url)
        }
      } catch {
        // ignore
      }
    })

    return () => {
      off()
    }
  }, [audioEl])

  return { isPlaying }
}
