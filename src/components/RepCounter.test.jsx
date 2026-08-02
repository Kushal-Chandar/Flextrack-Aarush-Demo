import { render, screen, act } from '@testing-library/react'
import { useState } from 'react'
import RepCounter from './RepCounter'

// Angle convention matches App.jsx: 180° = straight leg, ~90° = fully bent.
const STRAIGHT = 170
const BENT     = 100

function Driver({ angles }) {
  const [idx, setIdx] = useState(0)
  return (
    <>
      <RepCounter angle={angles[idx]} />
      <button onClick={() => setIdx(i => Math.min(i + 1, angles.length - 1))}>next</button>
    </>
  )
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('starts at 0 reps', () => {
  render(<RepCounter angle={STRAIGHT} />)
  expect(screen.getByText('0')).toBeInTheDocument()
})

it('counts one rep on a full bend-then-straighten cycle', () => {
  const { getByText } = render(<Driver angles={[STRAIGHT, BENT, STRAIGHT]} />)
  act(() => { getByText('next').click() })   // -> BENT: enters flexed phase, sets debounce marker
  vi.advanceTimersByTime(400)                // clear the debounce window (outside act — no React update)
  act(() => { getByText('next').click() })   // -> STRAIGHT: completes the rep
  expect(screen.getByText('1')).toBeInTheDocument()
})

it('does not double-count a rapid re-crossing inside the debounce window', () => {
  const { getByText } = render(<Driver angles={[STRAIGHT, BENT, STRAIGHT, BENT, STRAIGHT]} />)
  act(() => { getByText('next').click() })   // -> BENT
  vi.advanceTimersByTime(400)
  act(() => { getByText('next').click() })   // -> STRAIGHT: rep 1 completes here
  act(() => {
    getByText('next').click()   // instantly re-bends, no time advance
    getByText('next').click()   // instantly re-straightens — debounced, ignored
  })
  expect(screen.getByText('1')).toBeInTheDocument()
})
