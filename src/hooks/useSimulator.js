import { useState, useEffect, useRef } from 'react'
import { quatFromY, gaussian } from '../utils/quatMath'

const TICK_MS = 20        // 50 Hz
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

  return { timestamp: t, angle, q_thigh, q_shank }
}

export function useSimulator() {
  const startRef = useRef(Date.now())
  const [state, setState] = useState(() => {
    const t = 0
    return { frame: makeFrame(t), sessionMs: 0 }
  })

  useEffect(() => {
    const id = setInterval(() => {
      const sessionMs = Date.now() - startRef.current
      setState({ frame: makeFrame(sessionMs), sessionMs })
    }, TICK_MS)
    return () => clearInterval(id)
  }, [])

  return state
}
