import { useState, useEffect, useRef, memo } from 'react'

const THRESHOLD = 30    // degrees
const DEBOUNCE = 200    // ms

export default memo(function RepCounter({ angle }) {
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

  const phaseColor = phase === 'FLEXING' ? '#f97316' : phase === 'EXTENDING' ? '#6b7280' : '#374151'

  return (
    <div className="card" style={{ flex: 1, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4, letterSpacing: 1 }}>REPS</p>
      <p style={{ fontSize: 80, fontWeight: 900, lineHeight: 1, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
        {reps}
      </p>
      <p style={{ fontSize: 12, color: phaseColor, marginTop: 10, letterSpacing: 2, fontWeight: 600 }}>
        {phase}
      </p>
    </div>
  )
})
