import { useState, useCallback, useRef } from 'react'
import './theme.css'
import { useSimulator } from './hooks/useSimulator'

import { useSSE } from './hooks/useSSE'
import { useFPS } from './hooks/useFPS'
import { totalAngleDeg, quatConjugate, quatMultiply } from './utils/quatMath'
import StatusBar    from './components/StatusBar'
import LegModel     from './components/LegModel'
import AngleGauge   from './components/AngleGauge'
import RepCounter   from './components/RepCounter'
import AngleChart   from './components/AngleChart'
import IMURawPanel  from './components/IMURawPanel'

// Relative — the dashboard is served FROM the S3 itself, so /events,
// /calibrate, /reset always resolve correctly with no hostname needed
// (the S3 now joins a fixed hotspot via STA and gets a DHCP IP, so unlike
// the old SoftAP setup there's no fixed IP to hardcode here even if we
// wanted to — flextrack.local via mDNS is how you reach the page itself).
const SSE_URL = '/events'

export default function App() {
  const [mode, setMode]       = useState('sim')
  const [resetKey, setResetKey] = useState(0)
  // Sim mode only — live mode's calibration lives on the ESP (see below),
  // so it survives a page reload/reconnect instead of being lost with it.
  const calibRef                 = useRef(null)
  const [localIsCalibrated, setLocalIsCalibrated] = useState(false)

  const { frame: simFrame, sessionMs } = useSimulator(mode === 'sim')
  const { frame: wsFrame, connected: wsConnected, msgRate, errRate } = useSSE(
    mode === 'live' ? SSE_URL : null
  )
  const renderFps = useFPS()

  const defaultFrame = {
    timestamp: 0,
    q_thigh: { i: 0, j: 0, k: 0, r: 1 },
    q_shank: { i: 0, j: 0, k: 0, r: 1 },
    angle: 0,
    reps: 0,
    calibrated: false,
  }
  const rawFrame = mode === 'live' ? (wsFrame || defaultFrame) : simFrame

  // Mirrors rawFrame into a ref so handleCalibrate (sim mode) can read the
  // latest quaternions without depending on rawFrame — depending on it
  // directly would recreate the callback on every incoming frame (new
  // object each message), breaking memo() on StatusBar.
  const rawFrameRef = useRef(rawFrame)
  rawFrameRef.current = rawFrame

  // ── Knee angle ───────────────────────────────────────────────────────────
  // Live mode: angle/calibration/reps are computed on the ESP (see the S3
  // sketch's broadcast loop) and arrive pre-computed in the SSE payload —
  // this is what makes them survive a browser reload.
  // Sim mode: no ESP in the loop, so compute locally exactly as before.
  //
  //   q_rel = q_thigh* ⊗ q_shank  (shank orientation relative to thigh)
  //   q_corrected = q_ref* ⊗ q_rel        (Δ from straight position)
  //   flexion = totalAngleDeg(q_corrected) (0° when straight)
  //   knee_angle = 180 - flexion           (180° when straight, decreases as bent)
  let angle
  if (mode === 'live') {
    angle = rawFrame.angle ?? 0
  } else {
    const q_thigh_conj = quatConjugate(rawFrame.q_thigh)
    const q_rel_raw    = quatMultiply(q_thigh_conj, rawFrame.q_shank)
    if (calibRef.current) {
      const q_corrected = quatMultiply(quatConjugate(calibRef.current), q_rel_raw)
      const flexion      = totalAngleDeg(q_corrected)
      angle = Math.max(0, Math.min(180, 180 - flexion))
    } else {
      angle = Math.max(0, 180 - totalAngleDeg(q_rel_raw))
    }
  }

  const activeFrame  = { ...rawFrame, angle }
  const isCalibrated = mode === 'live' ? !!rawFrame.calibrated : localIsCalibrated

  const handleToggle = useCallback(() => {
    setMode(m => m === 'sim' ? 'live' : 'sim')
    // Reset sim-mode calibration when switching modes (live mode's
    // calibration lives on the ESP and is unaffected by this toggle).
    calibRef.current = null
    setLocalIsCalibrated(false)
  }, [])

  const handleReset = useCallback(() => {
    if (mode === 'live') {
      fetch('/reset', { method: 'POST' }).catch(() => {})
    }
    setResetKey(k => k + 1)   // always clears the chart's local history
  }, [mode])

  // Capture current relative quaternion as the calibration reference.
  // User should press this while the leg is fully straight.
  const handleCalibrate = useCallback(() => {
    if (mode === 'live') {
      fetch('/calibrate', { method: 'POST' }).catch(() => {})
      return
    }
    // Snapshot the current raw q_rel so we can subtract it going forward
    const { q_thigh, q_shank } = rawFrameRef.current
    const inv = quatConjugate(q_thigh)
    const rel = quatMultiply(inv, q_shank)
    calibRef.current = rel
    setLocalIsCalibrated(true)
  }, [mode])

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

      {/* Brief drops (WiFi hiccup, radio contention) shouldn't blank the
          whole screen — the interpolation loop already holds the last known
          pose smoothly, so a small non-blocking badge is enough. The full
          blackout overlay below is reserved for "never actually got data
          in the first place," where there's genuinely nothing to show. */}
      {mode === 'live' && !wsConnected && wsFrame && (
        <div style={{
          position: 'fixed', top: 8, left: '50%', transform: 'translateX(-50%)',
          zIndex: 999, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444',
          border: '1px solid rgba(239, 68, 68, 0.4)', fontSize: 11,
          fontWeight: 700, letterSpacing: '0.05em', padding: '4px 12px',
          borderRadius: 20, pointerEvents: 'none',
        }}>
          ● RECONNECTING...
        </div>
      )}

      {mode === 'live' && (
        <div style={{
          position: 'fixed', top: 8, right: 8, zIndex: 999,
          background: 'rgba(0,0,0,0.6)', color: '#9ca3af',
          fontSize: 10, fontFamily: 'monospace', padding: '4px 8px',
          borderRadius: 6, pointerEvents: 'none',
        }}>
          render {renderFps}fps · sse {msgRate}/s{errRate > 0 ? ` (${errRate} bad)` : ''}
        </div>
      )}

      <div className="top-row">
        <LegModel angle={activeFrame.angle} />
        <AngleGauge angle={activeFrame.angle} />
        <RepCounter
          angle={activeFrame.angle}
          count={mode === 'live' ? activeFrame.reps : undefined}
          key={`${mode}-${resetKey}`}
        />
      </div>

      <div style={{ marginBottom: 14 }}>
        <AngleChart frame={activeFrame} key={`${mode}-${resetKey}`} />
      </div>

      <div className="imu-row">
        <IMURawPanel label="THIGH" q={activeFrame.q_thigh} />
        <IMURawPanel label="SHANK" q={activeFrame.q_shank} />
      </div>

      {mode === 'live' && !wsConnected && !wsFrame && (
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
              Attempting to reconnect to <strong style={{ color: '#fff' }}>flextrack.local</strong>...<br/>
              Please make sure your device is on the same WiFi network as the receiver.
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
