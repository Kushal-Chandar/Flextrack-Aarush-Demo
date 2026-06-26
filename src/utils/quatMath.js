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

// Box-Muller standard normal sample
export function gaussian() {
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
