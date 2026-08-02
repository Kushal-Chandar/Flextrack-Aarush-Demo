import { useState, useEffect, useRef } from 'react'

// Counts actual browser paint opportunities via rAF, independent of any
// data flow. If the main thread is busy (heavy re-renders, layout thrash),
// rAF callbacks get delayed/dropped and this reading drops below ~55-60 —
// that's how you tell "the page is janky" apart from "the data looks jerky
// but the page itself renders fine."
export function useFPS() {
  const [fps, setFps] = useState(0)
  const frameCountRef = useRef(0)
  const lastReportRef = useRef(performance.now())

  useEffect(() => {
    let rafId
    function tick() {
      frameCountRef.current++
      const now = performance.now()
      if (now - lastReportRef.current >= 1000) {
        setFps(frameCountRef.current)
        frameCountRef.current = 0
        lastReportRef.current = now
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return fps
}
