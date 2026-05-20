import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useAssistantStore } from '../store/assistantStore'
import type { ClientMessage } from '../types/websocket.types'
import { downsampleBuffer, floatTo16BitPCM, int16ToBase64, rmsLevel } from '../utils/audioUtils'

interface UseMicrophoneOptions {
  sessionId: string
  send: (msg: ClientMessage) => void
  sampleRate?: number
}

export function useMicrophone({
  sessionId,
  send,
  sampleRate = 16000,
}: UseMicrophoneOptions) {
  const setAudioLevel = useAssistantStore((s) => s.setAudioLevel)
  const isCapturing = useAssistantStore((s) => s.isCapturing)
  const setCapturing = useAssistantStore((s) => s.setCapturing)

  const isCapturingRef = useRef(false)

  const [permissionError, setPermissionError] = useState<string | null>(null)

  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const floatBufferRef = useRef<Float32Array[]>([])
  const bufferedSamplesRef = useRef(0)
  const lastLevelTsRef = useRef(0)

  const lastVoiceTsRef = useRef<number | null>(null)
  const captureStartedTsRef = useRef<number | null>(null)

  const minUtteranceSamples = useMemo(() => Math.round(sampleRate * 0.35), [sampleRate])
  const silenceStopMs = 800
  const vadThreshold = 0.02

  const start = useCallback(async () => {
    if (streamRef.current) return
    setPermissionError(null)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.85

      // ScriptProcessorNode is deprecated but still widely supported; used here for simplicity and low overhead.
      const processor = audioContext.createScriptProcessor(4096, 1, 1)

      source.connect(analyser)
      analyser.connect(processor)
      processor.connect(audioContext.destination)

      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0)

        const now = performance.now()
        if (now - lastLevelTsRef.current > 100) {
          lastLevelTsRef.current = now
          setAudioLevel(rmsLevel(input))
        }

        if (!isCapturingRef.current) return

        const level = rmsLevel(input)
        if (level >= vadThreshold) {
          lastVoiceTsRef.current = now
          if (!captureStartedTsRef.current) captureStartedTsRef.current = now
        }

        const down = downsampleBuffer(input, audioContext.sampleRate, sampleRate)
        floatBufferRef.current.push(down)
        bufferedSamplesRef.current += down.length

        const startedAt = captureStartedTsRef.current
        const lastVoiceAt = lastVoiceTsRef.current

        const hasEnough = bufferedSamplesRef.current >= minUtteranceSamples
        const isSilentLongEnough = !!lastVoiceAt && now - lastVoiceAt > silenceStopMs

        if (startedAt && hasEnough && isSilentLongEnough) {
          // Finalize utterance
          const total = bufferedSamplesRef.current
          const chunk = new Float32Array(total)
          let offset = 0
          for (const part of floatBufferRef.current) {
            chunk.set(part, offset)
            offset += part.length
          }

          // Reset capture buffers before sending
          floatBufferRef.current = []
          bufferedSamplesRef.current = 0
          lastVoiceTsRef.current = null
          captureStartedTsRef.current = null
          setCapturing(false)

          const pcm16 = floatTo16BitPCM(chunk)
          const b64 = int16ToBase64(pcm16)
          send({
            type: 'audio_utterance',
            session_id: sessionId,
            data: b64,
            sample_rate: sampleRate,
          })
        }
      }

      streamRef.current = stream
      audioContextRef.current = audioContext
      analyserRef.current = analyser
      sourceRef.current = source
      processorRef.current = processor
    } catch (err) {
      setPermissionError(err instanceof Error ? err.message : 'Microphone permission denied')
    }
  }, [sampleRate, send, sessionId, setAudioLevel, setPermissionError])

  const stop = useCallback(async () => {
    processorRef.current?.disconnect()
    analyserRef.current?.disconnect()
    sourceRef.current?.disconnect()

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
    }

    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => {})
    }

    streamRef.current = null
    audioContextRef.current = null
    analyserRef.current = null
    sourceRef.current = null
    processorRef.current = null
    floatBufferRef.current = []
    bufferedSamplesRef.current = 0
    lastVoiceTsRef.current = null
    captureStartedTsRef.current = null
    setCapturing(false)
    setAudioLevel(0)
  }, [setAudioLevel, setCapturing])

  const beginUtterance = useCallback(async () => {
    await start()
    // Reset buffers and mark capturing
    floatBufferRef.current = []
    bufferedSamplesRef.current = 0
    lastVoiceTsRef.current = null
    captureStartedTsRef.current = null
    setCapturing(true)
    send({ type: 'begin_listen', session_id: sessionId })
  }, [send, sessionId, setCapturing, start])

  useEffect(() => {
    isCapturingRef.current = isCapturing
  }, [isCapturing])

  useEffect(() => {
    return () => {
      stop()
    }
  }, [stop])

  return {
    analyser: analyserRef,
    permissionError,
    start,
    stop,
    beginUtterance,
  }
}
