import type { AssistantState } from './assistant.types'

export type ClientMessage =
  | {
      type: 'begin_listen'
      session_id: string
    }
  | {
      type: 'audio_utterance'
      session_id: string
      data: string
      sample_rate: number
    }

export type ServerMessage =
  | { type: 'state_update'; state: AssistantState; online?: boolean }
  | { type: 'transcript'; text: string }
  | { type: 'llm_token'; token: string; is_final: boolean }
  | { type: 'tts_audio'; data: string; is_final: boolean }
  | { type: 'log'; level: 'info' | 'warning' | 'error'; message: string }
