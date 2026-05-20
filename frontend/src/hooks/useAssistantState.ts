import { useEffect, useRef } from 'react'

import { useAssistantStore } from '../store/assistantStore'

export function useAssistantState() {
  const isConnected = useAssistantStore((s) => s.isConnected)
  const setDuration = useAssistantStore((s) => s.setSessionDuration)

  const startTsRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isConnected) {
      startTsRef.current = null
      setDuration(0)
      return
    }

    if (!startTsRef.current) startTsRef.current = Date.now()

    const t = window.setInterval(() => {
      if (!startTsRef.current) return
      setDuration((Date.now() - startTsRef.current) / 1000)
    }, 500)

    return () => window.clearInterval(t)
  }, [isConnected, setDuration])
}
