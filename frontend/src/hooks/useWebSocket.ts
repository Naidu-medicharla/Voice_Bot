import { useEffect, useMemo, useRef } from 'react'

import { websocketService } from '../services/websocketService'
import { useAssistantStore } from '../store/assistantStore'
import { useConversationStore } from '../store/conversationStore'
import { useLogStore } from '../store/logStore'
import type { ServerMessage } from '../types/websocket.types'

export function useWebSocket(sessionId: string) {
  const setConnected = useAssistantStore((s) => s.setConnected)
  const setState = useAssistantStore((s) => s.setState)
  const setOnline = useAssistantStore((s) => s.setOnline)
  const setTranscript = useAssistantStore((s) => s.setTranscript)
  const appendToken = useAssistantStore((s) => s.appendResponseToken)
  const clearResponse = useAssistantStore((s) => s.clearResponse)

  const addMsg = useConversationStore((s) => s.addMessage)
  const updateMsg = useConversationStore((s) => s.updateMessage)

  const pushLog = useLogStore((s) => s.push)

  const currentAssistantMsgId = useRef<string | null>(null)
  const assistantTextRef = useRef('')

  const wsUrl = useMemo(() => `ws://localhost:8000/ws/${sessionId}`, [sessionId])

  useEffect(() => {
    websocketService.connect(wsUrl)
    const int = window.setInterval(() => setConnected(websocketService.isOpen()), 250)

    const off = websocketService.onMessage((msg: ServerMessage) => {
      if (msg.type === 'state_update') {
        setState(msg.state)
        if (typeof msg.online === 'boolean') setOnline(msg.online)
        return
      }
      if (msg.type === 'transcript') {
        setTranscript(msg.text)
        addMsg('user', msg.text)
        clearResponse()
        assistantTextRef.current = ''
        currentAssistantMsgId.current = addMsg('assistant', '')
        return
      }
      if (msg.type === 'llm_token') {
        if (msg.is_final) {
          if (currentAssistantMsgId.current) {
            updateMsg(currentAssistantMsgId.current, assistantTextRef.current.trim())
          }
          currentAssistantMsgId.current = null
          assistantTextRef.current = ''
          return
        }
        assistantTextRef.current += msg.token
        appendToken(msg.token)
        if (currentAssistantMsgId.current) updateMsg(currentAssistantMsgId.current, assistantTextRef.current)
        return
      }
      if (msg.type === 'log') {
        pushLog(msg.level, msg.message)
        return
      }
      if (msg.type === 'tts_audio') {
        // Audio playback handled in useAudioPlayer via separate hook
        return
      }
    })

    return () => {
      window.clearInterval(int)
      off()
      websocketService.close()
    }
  }, [addMsg, appendToken, clearResponse, pushLog, setConnected, setOnline, setState, setTranscript, updateMsg, wsUrl])

  return {
    send: websocketService.send.bind(websocketService),
    wsUrl,
  }
}
