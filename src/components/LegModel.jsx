import { memo } from 'react'
import { pitchDeg } from '../utils/quatMath'

const HIP = { x: 100, y: 25 }
const THIGH_LEN = 115
const SHANK_LEN = 105

function segmentEnd(origin, lengthPx, pitchDegVal) {
  const rad = (pitchDegVal * Math.PI) / 180
  return {
    x: origin.x + lengthPx * Math.sin(rad),
    y: origin.y + lengthPx * Math.cos(rad),
  }
}

export default memo(function LegModel({ q_thigh, q_shank }) {
  const thighPitch = pitchDeg(q_thigh)
  const shankPitch = pitchDeg(q_shank)

  const knee  = segmentEnd(HIP, THIGH_LEN, thighPitch)
  const ankle = segmentEnd(knee, SHANK_LEN, shankPitch)

  return (
    <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8, alignSelf: 'flex-start' }}>LEG MODEL</p>
      <svg viewBox="0 0 200 260" width="100%" style={{ maxWidth: 175 }}>
        {/* shadow/glow effect behind segments */}
        <line
          x1={HIP.x} y1={HIP.y}
          x2={knee.x.toFixed(1)} y2={knee.y.toFixed(1)}
          stroke="#f9731620" strokeWidth={22} strokeLinecap="round"
        />
        <line
          x1={knee.x.toFixed(1)} y1={knee.y.toFixed(1)}
          x2={ankle.x.toFixed(1)} y2={ankle.y.toFixed(1)}
          stroke="#f9731620" strokeWidth={18} strokeLinecap="round"
        />
        {/* Thigh segment */}
        <line
          x1={HIP.x} y1={HIP.y}
          x2={knee.x.toFixed(1)} y2={knee.y.toFixed(1)}
          stroke="#f97316" strokeWidth={13} strokeLinecap="round"
        />
        {/* Shank segment */}
        <line
          x1={knee.x.toFixed(1)} y1={knee.y.toFixed(1)}
          x2={ankle.x.toFixed(1)} y2={ankle.y.toFixed(1)}
          stroke="#fb923c" strokeWidth={10} strokeLinecap="round"
        />
        {/* Joints */}
        <circle cx={HIP.x} cy={HIP.y} r={8} fill="#1a1a1a" stroke="#f97316" strokeWidth={2.5} />
        <circle cx={knee.x.toFixed(1)} cy={knee.y.toFixed(1)} r={8} fill="#1a1a1a" stroke="#f97316" strokeWidth={2.5} />
        <circle cx={ankle.x.toFixed(1)} cy={ankle.y.toFixed(1)} r={5} fill="#1a1a1a" stroke="#6b7280" strokeWidth={2} />
        {/* Labels */}
        <text x={HIP.x + 13} y={HIP.y + 4} fontSize={9} fill="var(--muted)">HIP</text>
        <text x={knee.x + 13} y={knee.y + 4} fontSize={9} fill="var(--muted)">KNEE</text>
        <text x={ankle.x + 10} y={ankle.y + 4} fontSize={9} fill="var(--muted)">ANKLE</text>
      </svg>
    </div>
  )
})
