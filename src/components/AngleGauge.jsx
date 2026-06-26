const CX = 100, CY = 100, R = 80
const START = { x: CX - R, y: CY }   // left  = 0°
const END   = { x: CX + R, y: CY }   // right = 180°

function arcColor(angle) {
  if (angle < 30)  return '#22c55e'
  if (angle < 90)  return '#f97316'
  return '#ef4444'
}

function needlePoint(angle) {
  const rad = ((180 - angle) * Math.PI) / 180
  return {
    x: CX + R * Math.cos(rad),
    y: CY - R * Math.sin(rad),
  }
}

export default function AngleGauge({ angle }) {
  const needle = needlePoint(angle)
  const largeArc = angle > 90 ? 1 : 0
  // arc from left (0°) counterclockwise in SVG = upward through top
  const fillPath = `M ${START.x} ${START.y} A ${R} ${R} 0 ${largeArc} 0 ${needle.x.toFixed(2)} ${needle.y.toFixed(2)}`
  const bgPath   = `M ${START.x} ${START.y} A ${R} ${R} 0 1 0 ${END.x} ${END.y}`

  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <svg viewBox="0 0 200 110" width="100%" style={{ maxWidth: 260 }}>
        {/* background track */}
        <path d={bgPath} fill="none" stroke="#333" strokeWidth={10} strokeLinecap="round" />
        {/* filled arc */}
        {angle > 0 && (
          <path d={fillPath} fill="none" stroke={arcColor(angle)} strokeWidth={10} strokeLinecap="round" />
        )}
        {/* needle dot */}
        <circle cx={needle.x} cy={needle.y} r={6} fill={arcColor(angle)} />
        {/* center label */}
        <text x={CX} y={CY + 8} textAnchor="middle" fontSize={28} fontWeight="bold" fill="#fff">
          {Math.round(angle)}°
        </text>
        <text x={CX} y={CY + 24} textAnchor="middle" fontSize={10} fill="var(--muted)">
          KNEE FLEXION
        </text>
      </svg>
    </div>
  )
}
