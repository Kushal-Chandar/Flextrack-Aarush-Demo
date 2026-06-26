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

export function useWebSocket(url) {
  const [frame, setFrame] = useState(null)
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)

  useEffect(() => {
    if (!url) return
    const ws = new WebSocket(url)
    wsRef.current = ws
    ws.onopen    = () => setConnected(true)
    ws.onclose   = () => setConnected(false)
    ws.onerror   = () => setConnected(false)
    ws.onmessage = (e) => {
      try { setFrame(parseFrame(e.data)) }
      catch { /* malformed frame — skip */ }
    }
    return () => ws.close()
  }, [url])

  return { frame, connected }
}
