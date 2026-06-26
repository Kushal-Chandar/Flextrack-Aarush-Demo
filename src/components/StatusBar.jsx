function pad(n) { return String(n).padStart(2, '0') }

function formatTime(ms) {
  const s = Math.floor(ms / 1000)
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

function NodeDot({ label, active }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
      <span style={{
        width: 8, height: 8, borderRadius: '50%',
        background: active ? '#22c55e' : '#ef4444',
        display: 'inline-block',
      }} />
      {label}
    </span>
  )
}

export default function StatusBar({ mode, onToggle, sessionMs, connected }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      background: 'var(--surface)', borderRadius: 12, padding: '10px 16px',
      marginBottom: 16,
    }}>
      <span style={{ fontWeight: 700, fontSize: 18, color: 'var(--accent)', flex: 1 }}>
        FlexTrack
      </span>

      <NodeDot label="TX1" active={connected.tx1} />
      <NodeDot label="TX2" active={connected.tx2} />
      <NodeDot label="RX"  active={connected.rx}  />

      <span style={{ fontFamily: 'monospace', fontSize: 14, color: 'var(--muted)' }}>
        {formatTime(sessionMs)}
      </span>

      <button
        onClick={onToggle}
        style={{
          background: mode === 'sim' ? '#f97316' : '#22c55e',
          color: '#000', fontWeight: 700, fontSize: 12,
          border: 'none', borderRadius: 6, padding: '4px 10px', cursor: 'pointer',
        }}
      >
        {mode === 'sim' ? '● SIM' : '● LIVE'}
      </button>
    </div>
  )
}
