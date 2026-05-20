export type ConversationRole = 'user' | 'assistant'

export interface ConversationMessage {
  id: string
  role: ConversationRole
  content: string
  timestamp: number
}
