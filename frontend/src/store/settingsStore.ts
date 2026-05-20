import { create } from 'zustand'

interface SettingsStore {
  showHistory: boolean
  showLogs: boolean
  showSettings: boolean

  setShowHistory: (v: boolean) => void
  setShowLogs: (v: boolean) => void
  setShowSettings: (v: boolean) => void
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  showHistory: true,
  showLogs: false,
  showSettings: false,

  setShowHistory: (v) => set({ showHistory: v }),
  setShowLogs: (v) => set({ showLogs: v }),
  setShowSettings: (v) => set({ showSettings: v }),
}))
