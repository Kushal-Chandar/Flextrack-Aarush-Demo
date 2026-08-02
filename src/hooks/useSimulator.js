import { useState, useEffect, useRef } from 'react'
import { quatFromY, gaussian } from '../utils/quatMath'

const TICK_MS = 20        // 50 Hz — sim frame generation, only while sim mode is active
const TIMER_TICK_MS = 250 // session clock — cheap, always running regardless of mode
const CYCLE_MS = 2000     // squat cycle period
const NOISE_SIGMA = 1.5   // degrees
const SPIKE_PROB = 0.001  // per tick ≈ 1 spike per 20 s

function makeFrame(t) {
  const base = 60 + 60 * Math.sin((2 * Math.PI * t) / CYCLE_MS)
  const noise = gaussian() * NOISE_SIGMA
  const spike = Math.random() < SPIKE_PROB ? (Math.random() > 0.5 ? 8 : -8) : 0
  const angle = Math.max(0, Math.min(180, base + noise + spike))

  // Thigh pitches forward as angle increases; shank pitches back
  const q_thigh = quatFromY(-20 + angle / 2)
  const q_shank = quatFromY(-20 - angle / 2)

  return { timestamp: t, q_thigh, q_shank }
}

export function useSimulator(active = true) {
  const startRef = useRef(Date.now())
  const [frame, setFrame] = useState(() => makeFrame(0))
  const [sessionMs, setSessionMs] = useState(0)

  // Session clock: cheap, decoupled from frame generation, always runs so
  // the session timer keeps counting whether you're in sim or live mode.
  useEffect(() => {
    const id = setInterval(() => {
      setSessionMs(Date.now() - startRef.current)
    }, TIMER_TICK_MS)
    return () => clearInterval(id)
  }, [])

  // Fake-frame generation: only needed in sim mode. Without this gate the
  // 50Hz interval kept running (and re-rendering the whole app) even while
  // viewing live SSE data, competing with the real data and causing jank.
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      setFrame(makeFrame(Date.now() - startRef.current))
    }, TICK_MS)
    return () => clearInterval(id)
  }, [active])

  return { frame, sessionMs }
}
