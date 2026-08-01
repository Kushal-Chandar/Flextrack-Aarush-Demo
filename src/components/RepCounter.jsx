import { useState, useEffect, useRef, memo } from 'react'

// Knee angle goes from 180° (straight) down to ~90° (fully bent).
// A rep = leg goes below BENT threshold then comes back above STRAIGHT threshold.
// Hysteresis between the two thresholds prevents double-counting at the turnaround.
const BENT_THRESHOLD     = 120  // angle must DROP below this to start a rep
const STRAIGHT_THRESHOLD = 155  // angle must RISE above this to complete a rep
const DEBOUNCE_MS        = 300  // ignore crossings faster than this

export default memo(function RepCounter({ angle }) {
  const [reps, setReps] = useState(0)
  const [phase, setPhase] = useState('WAITING')
  const phaseRef       = useRef('WAITING')   // 'WAITING' | 'BENT'
  const lastCrossRef   = useRef(0)

  useEffect(() => {
    const now = Date.now()
    if (now - lastCrossRef.current < DEBOUNCE_MS) return

    if (phaseRef.current === 'WAITING' && angle < BENT_THRESHOLD) {
      // Leg has bent enough — start counting this rep
      phaseRef.current = 'BENT'
      lastCrossRef.current = now
      setPhase('FLEXING')
    } else if (phaseRef.current === 'BENT' && angle > STRAIGHT_THRESHOLD) {
      // Leg has straightened back — rep complete
      phaseRef.current = 'WAITING'
      lastCrossRef.current = now
      setReps(r => r + 1)
      setPhase('EXTENDING')
    }
  }, [angle])

  const phaseColor = phase === 'FLEXING'   ? '#f97316'
                   : phase === 'EXTENDING' ? '#22c55e'
                   : '#374151'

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

