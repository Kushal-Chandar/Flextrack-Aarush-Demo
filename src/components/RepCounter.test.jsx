import { render, screen, act } from '@testing-library/react'
import { useState } from 'react'
import RepCounter from './RepCounter'

// Helper: drives RepCounter through a sequence of angles
function Driver({ angles }) {
  const [idx, setIdx] = useState(0)
  return (
    <>
      <RepCounter angle={angles[idx]} />
      <button onClick={() => setIdx(i => Math.min(i + 1, angles.length - 1))}>next</button>
    </>
  )
}

it('starts at 0 reps', () => {
  render(<RepCounter angle={10} />)
  expect(screen.getByText('0')).toBeInTheDocument()
})

it('counts one rep when angle crosses 30° upward', async () => {
  const { getByText } = render(<Driver angles={[10, 50]} />)
  act(() => getByText('next').click())
  expect(screen.getByText('1')).toBeInTheDocument()
})

it('does not double-count rapid crossing', async () => {
  const { getByText } = render(<Driver angles={[10, 50, 10, 50]} />)
  // Advance through all angles quickly (no real time passes — debounce blocks)
  act(() => {
    getByText('next').click()
    getByText('next').click()
    getByText('next').click()
  })
  // Only first crossing counted (second crossing debounced — same timestamp in test)
  expect(screen.getByText('1')).toBeInTheDocument()
})
