import { renderHook, act } from '@testing-library/react'
import { useSimulator } from './useSimulator'

describe('useSimulator', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('returns a frame with correct shape immediately', () => {
    const { result } = renderHook(() => useSimulator())
    const { frame } = result.current
    expect(frame).toHaveProperty('timestamp')
    expect(frame).toHaveProperty('angle')
    expect(frame).toHaveProperty('q_thigh')
    expect(frame).toHaveProperty('q_shank')
    expect(frame.q_thigh).toHaveProperty('i')
    expect(frame.q_thigh).toHaveProperty('j')
    expect(frame.q_thigh).toHaveProperty('k')
    expect(frame.q_thigh).toHaveProperty('r')
  })

  it('angle stays within 0–180°', () => {
    const { result } = renderHook(() => useSimulator())
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current.frame.angle).toBeGreaterThanOrEqual(0)
    expect(result.current.frame.angle).toBeLessThanOrEqual(180)
  })

  it('sessionMs increments over time', () => {
    const { result } = renderHook(() => useSimulator())
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current.sessionMs).toBeGreaterThan(900)
  })

  it('frame updates on each tick', () => {
    const { result } = renderHook(() => useSimulator())
    const ts1 = result.current.frame.timestamp
    act(() => vi.advanceTimersByTime(20))
    const ts2 = result.current.frame.timestamp
    expect(ts2).toBeGreaterThan(ts1)
  })
})
