import { memo } from 'react'

const CX = 100, CY = 92, R = 78

function arcColor(angle) {
  if (angle < 30) return '#22c55e'
  if (angle < 90) return '#f97316'
  return '#ef4444'
}

function needlePoint(angle) {
  const rad = ((180 - angle) * Math.PI) / 180
  return {
    x: CX + R * Math.cos(rad),
    y: CY - R * Math.sin(rad),
  }
}

function tick(angleDeg) {
  const rad = ((180 - angleDeg) * Math.PI) / 180
  return {
    x1: CX + (R - 9) * Math.cos(rad),
    y1: CY - (R - 9) * Math.sin(rad),
    x2: CX + (R + 3) * Math.cos(rad),
    y2: CY - (R + 3) * Math.sin(rad),
  }
}

export default memo(function AngleGauge({ angle }) {
  const needle = needlePoint(angle)
  const color  = arcColor(angle)

  // bgPath: sweep=1 (CW in SVG) = upper semicircle. sweep=0 = lower (wrong).
  // fillPath: sweep=1 + large-arc=0 = unambiguous small CW arc from left to needle.
  const bgPath   = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`
  const fillPath = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${needle.x.toFixed(2)} ${needle.y.toFixed(2)}`

  const t30  = tick(30)
  const t90  = tick(90)
  const t150 = tick(150)

  return (
    <div className="card" style={{ flex: 1, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <svg viewBox="0 0 200 112" width="100%">
        <path d={bgPath} fill="none" stroke="#2a2a2a" strokeWidth={14} strokeLinecap="butt" />
        {angle > 0.5 && (
          <path d={fillPath} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" />
        )}
        <line {...t30}  stroke="#22c55e" strokeWidth={2.5} />
        <line {...t90}  stroke="#f97316" strokeWidth={2.5} />
        <line {...t150} stroke="#ef4444" strokeWidth={2.5} />
        <circle cx={needle.x} cy={needle.y} r={7} fill={color} />
        <circle cx={needle.x} cy={needle.y} r={3} fill="#fff" />
        <text x={CX} y={CY + 4} textAnchor="middle" fontSize={34} fontWeight="900" fill="#fff">
          {Math.round(angle)}°
        </text>
        <text x={CX} y={CY + 20} textAnchor="middle" fontSize={9} fill="var(--muted)" letterSpacing={2}>
          KNEE FLEXION
        </text>
      </svg>
    </div>
  )
})
