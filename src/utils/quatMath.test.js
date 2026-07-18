import { pitchDeg, quatFromY, gaussian, quatConjugate, quatMultiply } from './quatMath'

describe('quatFromY + pitchDeg roundtrip', () => {
  it('returns 0° for identity', () => {
    const q = quatFromY(0)
    expect(pitchDeg(q)).toBeCloseTo(0, 1)
  })

  it('returns 90° for 90° rotation', () => {
    const q = quatFromY(90)
    expect(pitchDeg(q)).toBeCloseTo(90, 1)
  })

  it('returns -30° for negative rotation', () => {
    const q = quatFromY(-30)
    expect(pitchDeg(q)).toBeCloseTo(-30, 1)
  })
})

describe('relative quaternion operations', () => {
  it('correctly calculates relative pitch angle using conjugate and multiply', () => {
    const q_thigh = quatFromY(45)
    const q_shank = quatFromY(-45)
    const q_thigh_inv = quatConjugate(q_thigh)
    const q_rel = quatMultiply(q_thigh_inv, q_shank)
    expect(pitchDeg(q_rel)).toBeCloseTo(-90, 1)
  })
})

describe('gaussian', () => {
  it('produces values within 4 sigma of 0 virtually always', () => {
    const samples = Array.from({ length: 200 }, gaussian)
    samples.forEach(v => expect(Math.abs(v)).toBeLessThan(5))
  })

  it('has mean near 0 over 500 samples', () => {
    const samples = Array.from({ length: 500 }, gaussian)
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length
    expect(Math.abs(mean)).toBeLessThan(0.3)
  })
})
