// Sample the browser clock before the simulation's 100 ms clamp. A single
// long frame (shader compilation, window drag, resume) must not set quality.
export function adaptiveResolution() {
  const scales = [1, 0.875, 0.75, 0.625]
  let level = 0,
    last,
    elapsed,
    count,
    slow,
    fast,
    skip
  function reset(scale = scales[level]) {
    level = Math.max(0, scales.indexOf(scale))
    last = undefined
    elapsed = count = slow = fast = 0
    skip = 5
  }
  reset()
  function sample(now) {
    const dt = now - last
    last = now
    if (!(dt > 0) || dt > 500) {
      elapsed = count = slow = fast = 0
      return
    }
    if (skip > 0) {
      skip--
      return
    }
    count++
    elapsed += dt
    if (dt > 38) slow++
    if (dt < 24) fast++
    if (elapsed < 1500 || count < 12) return
    // A sustained missed 30 Hz budget merits a drop. Demand longer and
    // steadier headroom before increasing the backing store again.
    if (slow >= count * 0.45 && level < scales.length - 1) level++
    else if (level && fast >= count * 0.9 && slow <= count * 0.03) {
      if (elapsed < 6000) return
      level--
    } else {
      elapsed = count = slow = fast = 0
      return
    }
    reset()
    return scales[level]
  }
  return { reset, sample }
}
