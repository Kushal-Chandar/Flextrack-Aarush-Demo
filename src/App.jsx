import { useState, useCallback } from 'react'
import './theme.css'
import { useSimulator } from './hooks/useSimulator'
import { useWebSocket }  from './hooks/useWebSocket'
import StatusBar    from './components/StatusBar'
import LegModel     from './components/LegModel'
import AngleGauge   from './components/AngleGauge'
import RepCounter   from './components/RepCounter'
import AngleChart   from './components/AngleChart'
import IMURawPanel  from './components/IMURawPanel'

const WS_URL = 'ws://flextrack.local/ws'
const SIM_CONNECTED = { tx1: true, tx2: true, rx: true }

export default function App() {
  const [mode, setMode] = useState('sim')
  const { frame: simFrame, sessionMs } = useSimulator()
  const { frame: wsFrame, connected: wsConnected } = useWebSocket(
    mode === 'live' ? WS_URL : null
  )

  const activeFrame = mode === 'live' && wsConnected && wsFrame ? wsFrame : simFrame
  const liveConnected = { tx1: wsConnected, tx2: wsConnected, rx: wsConnected }

  const handleToggle = useCallback(() => setMode(m => m === 'sim' ? 'live' : 'sim'), [])

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <StatusBar
        mode={mode}
        onToggle={handleToggle}
        sessionMs={sessionMs}
        connected={mode === 'live' ? liveConnected : SIM_CONNECTED}
      />

      {/* Top row — display: flex on wrappers so .card children with flex:1 fill equal height */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
        <div style={{ flex: 1, display: 'flex' }}>
          <LegModel q_thigh={activeFrame.q_thigh} q_shank={activeFrame.q_shank} />
        </div>
        <div style={{ flex: 1, display: 'flex' }}>
          <AngleGauge angle={activeFrame.angle} />
        </div>
        <div style={{ flex: 1, display: 'flex' }}>
          <RepCounter angle={activeFrame.angle} key={mode} />
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <AngleChart frame={activeFrame} key={mode} />
      </div>

      <div style={{ display: 'flex', gap: 14 }}>
        <div style={{ flex: 1 }}>
          <IMURawPanel label="THIGH" q={activeFrame.q_thigh} />
        </div>
        <div style={{ flex: 1 }}>
          <IMURawPanel label="SHANK" q={activeFrame.q_shank} />
        </div>
      </div>
    </div>
  )
}
