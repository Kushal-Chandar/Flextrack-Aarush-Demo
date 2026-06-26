import { useState, useEffect, useRef } from 'react'

const THRESHOLD = 30    // degrees
const DEBOUNCE = 200    // ms

export default function RepCounter({ angle }) {
  const [reps, setReps] = useState(0)
  const [phase, setPhase] = useState('RESTING')
  const aboveRef = useRef(null)
  const lastCrossRef = useRef(0)

  useEffect(() => {
    const isAbove = angle > THRESHOLD
    if (aboveRef.current === null) {
      aboveRef.current = isAbove
      return
    }
    if (isAbove === aboveRef.current) return

    const now = Date.now()
    if (now - lastCrossRef.current < DEBOUNCE) return

    aboveRef.current = isAbove
    lastCrossRef.current = now

    if (isAbove) {
      setPhase('FLEXING')
      setReps(r => r + 1)
    } else {
      setPhase('EXTENDING')
    }
  }, [angle])

  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>REPS</p>
      <p style={{ fontSize: 72, fontWeight: 900, lineHeight: 1, color: 'var(--accent)' }}>{reps}</p>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>{phase}</p>
    </div>
  )
}
