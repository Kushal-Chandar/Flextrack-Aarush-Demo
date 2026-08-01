// Quaternion for rotation of `deg` degrees around the Y axis
// q = { i:x, j:y, k:z, r:w }
export function quatFromY(deg) {
  const half = (deg * Math.PI) / 360  // deg/2 in radians
  return { i: 0, j: Math.sin(half), k: 0, r: Math.cos(half) }
}

// Extract sagittal (Y-axis) pitch in degrees from quaternion
export function pitchDeg({ i, j, k, r }) {
  const rad = Math.atan2(2 * (r * j - k * i), 1 - 2 * (j * j + k * k))
  return rad * (180 / Math.PI)
}

// Total rotation angle (in degrees) encoded in a quaternion — axis-agnostic.
// Uses the shortest-arc formula: 2 * acos(|w|)
// This is ideal for knee angle: captures flexion on any axis.
export function totalAngleDeg({ r }) {
  const w = Math.max(-1, Math.min(1, r))
  return 2 * Math.acos(Math.abs(w)) * (180 / Math.PI)
}

// Conjugate of a quaternion: q* = { -i, -j, -k, r }
export function quatConjugate(q) {
  return { i: -q.i, j: -q.j, k: -q.k, r: q.r }
}

// Quaternion multiplication (Hamilton product): a * b
export function quatMultiply(a, b) {
  return {
    r: a.r * b.r - a.i * b.i - a.j * b.j - a.k * b.k,
    i: a.r * b.i + a.i * b.r + a.j * b.k - a.k * b.j,
    j: a.r * b.j - a.i * b.k + a.j * b.r + a.k * b.i,
    k: a.r * b.k + a.i * b.j - a.j * b.i + a.k * b.r
  }
}

// Box-Muller standard normal sample
export function gaussian() {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

