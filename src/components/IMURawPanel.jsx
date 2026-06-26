function Qval({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
      <span style={{ color: 'var(--muted)', fontSize: 12 }}>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 13 }}>{value.toFixed(4)}</span>
    </div>
  )
}

export default function IMURawPanel({ label, q }) {
  return (
    <div className="card">
      <p style={{ fontSize: 11, color: 'var(--accent)', marginBottom: 8 }}>{label}</p>
      <Qval label="i" value={q.i} />
      <Qval label="j" value={q.j} />
      <Qval label="k" value={q.k} />
      <Qval label="r" value={q.r} />
    </div>
  )
}
