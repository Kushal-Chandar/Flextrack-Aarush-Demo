import { useState, useEffect, useRef } from 'react'

// ── Smoothing ────────────────────────────────────────────────────────────────
// Time-constant-equivalent alpha for a ~60Hz (16.6ms) continuous render tick.
// (Old per-message smoothing used 0.35 at the ~50ms SSE cadence; running the
// same alpha 3x more often would converge almost instantly and smooth
// nothing, so this is scaled down to keep roughly the same ~115ms settle time.)
const ALPHA = 0.15

function nlerpQuat(a, b, t) {
  // Linear interpolation of each component then renormalize (NLERP)
  const r = a.r + t * (b.r - a.r)
  const i = a.i + t * (b.i - a.i)
  const j = a.j + t * (b.j - a.j)
  const k = a.k + t * (b.k - a.k)
  const mag = Math.sqrt(r * r + i * i + j * j + k * k) || 1
  return { r: r / mag, i: i / mag, j: j / mag, k: k / mag }
}

function lerp(a, b, t) {
  return a + t * (b - a)
}

// ── Frame parser ─────────────────────────────────────────────────────────────
function parseFrame(raw) {
  const d = JSON.parse(raw.trim())
  return {
    timestamp:  d.t,
    angle:      d.a ?? null,
    reps:       d.reps ?? 0,
    calibrated: !!d.cal,
    q_thigh: { r: d.qt[0], i: d.qt[1], j: d.qt[2], k: d.qt[3] },
    q_shank: { r: d.qs[0], i: d.qs[1], j: d.qs[2], k: d.qs[3] },
  }
}

const DISCONNECT_GRACE_MS = 10_000  // show "lost" only after 10 s of errors

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useSSE(url) {
  const [frame, setFrame]         = useState(null)
  const [connected, setConnected] = useState(false)
  const [msgRate, setMsgRate]     = useState(0)   // raw SSE messages/sec actually received
  const [errRate, setErrRate]     = useState(0)   // messages/sec that failed to parse
  const esRef              = useRef(null)
  const disconnectTimerRef = useRef(null)
  const targetRef          = useRef(null)   // latest raw parsed frame from the server
  const displayedRef       = useRef(null)   // current smoothed/eased values shown on screen
  const rafRef             = useRef(null)
  const unmountedRef       = useRef(false)
  const msgCountRef        = useRef(0)      // diagnostic: counts messages between 1s rate reports
  const errCountRef        = useRef(0)      // diagnostic: counts parse failures between 1s reports

  useEffect(() => {
    if (!url) return
    unmountedRef.current = false
    targetRef.current    = null
    displayedRef.current = null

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

        // Start grace timer — cancelled if connection recovers in time.
        // No manual reopen here: native EventSource already reconnects
        // in place on its own (that's what onerror + CONNECTING means).
        // A manual "if CLOSED, close+reopen" path used to live here, but
        // it could race the native retry and end up with two live
        // connections to /events at once — exactly what the on-screen sse
        // rate readout showed (~2x the server's actual send rate).
        if (!disconnectTimerRef.current) {
          disconnectTimerRef.current = setTimeout(() => {
            disconnectTimerRef.current = null
            setConnected(false)
          }, DISCONNECT_GRACE_MS)
        }
      }

      // Just records the latest known target — does NOT trigger a render.
      // Rendering is driven by the continuous rAF loop below, decoupled
      // from SSE arrival timing so network jitter/bursts (confirmed via
      // the on-screen msgRate readout fluctuating despite the ESP sending
      // on a steady schedule) don't show up as freeze-then-jump motion.
      es.onmessage = (e) => {
        msgCountRef.current++
        try {
          targetRef.current = parseFrame(e.data)
        } catch (err) {
          errCountRef.current++
          console.warn('[SSE] malformed frame:', e.data, err)
        }
      }
    }

    openSource()

    function renderTick() {
      const target = targetRef.current
      if (target) {
        if (!displayedRef.current) {
          displayedRef.current = target
        } else {
          const prev = displayedRef.current
          displayedRef.current = {
            ...target,
            q_thigh: nlerpQuat(prev.q_thigh, target.q_thigh, ALPHA),
            q_shank: nlerpQuat(prev.q_shank, target.q_shank, ALPHA),
            angle:   target.angle == null ? null : lerp(prev.angle ?? target.angle, target.angle, ALPHA),
          }
        }
        if (!unmountedRef.current) setFrame(displayedRef.current)
      }
      rafRef.current = requestAnimationFrame(renderTick)
    }
    rafRef.current = requestAnimationFrame(renderTick)

    const rateInterval = setInterval(() => {
      setMsgRate(msgCountRef.current)
      msgCountRef.current = 0
      setErrRate(errCountRef.current)
      errCountRef.current = 0
    }, 1000)

    return () => {
      unmountedRef.current = true
      clearTimeout(disconnectTimerRef.current)
      clearInterval(rateInterval)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      esRef.current?.close()
    }
  }, [url])

  return { frame, connected, msgRate, errRate }
}
