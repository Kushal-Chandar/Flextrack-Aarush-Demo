import { render, screen } from '@testing-library/react'
import AngleGauge from './AngleGauge'

it('renders the angle value', () => {
  render(<AngleGauge angle={87} />)
  expect(screen.getByText('87°')).toBeInTheDocument()
})

it('renders 0° without crashing', () => {
  render(<AngleGauge angle={0} />)
  expect(screen.getByText('0°')).toBeInTheDocument()
})

it('renders 180° without crashing', () => {
  render(<AngleGauge angle={180} />)
  expect(screen.getByText('180°')).toBeInTheDocument()
})
