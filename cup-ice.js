// Shift seconds, tuned for play. Each scoop stays in the cup, even as water.
// Store the time of addition rather than integrating a melt rate per frame.
export const cubeLife = 120
export const scoopMl = 60
export const slushWindow = 45
export function slushLabel(label) {
  return label?.drink === 'slush' || label?.drink === 'pearlSlush'
}
export function solidFraction(c, i, now) {
  const at = c.iceAt?.[i] ?? now
  return Math.min(1, Math.max(0, 1 - (now - at) / cubeLife))
}
export function frozenScoops(c, now) {
  let left = 0
  for (let i = 0; i < Number(c.ice || 0); i++) left += solidFraction(c, i, now)
  return left
}
export function meltWater(c, now) {
  if (!c.ice) return 0
  return scoopMl * (Number(c.ice) - (c.blended ? 0 : frozenScoops(c, now)))
}
export function slushLife(c, now) {
  return (slushWindow * frozenScoops(c, now)) / 3
}
export function dateIce(c, now) {
  if (c?.ice && !c.blended && !c.iceAt) c.iceAt = Array(Number(c.ice)).fill(now)
}

// A visual estimate only. Until the motor starts we have no stop timestamp.
export function iceHintForCup(c, now) {
  if (
    !c ||
    c.blended ||
    c.lid ||
    c.label?.void ||
    !slushLabel(c.label) ||
    c.tainted ||
    c.stale
  )
    return
  if (c.ice !== 3) return '冰沙 · 冰 ' + Number(c.ice || 0) + '/3 · 不加奶'
  const life = slushLife(c, now)
  if (life < 1) return '冰都化了 · 回收补签'
  if (life < 15) return '冰快化完了 · 出缸后得马上交'
  if (life < 35) return '冰块明显变小 · 这杯别久放'
  return '冰沙 · 三份冰齐，尽快搅打'
}

// The portion count is still correct. Loss of texture affects the review,
// never the payment or the label. Blended drinks have their own quality clock.
export function meltedAt(c) {
  if (!c?.ice || c.blended || !c.iceAt || c.iceAt.length !== Number(c.ice))
    return
  return Math.max(...c.iceAt) + cubeLife
}
export function meltHint(c, now) {
  if (
    !c?.label?.ice ||
    c.label.void ||
    c.tainted ||
    c.stale ||
    slushLabel(c.label) ||
    c.until <= now
  )
    return
  const at = meltedAt(c)
  if (at == null) return
  if (at <= now) return '冰已化完 · 能交杯，口感会打折'
  if (at - now <= 30) return '只剩小冰碴了 · 尽快交杯'
}
