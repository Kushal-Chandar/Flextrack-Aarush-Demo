import { useState, useCallback } from 'react'
import './theme.css'
import { useSimulator } from './hooks/useSimulator'
import { useWebSocket }  from './hooks/useWebSocket'
import { pitchDeg, quatConjugate, quatMultiply } from './utils/quatMath'
import StatusBar    from './components/StatusBar'
import LegModel     from './components/LegModel'
import AngleGauge   from './components/AngleGauge'
import RepCounter   from './components/RepCounter'
import AngleChart   from './components/AngleChart'
import IMURawPanel  from './components/IMURawPanel'

// Hardcoded to the S3 receiver's fixed SoftAP IP rather than
// mDNS — mDNS resolution is unreliable on Android/some browsers, and this
// dashboard only ever runs on the S3's own hotspot when live
const WS_URL = 'ws://192.168.4.1/ws'
const SIM_CONNECTED = { tx1: true, tx2: true, rx: true }

export default function App() {
  const [mode, setMode] = useState('sim')
  const [resetKey, setResetKey] = useState(0)
  const { frame: simFrame, sessionMs } = useSimulator()
  const { frame: wsFrame, connected: wsConnected } = useWebSocket(
    mode === 'live' ? WS_URL : null
  )

  const defaultFrame = {
    timestamp: 0,
    q_thigh: { i: 0, j: 0, k: 0, r: 1 },
    q_shank: { i: 0, j: 0, k: 0, r: 1 },
    angle: 0
  }
  const rawFrame = mode === 'live' ? (wsFrame || defaultFrame) : simFrame

  // Knee angle = prefer pre-computed angle from ESP payload, fallback to calculating it
  let angle = 0
  if (rawFrame.angle !== undefined && rawFrame.angle !== null) {
    angle = rawFrame.angle
  } else {
    const q_thigh_inv = quatConjugate(rawFrame.q_thigh)
    const q_rel = quatMultiply(q_thigh_inv, rawFrame.q_shank)
    angle = Math.abs(pitchDeg(q_rel))
  }

  const activeFrame = { ...rawFrame, angle }
  const liveConnected = { tx1: wsConnected, tx2: wsConnected, rx: wsConnected }

  const handleToggle = useCallback(() => setMode(m => m === 'sim' ? 'live' : 'sim'), [])
  const handleReset = useCallback(() => setResetKey(k => k + 1), [])

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
      `}</style>

      <StatusBar
        mode={mode}
        onToggle={handleToggle}
        onReset={handleReset}
        sessionMs={sessionMs}
      />

      <div className="top-row">
        <LegModel q_thigh={activeFrame.q_thigh} q_shank={activeFrame.q_shank} />
        <AngleGauge angle={activeFrame.angle} />
        <RepCounter angle={activeFrame.angle} key={`${mode}-${resetKey}`} />
      </div>

      <div style={{ marginBottom: 14 }}>
        <AngleChart frame={activeFrame} key={`${mode}-${resetKey}`} />
      </div>

      <div className="imu-row">
        <IMURawPanel label="THIGH" q={activeFrame.q_thigh} />
        <IMURawPanel label="SHANK" q={activeFrame.q_shank} />
      </div>

      {mode === 'live' && !wsConnected && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 15, 15, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 1000,
          padding: 20,
          textAlign: 'center',
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid #333',
            borderRadius: 16,
            padding: 32,
            maxWidth: 400,
            width: '100%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
          }}>
            <div style={{
              width: 56, height: 56,
              borderRadius: '50%',
              background: '#ef444420',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
              animation: 'pulse 2s infinite'
            }}>
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#ef4444' }} />
            </div>
            <h3 style={{ fontSize: 20, marginBottom: 8, fontWeight: 700 }}>Connection Lost</h3>
            <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 24, lineHeight: 1.5 }}>
              Attempting to reconnect to the receiver at <strong style={{ color: '#fff' }}>192.168.4.1</strong>...<br/>
              Please make sure your device is connected to the FlexTrack Wi-Fi hotspot.
            </p>
            <button
              onClick={() => setMode('sim')}
              style={{
                width: '100%',
                background: '#374151',
                color: '#fff',
                fontWeight: 700,
                fontSize: 14,
                border: 'none',
                borderRadius: 8,
                padding: '12px 24px',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => e.target.style.background = '#4b5563'}
              onMouseLeave={(e) => e.target.style.background = '#374151'}
            >
              Switch to Simulator Mode
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
