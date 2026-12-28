import { pads } from './prep.js'
import { worktop } from './layout.js'
import { strikesLeft } from './lemon.js'
import { cupExpired } from './freshness.js'
import { locked } from './press.js'

// A sweep is only for fruit prep. Never hit a cup a teammate started filling.
export function readyToPound(s, i, h, edge = s.hands[h]?.edge) {
  const c = s.slots[i]
  return (
    worktop(i) !== '后台' &&
    s.hands[h]?.tool === '捣棒' &&
    !s.clean.hands[h] &&
    !(s.clean.rod && s.time >= s.clean.rodUntil) &&
    strikesLeft(c, edge) > 0 &&
    (c.lemon
      ? (!c.fruit || c.label?.drink === 'melonLemon') && Number(c.ice) === 1
      : !c.ice) &&
    !c.tea &&
    !c.milk &&
    !c.label?.void &&
    !c.stale &&
    !c.tainted &&
    !cupExpired(s, c) &&
    !locked(s, i) &&
    !s.shaker?.jobs[i] &&
    !(i === 1 && s.open)
  )
}

export function poundPass(s, h, p, hits, reachable, edge = s.hands[h]?.edge) {
  const left = (i) => strikesLeft(s.slots[i], edge)
  const identity = (i) => s.revisions?.[i] ?? s.slots[i]
  const ready = (i) => readyToPound(s, i, h, edge) && reachable(i)
  for (const [i, cup] of p.row)
    if (identity(i) !== cup.identity || !ready(i)) p.row.delete(i)
  for (const i of hits) {
    if (p.seen.has(i) || !ready(i)) continue
    p.seen.add(i)
    p.row.set(i, { identity: identity(i), left: left(i) })
  }
  if (p.wait > 0 || !p.row.size) return
  const i = p.row.keys().next().value
  p.wait = 0.24 + (i === p.lastPad ? Math.max(-0.099, p.wait) : 0)
  // Budget outgoing contacts even when no snapshots arrive between strokes.
  // An acknowledgement can reduce the budget, never replenish it.
  const ticket = p.row.get(i)
  ticket.left = Math.min(ticket.left, left(i)) - 1
  if (!ticket.left) p.row.delete(i)
  p.lastPad = i
  return i
}

// Keep the rod vertical until its foot clears the rim. Only interpolate
// across the open front rows; the tap and spare worktops have obstacles.
export function sweepPose(stroke, row, age, edge, slots) {
  const from = stroke.id
  const to = row?.keys().next().value
  if (
    age < 0 ||
    age >= 0.24 ||
    !(from >= 3 && from <= 12 && to >= 3 && to <= 12) ||
    from === to ||
    Math.abs(from - to) !== 1 ||
    Math.floor((from - 3) / 5) !== Math.floor((to - 3) / 5)
  )
    return
  const smooth = (t) => {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }
  const t = age / 0.24
  const lift = smooth(Math.min(t, 1 - t) / 0.31)
  const across = smooth((t - 0.3) / 0.4)
  const start = pads[from][0] + (stroke.offset || 0)
  const end = pads[to][0] + (edge ? (slots[to]?.zest ? 0.033 : -0.033) : 0)
  return [
    start + (end - start) * across,
    1.001 + 0.302 * lift + 0.024 * Math.sin(Math.PI * t),
    pads[from][1],
  ]
}
