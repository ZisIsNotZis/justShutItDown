import { tread } from './paper-marks.js'
import { printerHome, printerTravel } from './layout.js'
// Displacement belongs to a bend measured from the print head. New stock
// slides over the same floor creases. Ink and ticket ownership never move.
export function paperStep(capacity, touch) {
  const drag = new Float32Array(capacity + 1)
  const lift = new Float32Array(capacity + 1)
  const tracks = Array.from({ length: 4 }, () => ({}))
  let mount,
    day,
    touched = false
  function reset() {
    if (touched) {
      drag.fill(0)
      lift.fill(0)
      touched = false
    }
  }
  function walk(pos, length, offset, today, previous, ...people) {
    let moved = false
    const resetNeeded = mount !== offset || day !== today || length <= 10
    if (resetNeeded) {
      moved = touched
      mount = offset
      day = today
      reset()
    }
    if (length < previous && touched) {
      drag.fill(0, length + 1)
      lift.fill(0, length + 1)
    }
    for (const [i, track] of tracks.entries()) {
      const feet = people[i]
      const dx = feet?.x - track.x
      const dz = feet?.z - track.z
      track.x = feet?.x
      track.z = feet?.z
      if (resetNeeded || length !== previous || (!dx && !dz)) continue
      const d = Math.hypot(dx, dz)
      if (d > 0 && d <= 0.5 && scuff(pos, length, offset, feet, dx, dz, d))
        moved = true
    }
    return moved
  }
  function scuff(pos, length, offset, feet, dx, dz, d) {
    let moved = false
    for (let k = 11; k <= length; k++) {
      const index = (length - k) * 4 + 2
      const u = pos.getX(index) + 0.112 + offset - feet.x
      const v = pos.getZ(index) - feet.z
      const weight = Math.max(0, 1 - (u * u + v * v) / 0.1156)
      if (!weight || pos.getY(index) > 0.13) continue
      if (weight > 0.8) touch?.(length - k)
      const push = dx + Math.abs(dz) * Math.tanh(10 * u) * 0.6
      drag[k] = Math.max(
        -0.095,
        Math.min(0.095, drag[k] + push * weight * 0.65),
      )
      lift[k] = Math.min(0.046, lift[k] + d * weight * (1 - weight))
      moved = touched = true
    }
    return moved
  }
  function load(saved) {
    reset()
    for (const [key, value] of Object.entries(saved ?? {})) {
      const k = Number(key)
      if (
        !Number.isInteger(k) ||
        k < 11 ||
        k > capacity ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > 190 * 47 + 46
      )
        continue
      drag[k] = (Math.floor(value / 47) - 95) / 1000
      lift[k] = (value % 47) / 1000
      touched = true
    }
  }
  function save(length) {
    const data = {}
    for (let k = 11; k <= length; k++) {
      const dx = Math.round(drag[k] * 1000)
      const dy = Math.round(lift[k] * 1000)
      if (dx || dy) data[k] = (dx + 95) * 47 + dy
    }
    return data
  }
  return { walk, drag, lift, load, save }
}

// Bend at perforations when the printer stops. The next length is
// measured from the last fold, keeping both ends clear of the cabinets.
export const paperPage = 240
const folds = [12, 11, 12, 13, 11, 10, 12, 12, 11, 10, 11, 13, 12, 12]
export function paperBend(units) {
  const foot = Math.max(0, units - 10)
  let row = 0,
    zig = foot,
    z = 0.607
  while (row < folds.length && zig > folds[row]) {
    z += (row % 2 ? -1 : 1) * folds[row] * 0.14
    zig -= folds[row++]
  }
  // After the irregular first folds, every pair spans the same aisle.
  if (row === folds.length && zig > 11) {
    const more = Math.ceil(zig / 11) - 1
    if (more % 2) z += 11 * 0.14
    row += more
    zig -= more * 11
  }
  z += (row % 2 ? -zig : zig) * 0.14
  const bend = row ? Math.min(1, zig / 3) : 1
  // Reverse the lateral run before the wall, even on the near rail.
  const track = row ? row - 1 + bend : 0
  const lane = 20 - Math.abs(20 - (track % 40))
  const cx = printerHome + lane * 0.25 + 0.026 * Math.sin(foot * 0.56)
  const y =
    Math.max(0.018, 1.453 - units * 0.1435) +
    0.012 * Math.min(4, Math.max(0, track / 20 - 1)) +
    0.019 * Math.abs(Math.sin(foot * 1.26)) +
    0.05 *
      Math.max(
        0,
        1 - Math.min(row ? zig : Infinity, (folds[row] ?? 11) - zig) / 1.5,
      )
  return { cx, y, z }
}

// Only the shop clock advances footprints. Last poses are transient so
// spawning, loading or reconnecting cannot draw a line through the shop.
const histories = new WeakMap()
const bends = []
export function walkPaper(s, owner, peer) {
  const roll = s.printer.roll
  if (s.foldTray || roll.length <= 10 || roll[10].at > s.time) {
    if (histories.has(s)) histories.delete(s)
    if (s.paperCreases) delete s.paperCreases
    return
  }
  let length = 11
  while (length < roll.length && roll[length].at <= s.time) length++
  while (bends.length <= length) bends.push(paperBend(bends.length))
  const offset = s.printerNear ? printerTravel : 0
  let h = histories.get(s)
  const reset =
    !h || h.day !== s.day || h.offset !== offset || h.printer !== s.printer
  if (reset && h) delete s.paperCreases
  if (reset || length >= h.step.drag.length) {
    const capacity = Math.ceil(length / paperPage) * paperPage
    const step = paperStep(capacity, (i) => tread(s, s.printer.roll[i]))
    const bend = (index) => h.length - (index - 2) / 4
    const pos = {
      getX: (i) => bends[bend(i)].cx - 0.112 + step.drag[bend(i)],
      getY: (i) => bends[bend(i)].y + step.lift[bend(i)],
      getZ: (i) => bends[bend(i)].z,
    }
    h = { step, day: s.day, offset, printer: s.printer, length, pos }
    step.walk(
      pos,
      length,
      offset,
      s.day,
      length,
      owner,
      peer,
      s.staff,
      s.prepper,
    )
    step.load(s.paperCreases)
    histories.set(s, h)
    return
  }
  const { step } = h
  const moved = step.walk(
    h.pos,
    length,
    offset,
    s.day,
    h.length,
    owner,
    peer,
    s.staff,
    s.prepper,
  )
  if (moved || (length < h.length && s.paperCreases))
    s.paperCreases = step.save(length)
  h.length = length
}

// Three hanging perforations above a fanfold stack. The oldest ticket
// rests on the base, the incoming strip rises with the stack.
export function trayBend(units, total) {
  const layers = Math.max(0, total - 3)
  const floor = 1.453 - 3 * 0.1435
  const thickness = Math.min(0.00082, 0.32 / Math.max(1, layers))
  const top = floor + layers * thickness
  const fromBase = Math.max(0, total - Math.max(3, units))
  return {
    cx: printerHome,
    y:
      units < 3
        ? 1.453 + ((top - 1.453) * units) / 3
        : floor + fromBase * thickness,
    z:
      0.607 +
      0.1435 * (1 - Math.abs((fromBase % 2) - 1)) * Math.min(1, units / 3),
  }
}
