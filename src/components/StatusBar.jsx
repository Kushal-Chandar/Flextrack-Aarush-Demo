import { memo } from 'react'

function pad(n) { return String(n).padStart(2, '0') }

function formatTime(ms) {
  const s = Math.floor(ms / 1000)
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

export default memo(function StatusBar({ mode, onToggle, onReset, sessionMs }) {
  return (
    <div className="status-bar">
      <span className="logo">
        FlexTrack
      </span>

      <div className="status-bar-controls">
        <span className="timer">
          {formatTime(sessionMs)}
        </span>

        <button
          onClick={onReset}
          className="btn-reset"
          onMouseEnter={(e) => {
            e.target.style.borderColor = 'var(--accent)'
            e.target.style.color = 'var(--accent)'
          }}
          onMouseLeave={(e) => {
            e.target.style.borderColor = '#333'
            e.target.style.color = '#fff'
          }}
        >
          RESET
        </button>

        <button
          onClick={onToggle}
          style={{
            background: mode === 'sim' ? '#f97316' : '#22c55e',
          }}
          className="btn-mode"
        >
          {mode === 'sim' ? '● SIM' : '● LIVE'}
        </button>
      </div>
    </div>
  )
})
