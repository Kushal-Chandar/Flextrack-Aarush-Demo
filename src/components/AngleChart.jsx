import { useState, useEffect, useRef, useMemo, memo } from 'react'

const MAX_POINTS = 100   // 10s × 10Hz
const CX = 500, CY = 160
const xMin = 35
const xMax = 490
const yMin = 10
const yMax = 140
const plotWidth = xMax - xMin
const plotHeight = yMax - yMin

const y30 = yMax - (30 / 180) * plotHeight
const y90 = yMax - (90 / 180) * plotHeight

const SAMPLE_INTERVAL_MS = 100   // 10Hz chart sampling, independent of the source frame rate

export default memo(function AngleChart({ frame }) {
  const [data, setData] = useState([])
  const lastSampleRef = useRef(-Infinity)
  const svgRef = useRef(null)
  const [hoveredPoint, setHoveredPoint] = useState(null)
  const [hoverX, setHoverX] = useState(0)
  const [hoverY, setHoverY] = useState(0)

  useEffect(() => {
    if (!frame) return
    // Throttle by elapsed time, not frame count — the source rate (sim vs.
    // WS vs. SSE) has changed before and will again, but the chart should
    // always sample at ~10Hz regardless.
    if (frame.timestamp - lastSampleRef.current < SAMPLE_INTERVAL_MS) return
    lastSampleRef.current = frame.timestamp
    setData(prev => {
      const next = [...prev, { t: frame.timestamp / 1000, angle: frame.angle }]
      return next.length > MAX_POINTS ? next.slice(-MAX_POINTS) : next
    })
  }, [frame])

  const tMin = data.length > 0 ? data[0].t : 0
  const tMax = data.length > 0 ? data[data.length - 1].t : 10
  const tRange = tMax - tMin || 1

  // AngleChart re-renders on every incoming frame (its `frame` prop is a
  // new object each message, defeating memo()), but `data` itself only
  // changes every SAMPLE_INTERVAL_MS — memoize on `data` so the point-array
  // + path-string rebuild only happens when there's actually a new sample.
  const pathD = useMemo(() => {
    const points = data.map((d) => {
      const x = xMin + ((d.t - tMin) / tRange) * plotWidth
      const y = yMax - (d.angle / 180) * plotHeight
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    return points.length > 0 ? `M ${points.join(' L ')}` : ''
  }, [data, tMin, tRange])

  const handleMouseMove = (e) => {
    if (!data || data.length === 0 || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const clientX = e.clientX - rect.left
    const svgX = (clientX / rect.width) * CX

    if (svgX < xMin || svgX > xMax) {
      setHoveredPoint(null)
      return
    }

    let closestIndex = 0
    let minDiff = Infinity

    data.forEach((d, i) => {
      const x = xMin + ((d.t - tMin) / tRange) * plotWidth
      const diff = Math.abs(x - svgX)
      if (diff < minDiff) {
        minDiff = diff
        closestIndex = i
      }
    })

    const activeD = data[closestIndex]
    const activeX = xMin + ((activeD.t - tMin) / tRange) * plotWidth
    const activeY = yMax - (activeD.angle / 180) * plotHeight

    setHoveredPoint(activeD)
    setHoverX(activeX)
    setHoverY(activeY)
  }

  const handleMouseLeave = () => {
    setHoveredPoint(null)
  }

  // Generate middle tick
  const tMid = tMin + tRange / 2

  return (
    <div className="card">
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>ANGLE OVER TIME</p>
      <div style={{ position: 'relative', width: '100%', height: 160 }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CX} ${CY}`}
          width="100%"
          height="100%"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{ overflow: 'visible', cursor: 'crosshair' }}
        >
          {/* Y Axis Gridlines & Labels */}
          {[0, 30, 90, 150, 180].map((val) => {
            const y = yMax - (val / 180) * plotHeight
            return (
              <g key={val}>
                <line
                  x1={xMin}
                  y1={y}
                  x2={xMax}
                  y2={y}
                  stroke="#222"
                  strokeWidth={1}
                />
                <text
                  x={xMin - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize={10}
                  fill="#6b7280"
                  fontFamily="sans-serif"
                >
                  {val}°
                </text>
              </g>
            )
          })}

          {/* Reference Lines */}
          <line
            x1={xMin}
            y1={y30}
            x2={xMax}
            y2={y30}
            stroke="#22c55e"
            strokeDasharray="3,3"
            strokeOpacity={0.4}
            strokeWidth={1.5}
          />
          <line
            x1={xMin}
            y1={y90}
            x2={xMax}
            y2={y90}
            stroke="#f97316"
            strokeDasharray="3,3"
            strokeOpacity={0.4}
            strokeWidth={1.5}
          />

          {/* X Axis */}
          <line x1={xMin} y1={yMax} x2={xMax} y2={yMax} stroke="#333" strokeWidth={1} />
          
          {/* X Axis Labels */}
          {data.length > 0 && (
            <>
              <text x={xMin} y={yMax + 14} textAnchor="start" fontSize={10} fill="#6b7280">{tMin.toFixed(0)}s</text>
              <text x={xMin + plotWidth / 2} y={yMax + 14} textAnchor="middle" fontSize={10} fill="#6b7280">{tMid.toFixed(0)}s</text>
              <text x={xMax} y={yMax + 14} textAnchor="end" fontSize={10} fill="#6b7280">{tMax.toFixed(0)}s</text>
            </>
          )}

          {/* Sparkline Path */}
          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke="#f97316"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover state vertical indicator line and highlight dot */}
          {hoveredPoint && (
            <>
              <line
                x1={hoverX}
                y1={yMin}
                x2={hoverX}
                y2={yMax}
                stroke="#4b5563"
                strokeWidth={1}
                strokeDasharray="2,2"
              />
              <circle
                cx={hoverX}
                cy={hoverY}
                r={4}
                fill="#f97316"
                stroke="#1a1a1a"
                strokeWidth={1.5}
              />
            </>
          )}
        </svg>

        {/* Custom Tooltip Card absolute overlay */}
        {hoveredPoint && (
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: hoverX > CX / 2 ? `${(hoverX / CX) * 100 - 24}%` : `${(hoverX / CX) * 100 + 4}%`,
              transform: hoverX > CX / 2 ? 'translateX(-100%)' : 'none',
              background: '#111',
              border: '1px solid #333',
              borderRadius: 6,
              padding: '6px 10px',
              pointerEvents: 'none',
              zIndex: 100,
              boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ fontSize: 9, color: 'var(--muted)', marginBottom: 2 }}>
              t = {hoveredPoint.t.toFixed(1)}s
            </div>
            <div style={{ fontSize: 11, fontWeight: 'bold', color: '#fff' }}>
              Angle: {hoveredPoint.angle.toFixed(1)}°
            </div>
          </div>
        )}
      </div>
    </div>
  )
})
