import { useState, useCallback, useRef } from 'react'
import './theme.css'
import { useSimulator } from './hooks/useSimulator'

import { useSSE } from './hooks/useSSE'
import { totalAngleDeg, quatConjugate, quatMultiply } from './utils/quatMath'
import StatusBar    from './components/StatusBar'
import LegModel     from './components/LegModel'
import AngleGauge   from './components/AngleGauge'
import RepCounter   from './components/RepCounter'
import AngleChart   from './components/AngleChart'
import IMURawPanel  from './components/IMURawPanel'

// Hardcoded to the S3 receiver's fixed SoftAP IP rather than
// mDNS — mDNS resolution is unreliable on Android/some browsers, and this
// dashboard only ever runs on the S3's own hotspot when live
const SSE_URL = 'http://192.168.4.1/events'

export default function App() {
  const [mode, setMode]       = useState('sim')
  const [resetKey, setResetKey] = useState(0)
  const calibRef              = useRef(null)   // { q_thigh_inv, q_shank } captured at calibration
  const [isCalibrated, setIsCalibrated] = useState(false)

  const { frame: simFrame, sessionMs } = useSimulator()
  const { frame: wsFrame, connected: wsConnected } = useSSE(
    mode === 'live' ? SSE_URL : null
  )

  const defaultFrame = {
    timestamp: 0,
    q_thigh: { i: 0, j: 0, k: 0, r: 1 },
    q_shank: { i: 0, j: 0, k: 0, r: 1 },
    angle: 0
  }
  const rawFrame = mode === 'live' ? (wsFrame || defaultFrame) : simFrame

  // ── Knee angle computation ──────────────────────────────────────────────────────
  //
  // q_rel = q_thigh* ⊗ q_shank  (shank orientation relative to thigh)
  //
  // Calibrated:
  //   q_corrected = q_ref* ⊗ q_rel        (Δ from straight position)
  //   flexion = totalAngleDeg(q_corrected) (0° when straight)
  //   knee_angle = 180 - flexion           (180° when straight, decreases as bent)
  //
  // Uncalibrated:
  //   Show raw total rotation as fallback (user should press Calibrate first)
  const q_thigh_conj = quatConjugate(rawFrame.q_thigh)
  const q_rel_raw    = quatMultiply(q_thigh_conj, rawFrame.q_shank)

  let angle
  if (calibRef.current) {
    // Δq = q_ref* ⊗ q_rel — rotation FROM straight-leg reference
    const q_corrected = quatMultiply(quatConjugate(calibRef.current), q_rel_raw)
    const flexion     = totalAngleDeg(q_corrected)
    angle = Math.max(0, Math.min(180, 180 - flexion))
  } else if (rawFrame.angle != null) {
    // ESP-provided pre-computed angle (legacy JSON firmware)
    angle = rawFrame.angle
  } else {
    // No calibration yet — show rough uncalibrated total rotation
    angle = Math.max(0, 180 - totalAngleDeg(q_rel_raw))
  }

  const activeFrame = { ...rawFrame, angle }

  const handleToggle = useCallback(() => {
    setMode(m => m === 'sim' ? 'live' : 'sim')
    // Reset calibration when switching modes
    calibRef.current = null
    setIsCalibrated(false)
  }, [])

  const handleReset = useCallback(() => setResetKey(k => k + 1), [])

  // Capture current relative quaternion as the calibration reference.
  // User should press this while the leg is fully straight.
  const handleCalibrate = useCallback(() => {
    // Snapshot the current raw q_rel so we can subtract it going forward
    const inv = quatConjugate(rawFrame.q_thigh)
    const rel  = quatMultiply(inv, rawFrame.q_shank)
    calibRef.current = rel
    setIsCalibrated(true)
  }, [rawFrame.q_thigh, rawFrame.q_shank])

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
        onCalibrate={handleCalibrate}
        isCalibrated={isCalibrated}
        sessionMs={sessionMs}
      />

      <div className="top-row">
        <LegModel angle={activeFrame.angle} />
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
