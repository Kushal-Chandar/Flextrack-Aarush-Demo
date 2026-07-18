import { useState, useEffect, useRef } from 'react'

function parseFrame(raw) {
  const d = JSON.parse(raw)
  return {
    timestamp: d.t,
    angle:     d.a,
    q_thigh: { i: d.qt[0], j: d.qt[1], k: d.qt[2], r: d.qt[3] },
    q_shank: { i: d.qs[0], j: d.qs[1], k: d.qs[2], r: d.qs[3] },
  }
}

const RECONNECT_DELAY_MS = 1500

export function useWebSocket(url) {
  const [frame, setFrame] = useState(null)
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)
  const retryTimerRef = useRef(null)
  const unmountedRef = useRef(false)

  useEffect(() => {
    if (!url) return
    unmountedRef.current = false

    function connect() {
      const ws = new WebSocket(url)
      wsRef.current = ws
      ws.onopen  = () => setConnected(true)
      ws.onerror = () => ws.close()
      ws.onclose = () => {
        setConnected(false)
        // Auto-reconnect: without this, any drop (WiFi hiccup, phone sleep,
        // backgrounded tab) leaves the socket dead forever.
        // silently keeps rendering simulated data with no way back short of
        // toggling the mode switch off and on.
        if (!unmountedRef.current) {
          retryTimerRef.current = setTimeout(connect, RECONNECT_DELAY_MS)
        }
      }
      ws.onmessage = (e) => {
        try { setFrame(parseFrame(e.data)) }
        catch { /* malformed frame — skip */ }
      }
    }

    connect()

    return () => {
      unmountedRef.current = true
      clearTimeout(retryTimerRef.current)
      wsRef.current?.close()
    }
  }, [url])

  return { frame, connected }
}
