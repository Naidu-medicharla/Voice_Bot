import type { AssistantState } from '../../types/assistant.types'
import type { MutableRefObject } from 'react'
import WaveformVisualizer from './WaveformVisualizer'

// Kept as a dedicated component per spec; rendering is handled by WaveformVisualizer based on state.
export default function FrequencyBars({ analyserRef, state }: { analyserRef: MutableRefObject<AnalyserNode | null>; state: AssistantState }) {
  return <WaveformVisualizer analyserRef={analyserRef} state={state} />
}
