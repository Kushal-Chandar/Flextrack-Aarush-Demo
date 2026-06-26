import { memo } from 'react'

function pad(n) { return String(n).padStart(2, '0') }

function formatTime(ms) {
  const s = Math.floor(ms / 1000)
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

function NodeDot({ label, active }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: active ? '#e5e7eb' : '#6b7280' }}>
      <span style={{
        width: 7, height: 7, borderRadius: '50%',
        background: active ? '#22c55e' : '#374151',
        display: 'inline-block',
        boxShadow: active ? '0 0 6px #22c55e80' : 'none',
      }} />
      {label}
    </span>
  )
}

export default memo(function StatusBar({ mode, onToggle, sessionMs, connected }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      background: 'var(--surface)', borderRadius: 12, padding: '12px 20px',
      marginBottom: 16, borderBottom: '1px solid #252525',
    }}>
      <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)', flex: 1, letterSpacing: -0.5 }}>
        FlexTrack
      </span>

      <div style={{ display: 'flex', gap: 14 }}>
        <NodeDot label="TX1" active={connected.tx1} />
        <NodeDot label="TX2" active={connected.tx2} />
        <NodeDot label="RX"  active={connected.rx}  />
      </div>

      <span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--muted)', minWidth: 42, textAlign: 'center' }}>
        {formatTime(sessionMs)}
      </span>

      <button
        onClick={onToggle}
        style={{
          background: mode === 'sim' ? '#f97316' : '#22c55e',
          color: '#000', fontWeight: 800, fontSize: 11,
          border: 'none', borderRadius: 6, padding: '5px 12px',
          cursor: 'pointer', letterSpacing: 1,
        }}
      >
        {mode === 'sim' ? '● SIM' : '● LIVE'}
      </button>
    </div>
  )
})
