import { create } from 'zustand'

import type { AssistantState } from '../types/assistant.types'

interface AssistantStore {
  state: AssistantState
  online: boolean
  isConnected: boolean
  isCapturing: boolean
  currentTranscript: string
  currentResponse: string
  audioLevel: number // 0-1
  sessionDuration: number // seconds

  setState: (state: AssistantState) => void
  setOnline: (online: boolean) => void
  setCapturing: (capturing: boolean) => void
  setTranscript: (text: string) => void
  appendResponseToken: (token: string) => void
  clearResponse: () => void
  setAudioLevel: (level: number) => void
  setConnected: (connected: boolean) => void
  setSessionDuration: (seconds: number) => void
}

export const useAssistantStore = create<AssistantStore>((set) => ({
  state: 'idle',
  online: false,
  isConnected: false,
  isCapturing: false,
  currentTranscript: '',
  currentResponse: '',
  audioLevel: 0,
  sessionDuration: 0,

  setState: (state) => set({ state }),
  setOnline: (online) => set({ online }),
  setCapturing: (capturing) => set({ isCapturing: capturing }),
  setTranscript: (text) => set({ currentTranscript: text }),
  appendResponseToken: (token) =>
    set((s) => ({ currentResponse: s.currentResponse + token })),
  clearResponse: () => set({ currentResponse: '' }),
  setAudioLevel: (level) => set({ audioLevel: Math.max(0, Math.min(1, level)) }),
  setConnected: (connected) => set({ isConnected: connected }),
  setSessionDuration: (seconds) => set({ sessionDuration: seconds }),
}))
