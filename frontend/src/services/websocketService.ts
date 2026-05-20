import type { ClientMessage, ServerMessage } from '../types/websocket.types'

type Listener = (msg: ServerMessage) => void

class WebsocketService {
  private ws: WebSocket | null = null
  private listeners = new Set<Listener>()
  private url: string | null = null
  private reconnectTimer: number | null = null

  connect(url: string) {
    this.url = url
    this.cleanup()
    // Probe HTTP health endpoint before attempting WebSocket to catch reachability issues early.
    try {
      const healthUrl = url.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:').replace(/\/ws\/.+$/, '/health')
      fetch(healthUrl, { method: 'GET', cache: 'no-cache' }).catch((err) => {
        console.error('[websocketService] health probe failed', healthUrl, err)
        // send client-side diagnostic to backend logging endpoint (best-effort)
        try {
          fetch(healthUrl.replace('/health', '/client_log'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'health_probe_failed', url: healthUrl, error: String(err) }) }).catch(() => {})
        } catch {}
      })
    } catch (e) {
      console.error('[websocketService] health probe error', e)
    }

    const ws = new WebSocket(url)
    this.ws = ws
    ws.onopen = () => {
      console.info('[websocketService] ws open', url)
    }

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as ServerMessage
        this.listeners.forEach((l) => l(msg))
      } catch {
        // ignore
      }
    }

    ws.onclose = (ev) => {
      console.warn('[websocketService] ws closed', { url, code: ev.code, reason: ev.reason })
      this.ws = null
      if (this.url) {
        this.reconnectTimer = window.setTimeout(() => this.connect(this.url!), 750)
      }
    }

    ws.onerror = (ev) => {
      console.error('[websocketService] ws error', ev)
      // attempt to report client-side error to backend
      try {
        const healthUrl = url.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:').replace(/\/ws\/.+$/, '/client_log')
        fetch(healthUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'ws_error', url, error: String(ev) }) }).catch(() => {})
      } catch {}
    }
  }

  send(payload: ClientMessage) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    this.ws.send(JSON.stringify(payload))
  }

  onMessage(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  isOpen() {
    return this.ws?.readyState === WebSocket.OPEN
  }

  close() {
    this.url = null
    this.cleanup()
  }

  private cleanup() {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      try {
        this.ws.close()
      } catch {
        // ignore
      }
      this.ws = null
    }
  }
}

export const websocketService = new WebsocketService()
