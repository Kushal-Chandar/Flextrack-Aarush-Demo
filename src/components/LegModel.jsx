import { pitchDeg } from '../utils/quatMath'

const HIP = { x: 100, y: 40 }
const THIGH_LEN = 110
const SHANK_LEN = 100

function segmentEnd(origin, lengthPx, pitchDegVal) {
  const rad = (pitchDegVal * Math.PI) / 180
  return {
    x: origin.x + lengthPx * Math.sin(rad),
    y: origin.y + lengthPx * Math.cos(rad),
  }
}

export default function LegModel({ q_thigh, q_shank }) {
  const thighPitch = pitchDeg(q_thigh)
  const shankPitch = pitchDeg(q_shank)

  const knee = segmentEnd(HIP, THIGH_LEN, thighPitch)
  const ankle = segmentEnd(knee, SHANK_LEN, shankPitch)

  const joint = { r: 7, fill: '#f97316' }

  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>LEG MODEL</p>
      <svg viewBox="0 0 200 280" width="100%" style={{ maxWidth: 180 }}>
        {/* Thigh segment */}
        <line
          x1={HIP.x} y1={HIP.y}
          x2={knee.x.toFixed(1)} y2={knee.y.toFixed(1)}
          stroke="#f97316" strokeWidth={14} strokeLinecap="round"
        />
        {/* Shank segment */}
        <line
          x1={knee.x.toFixed(1)} y1={knee.y.toFixed(1)}
          x2={ankle.x.toFixed(1)} y2={ankle.y.toFixed(1)}
          stroke="#fb923c" strokeWidth={11} strokeLinecap="round"
        />
        {/* Joints */}
        <circle cx={HIP.x} cy={HIP.y} r={joint.r} fill={joint.fill} />
        <circle cx={knee.x.toFixed(1)} cy={knee.y.toFixed(1)} r={joint.r} fill={joint.fill} />
        <circle cx={ankle.x.toFixed(1)} cy={ankle.y.toFixed(1)} r={5} fill="#6b7280" />
        {/* Labels */}
        <text x={HIP.x + 12} y={HIP.y + 4} fontSize={9} fill="var(--muted)">HIP</text>
        <text x={knee.x + 10} y={knee.y + 4} fontSize={9} fill="var(--muted)">KNEE</text>
        <text x={ankle.x + 10} y={ankle.y + 4} fontSize={9} fill="var(--muted)">ANKLE</text>
      </svg>
    </div>
  )
}
