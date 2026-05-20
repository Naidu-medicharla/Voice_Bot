import { create } from 'zustand'

import type { ConversationMessage, ConversationRole } from '../types/conversation.types'

interface ConversationStore {
  messages: ConversationMessage[]
  addMessage: (role: ConversationRole, content: string) => string
  updateMessage: (id: string, content: string) => void
  clear: () => void
}

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)

export const useConversationStore = create<ConversationStore>((set, get) => ({
  messages: [],

  addMessage: (role, content) => {
    const id = uid()
    const msg: ConversationMessage = {
      id,
      role,
      content,
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
    return id
  },

  updateMessage: (id, content) => {
    const { messages } = get()
    const idx = messages.findIndex((m) => m.id === id)
    if (idx < 0) return
    const next = messages.slice()
    next[idx] = { ...next[idx], content }
    set({ messages: next })
  },

  clear: () => set({ messages: [] }),
}))
