import { useState, useEffect, useRef } from 'react'

// ── Smoothing ────────────────────────────────────────────────────────────────
// EMA alpha: 0.0 = frozen, 1.0 = no smoothing. 0.35 = responsive with light smoothing.
const ALPHA = 0.35

function nlerpQuat(a, b, t) {
  // Linear interpolation of each component then renormalize (NLERP)
  const r = a.r + t * (b.r - a.r)
  const i = a.i + t * (b.i - a.i)
  const j = a.j + t * (b.j - a.j)
  const k = a.k + t * (b.k - a.k)
  const mag = Math.sqrt(r * r + i * i + j * j + k * k) || 1
  return { r: r / mag, i: i / mag, j: j / mag, k: k / mag }
}

// ── Frame parser ─────────────────────────────────────────────────────────────
function parseFrame(raw) {
  const d = JSON.parse(raw.trim())
  return {
    timestamp: d.t,
    angle:     d.a ?? null,
    q_thigh: { r: d.qt[0], i: d.qt[1], j: d.qt[2], k: d.qt[3] },
    q_shank: { r: d.qs[0], i: d.qs[1], j: d.qs[2], k: d.qs[3] },
  }
}

const DISCONNECT_GRACE_MS = 10_000  // show "lost" only after 10 s of errors

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useSSE(url) {
  const [frame, setFrame]         = useState(null)
  const [connected, setConnected] = useState(false)
  const esRef              = useRef(null)
  const disconnectTimerRef = useRef(null)
  const smoothRef          = useRef(null)   // last smoothed { q_thigh, q_shank }
  const pendingRef         = useRef(null)   // latest parsed frame waiting for rAF
  const rafRef             = useRef(null)   // rAF handle
  const unmountedRef       = useRef(false)

  useEffect(() => {
    if (!url) return
    unmountedRef.current = false
    smoothRef.current    = null

    function openSource() {
      const es = new EventSource(url)
      esRef.current = es

      es.onopen = () => {
        clearTimeout(disconnectTimerRef.current)
        disconnectTimerRef.current = null
        setConnected(true)
      }

      es.onerror = () => {
        if (unmountedRef.current) return

        // Start grace timer — cancelled if connection recovers in time
        if (!disconnectTimerRef.current) {
          disconnectTimerRef.current = setTimeout(() => {
            disconnectTimerRef.current = null
            setConnected(false)
          }, DISCONNECT_GRACE_MS)
        }

        // If EventSource gave up entirely, reopen manually
        if (es.readyState === EventSource.CLOSED) {
          es.close()
          setTimeout(openSource, 1500)
        }
      }

      es.onmessage = (e) => {
        try {
          const parsed = parseFrame(e.data)

          // Apply EMA smoothing to quaternions
          if (smoothRef.current) {
            parsed.q_thigh = nlerpQuat(smoothRef.current.q_thigh, parsed.q_thigh, ALPHA)
            parsed.q_shank = nlerpQuat(smoothRef.current.q_shank, parsed.q_shank, ALPHA)
          }
          smoothRef.current = { q_thigh: parsed.q_thigh, q_shank: parsed.q_shank }

          // Throttle React renders to display refresh rate (rAF)
          // Drop intermediate frames if they arrive faster than the browser can paint
          pendingRef.current = parsed
          if (!rafRef.current) {
            rafRef.current = requestAnimationFrame(() => {
              rafRef.current = null
              if (!unmountedRef.current && pendingRef.current) {
                setFrame(pendingRef.current)
                pendingRef.current = null
              }
            })
          }
        } catch (err) {
          console.warn('[SSE] malformed frame:', e.data, err)
        }
      }
    }

    openSource()

    return () => {
      unmountedRef.current = true
      clearTimeout(disconnectTimerRef.current)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      esRef.current?.close()
    }
  }, [url])

  return { frame, connected }
}
