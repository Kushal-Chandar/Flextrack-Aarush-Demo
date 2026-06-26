import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'

const MAX_POINTS = 500   // 10 s × 50 Hz

export default function AngleChart({ frame }) {
  const [data, setData] = useState([])

  useEffect(() => {
    if (!frame) return
    setData(prev => {
      const next = [...prev, { t: (frame.timestamp / 1000).toFixed(2), angle: frame.angle }]
      return next.length > MAX_POINTS ? next.slice(-MAX_POINTS) : next
    })
  }, [frame])

  return (
    <div className="card">
      <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>ANGLE OVER TIME</p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data}>
          <XAxis
            dataKey="t"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={v => `${Number(v).toFixed(0)}s`}
            stroke="#6b7280"
            tick={{ fontSize: 10 }}
          />
          <YAxis domain={[0, 180]} stroke="#6b7280" tick={{ fontSize: 10 }} width={30} />
          <Line
            type="monotone"
            dataKey="angle"
            stroke="#f97316"
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Tooltip
            contentStyle={{ background: '#1a1a1a', border: 'none', fontSize: 11 }}
            formatter={v => [`${Number(v).toFixed(1)}°`, 'Angle']}
            labelFormatter={v => `t = ${v}s`}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
