import { handPeriod, stratified } from './drinks.js'

// Manual strokes commit at key-down, motor strokes at the end of a cycle.
// Interpolate only the visible contents. Quality still uses completed actions.
export function mixProgress(c, now, motor = 0) {
  if (c.pearlsThroughTea) return 1
  const strokes = c.shakes || 0
  const age = now - (c.shakenAt ?? -Infinity)
  const pending =
    age >= 0 && age < handPeriod && strokes ? 1 - age / handPeriod : 0
  return Math.min(1, Math.max(c.heatMix ?? 0, (strokes + motor - pending) / 4))
}

export function milkBands(c, milk, tea, progress) {
  const below = stratified(c) || c.milkBelow
  const dairy = milk * (1 - progress)
  const clear = tea * (1 - progress)
  const blend = (milk + tea) * progress
  return {
    milk: dairy,
    tea: clear,
    blend,
    milkY: below ? 0 : clear + blend,
    teaY: below ? dairy + blend : 0,
    blendY: below ? dairy : clear,
  }
}
