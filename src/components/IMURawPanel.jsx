import { memo } from 'react'

function Qval({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
      <span style={{ color: 'var(--muted)', fontSize: 11, letterSpacing: 1 }}>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#e5e7eb' }}>{value.toFixed(4)}</span>
    </div>
  )
}

export default memo(function IMURawPanel({ label, q }) {
  return (
    <div className="card">
      <p style={{ fontSize: 10, color: 'var(--accent)', marginBottom: 10, letterSpacing: 2, fontWeight: 700 }}>{label}</p>
      <Qval label="i" value={q.i} />
      <Qval label="j" value={q.j} />
      <Qval label="k" value={q.k} />
      <Qval label="r" value={q.r} />
    </div>
  )
})
