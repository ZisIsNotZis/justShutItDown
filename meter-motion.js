// Presentation only. A load has at most three portions. Inventory and milk
// deadlines are committed by meterAction even if the animation is interrupted.
const reach = 0.07
const press = 0.09
const release = 0.11
const interval = reach + press
function ease(t) {
  const f = Math.max(0, Math.min(1, t))
  return f * f * (3 - 2 * f)
}
export function recordDose(s, jug, id, cup) {
  const shots = (jug.shots ??= [])
  const last = shots.at(-1)
  const at = last ? Math.max(s.time, last.at + interval) : s.time
  const serial = (s.meter.serial = (s.meter.serial ?? 0) + 1)
  cup.meterDose = serial
  shots.push({ id, serial, at })
}
function matches(s, shot) {
  const c = s.slots[shot.id]
  return c?.meterDose === shot.serial && c.milk && !c.lid
}
function portion(now, shot) {
  return ease((now - shot.at - reach) / press)
}
export function milkFraction(s, jug, id) {
  const shot = jug?.shots?.find((a) => a.id === id && matches(s, a))
  return shot ? portion(s.time, shot) : 1
}
export function meterFrame(s, jug) {
  if (!jug?.shots?.length) return
  let count = jug.count,
    active,
    prev
  for (const shot of jug.shots) {
    if (!matches(s, shot)) continue
    count += 1 - portion(s.time, shot)
    if (shot.at <= s.time) {
      prev = active
      active = shot
    }
  }
  if (!active) return { count }
  const dt = s.time - active.at
  if (dt >= interval + release) return { count }
  const to = ease(dt / reach) * (1 - ease((dt - interval) / release))
  // A stroke can begin during the return arc of the preceding one.
  const from =
    prev && dt < reach
      ? (1 - to) * (1 - ease((active.at - prev.at - interval) / release))
      : 0
  const flow = dt >= reach && dt < interval
  return {
    count,
    stroke: jug.shots.indexOf(active) + 1,
    from,
    previous: prev?.id,
    to,
    id: active.id,
    flow,
    plunger: flow ? Math.sin((Math.PI * (dt - reach)) / press) : 0,
  }
}
