import { create } from 'zustand'

type LogLevel = 'info' | 'warning' | 'error'

export interface LogEntry {
  id: string
  level: LogLevel
  message: string
  timestamp: number
}

interface LogStore {
  entries: LogEntry[]
  push: (level: LogLevel, message: string) => void
  clear: () => void
}

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)

export const useLogStore = create<LogStore>((set) => ({
  entries: [],
  push: (level, message) =>
    set((s) => ({
      entries: [
        ...s.entries,
        { id: uid(), level, message, timestamp: Date.now() },
      ].slice(-200),
    })),
  clear: () => set({ entries: [] }),
}))
