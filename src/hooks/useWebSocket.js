import { useState, useEffect, useRef } from 'react'

function parseFrame(raw) {
  const d = JSON.parse(raw.trim())
  return {
    timestamp: d.t,
    angle:     d.a ?? null,
    q_thigh: { r: d.qt[0], i: d.qt[1], j: d.qt[2], k: d.qt[3] },
    q_shank: { r: d.qs[0], i: d.qs[1], j: d.qs[2], k: d.qs[3] },
  }
}

const RECONNECT_DELAY_MS  = 1500
const DISCONNECT_GRACE_MS = 10_000   // wait 10 s before declaring "lost"

export function useWebSocket(url) {
  const [frame, setFrame]         = useState(null)
  const [connected, setConnected] = useState(false)
  const wsRef              = useRef(null)
  const retryTimerRef      = useRef(null)
  const disconnectTimerRef = useRef(null)   // grace-period timer
  const unmountedRef       = useRef(false)

  useEffect(() => {
    if (!url) return
    unmountedRef.current = false

    function connect() {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        // Cancel any pending "connection lost" grace timer
        clearTimeout(disconnectTimerRef.current)
        disconnectTimerRef.current = null
        setConnected(true)
      }

      ws.onerror = () => ws.close()

      ws.onclose = () => {
        if (!unmountedRef.current) {
          // Only show "connection lost" after the grace period expires.
          // If the socket reconnects within 10 s we cancel this timer.
          if (!disconnectTimerRef.current) {
            disconnectTimerRef.current = setTimeout(() => {
              disconnectTimerRef.current = null
              setConnected(false)
            }, DISCONNECT_GRACE_MS)
          }

          // Keep trying to reconnect in the background regardless
          retryTimerRef.current = setTimeout(connect, RECONNECT_DELAY_MS)
        }
      }

      ws.onmessage = (e) => {
        try {
          setFrame(parseFrame(e.data))
        } catch (err) {
          console.warn('[WS] malformed frame:', e.data, err)
        }
      }
    }

    connect()

    return () => {
      unmountedRef.current = true
      clearTimeout(retryTimerRef.current)
      clearTimeout(disconnectTimerRef.current)
      wsRef.current?.close()
    }
  }, [url])

  return { frame, connected }
}
