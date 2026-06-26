import { render } from '@testing-library/react'
import LegModel from './LegModel'
import { quatFromY } from '../utils/quatMath'

it('renders an svg element', () => {
  const q = quatFromY(0)
  const { container } = render(<LegModel q_thigh={q} q_shank={q} />)
  expect(container.querySelector('svg')).toBeInTheDocument()
})

it('renders without crashing at 90° flexion', () => {
  const qThigh = quatFromY(-20 + 45)   // angle=90 → thigh pitch = -20+45 = 25°
  const qShank = quatFromY(-20 - 45)   // angle=90 → shank pitch = -20-45 = -65°
  const { container } = render(<LegModel q_thigh={qThigh} q_shank={qShank} />)
  expect(container.querySelector('svg')).toBeInTheDocument()
})
