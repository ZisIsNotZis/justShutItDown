// A spill and loose pearls can share a pad. Recheck after every stroke.
// Keep the board and occupied pads available to the person using them.
export function wipeTargets(s) {
  const a = s.clean
  const spots = new Set()
  if (a.bench || a.splashes?.暴锤) spots.add('暴锤')
  if (a.board && !s.prep.board) spots.add('切瓜')
  for (const stains of [a.splashes, a.pearls]) {
    for (const key of Object.keys(stains ?? {})) {
      const i = Number(key)
      if (Number.isInteger(i) && i >= 0 && i < s.slots.length && !s.slots[i])
        spots.add(i)
    }
  }
  if (a.jugSpill && !s.jug?.running) spots.add('壶座')
  if (s.spill && !s.open) spots.add('茶阀')
  if (a.sensorSmear && !s.open) spots.add('杯签感应')
  return spots
}

export function idleWipe(s, w = s.prepper) {
  return !!(
    w?.active &&
    w.idleWipe &&
    s.phase === 'service' &&
    s.book.accepting &&
    !s.book.queue.length &&
    !s.open &&
    !s.moving &&
    !s.jug?.running &&
    !s.reserve?.flow
  )
}

// The first pass includes reaching for the surface. Keep contact for
// subsequent passes until the worker steps away or changes target.
export function wipeTicks(w) {
  return w.wipeContact ? 2 : 6
}
