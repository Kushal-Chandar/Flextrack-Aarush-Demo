import { useState } from 'react'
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

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <StatusBar
        mode={mode}
        onToggle={() => setMode(m => m === 'sim' ? 'live' : 'sim')}
        sessionMs={sessionMs}
        connected={mode === 'live' ? liveConnected : SIM_CONNECTED}
      />

      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <div style={{ flex: 1 }}>
          <LegModel q_thigh={activeFrame.q_thigh} q_shank={activeFrame.q_shank} />
        </div>
        <div style={{ flex: 1 }}>
          <AngleGauge angle={activeFrame.angle} />
        </div>
        <div style={{ flex: 1 }}>
          <RepCounter angle={activeFrame.angle} key={mode} />
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <AngleChart frame={activeFrame} key={mode} />
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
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
