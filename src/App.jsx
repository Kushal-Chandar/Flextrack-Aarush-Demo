import { useState } from 'react'
import './theme.css'
import { useSimulator } from './hooks/useSimulator'
import StatusBar    from './components/StatusBar'
import LegModel     from './components/LegModel'
import AngleGauge   from './components/AngleGauge'
import RepCounter   from './components/RepCounter'
import AngleChart   from './components/AngleChart'
import IMURawPanel  from './components/IMURawPanel'

const SIM_CONNECTED = { tx1: true, tx2: true, rx: true }

export default function App() {
  const [mode, setMode] = useState('sim')
  const { frame, sessionMs } = useSimulator()

  // useWebSocket will be wired in Task 10; for now always use simulator
  const activeFrame = frame

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <StatusBar
        mode={mode}
        onToggle={() => setMode(m => m === 'sim' ? 'live' : 'sim')}
        sessionMs={sessionMs}
        connected={SIM_CONNECTED}
      />

      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <div style={{ flex: 1 }}>
          <LegModel q_thigh={activeFrame.q_thigh} q_shank={activeFrame.q_shank} />
        </div>
        <div style={{ flex: 1 }}>
          <AngleGauge angle={activeFrame.angle} />
        </div>
        <div style={{ flex: 1 }}>
          <RepCounter angle={activeFrame.angle} />
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <AngleChart frame={activeFrame} />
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
