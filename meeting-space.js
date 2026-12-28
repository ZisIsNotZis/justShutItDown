// Metres to the centre of a sleeved cup. Include 11 cm for its rim.
// The right end of the room extends behind the bank of drink stations.
export function spread(depth) {
  return Math.sqrt(Math.max(0.16 ** 2, 0.37 ** 2 - depth ** 2))
}

// Bound the whole motion, including the other hand withdrawing and a
// very early catch. Local right is (-z,x). Reversing seats flips fold.
export function meetingSpace(a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  const x = (b.x - a.x) / d,
    z = (b.z - a.z) / d
  const half = d / 2
  const back = Math.min(0.52, half - 0.12) - 0.12
  const width = spread(back)
  const left = Math.min(a.x, b.x) + Math.abs(x) * back
  const right = Math.max(a.x, b.x) - Math.abs(x) * back
  const rear = Math.max(a.z, b.z) - Math.abs(z) * back
  const front = Math.min(a.z, b.z) + Math.abs(z) * back
  function margin(lo, hi) {
    const minX = left + Math.min(-z * lo, -z * hi)
    const maxX = right + Math.max(-z * lo, -z * hi)
    const minZ = front + Math.min(x * lo, x * hi)
    const maxZ = rear + Math.max(x * lo, x * hi)
    return Math.min(
      4.24 - maxX,
      minX + 4.24,
      (minX >= 3.3 ? 3.44 : 2.69) - maxZ,
      minZ - 0.69,
    )
  }
  if (margin(-width, width) >= 0)
    return { half, width, fold: 0, blocked: false }
  const plus = margin(width, width + 0.23),
    minus = margin(-width - 0.23, -width)
  const fold = plus === minus ? Math.sign(x || z) : Math.sign(plus - minus)
  return { half, width, fold, blocked: Math.max(plus, minus) < 0 }
}
