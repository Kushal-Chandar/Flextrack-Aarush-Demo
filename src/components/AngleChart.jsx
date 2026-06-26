import { useState, useEffect, useRef, memo } from 'react'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts'

const MAX_POINTS = 100   // 10s × 10Hz

export default memo(function AngleChart({ frame }) {
  const [data, setData] = useState([])
  const tickRef = useRef(0)

  useEffect(() => {
    if (!frame) return
    // Throttle Recharts to 10Hz (every 5th of 50Hz) — biggest perf win
    tickRef.current = (tickRef.current + 1) % 5
    if (tickRef.current !== 0) return
    setData(prev => {
      const next = [...prev, { t: frame.timestamp / 1000, angle: frame.angle }]
      return next.length > MAX_POINTS ? next.slice(-MAX_POINTS) : next
    })
  }, [frame])

  return (
    <div className="card">
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>ANGLE OVER TIME</p>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="t"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={v => `${v.toFixed(0)}s`}
            stroke="#333"
            tick={{ fontSize: 10, fill: '#6b7280' }}
          />
          <YAxis
            domain={[0, 180]}
            ticks={[0, 30, 90, 150, 180]}
            stroke="#333"
            tick={{ fontSize: 10, fill: '#6b7280' }}
            width={28}
          />
          <ReferenceLine y={30}  stroke="#22c55e" strokeDasharray="3 3" strokeOpacity={0.4} />
          <ReferenceLine y={90}  stroke="#f97316" strokeDasharray="3 3" strokeOpacity={0.4} />
          <Line
            type="monotone"
            dataKey="angle"
            stroke="#f97316"
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Tooltip
            contentStyle={{ background: '#111', border: '1px solid #333', fontSize: 11, borderRadius: 6 }}
            formatter={v => [`${v.toFixed(1)}°`, 'Angle']}
            labelFormatter={v => `t = ${Number(v).toFixed(1)}s`}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
})
