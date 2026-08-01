import { memo } from 'react'

function pad(n) { return String(n).padStart(2, '0') }

function formatTime(ms) {
  const s = Math.floor(ms / 1000)
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

export default memo(function StatusBar({ mode, onToggle, onReset, onCalibrate, isCalibrated, sessionMs }) {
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

        {mode === 'live' && (
          <button
            onClick={onCalibrate}
            title="Stand with leg fully straight, then press to zero the angle"
            style={{
              background: isCalibrated ? '#16a34a' : '#1d4ed8',
              color: '#fff',
              fontWeight: 700,
              fontSize: 12,
              border: 'none',
              borderRadius: 8,
              padding: '7px 14px',
              cursor: 'pointer',
              letterSpacing: '0.05em',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'background 0.2s, transform 0.1s',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            onMouseDown={(e)  => e.currentTarget.style.transform = 'scale(0.97)'}
            onMouseUp={(e)    => e.currentTarget.style.transform = 'scale(1.05)'}
          >
            {isCalibrated
              ? <><span style={{ fontSize: 14 }}>✓</span> CALIBRATED</>
              : <><span style={{ fontSize: 14 }}>⊕</span> CALIBRATE</>
            }
          </button>
        )}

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
