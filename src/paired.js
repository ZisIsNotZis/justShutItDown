import { padOpen } from './layout.js'
import { pads } from './prep.js'
import { locked } from './press.js'

// Encode the exact left pad and direction. Never choose a replacement
// neighbour when the server finally gets the request.
export function pairStart(id) {
  return typeof id === 'string' &&
    /^双[取放]([3-689]|10|11|13|15|17|19|21)$/.test(id)
    ? Number(id.slice(2))
    : null
}
export function pairError(s, left, taking, drawing = false) {
  for (const h of [0, 1]) {
    const i = left + h
    if (!padOpen(s, i)) return '这里有设备'
    if (locked(s, i) || s.shaker?.jobs[i]) return '等两边设备松开'
    if (s.hands[h]?.tool || (!!s.hands[h] || drawing) === taking)
      return taking ? '双手都要空出来' : '两手各拿一杯'
    if (!!s.slots[i] !== taking)
      return taking ? '要有相邻两杯' : '找两个相邻空垫'
  }
  return ''
}
export function inPairReach(p, left, limit) {
  return [left, left + 1].every(
    (i) => Math.hypot(p.x - pads[i][0], p.z - pads[i][1]) <= limit,
  )
}
export function pairAt(s, i, p, drawing = false) {
  if (!Number.isInteger(i) || i < 3 || i >= pads.length || s.moving) return
  const taking = !!s.slots[i]
  if (drawing && taking) return
  // Preview only the destination. No predicted cups enter the world.
  const prefix = taking ? '双取' : '双放'
  for (const left of [i, i - 1]) {
    const id = prefix + left
    if (
      pairStart(id) != null &&
      !pairError(s, left, taking, drawing) &&
      inPairReach(p, left, 2.1)
    )
      return { left, id, taking }
  }
}

import { blocked } from './decant.js'

export function pourPairAt(s, i, p) {
  if (
    !Number.isInteger(i) ||
    s.moving ||
    s.hands.some((c) => !c?.tea || c.tool)
  )
    return
  for (const left of [i, i - 1]) {
    if (
      pairStart('双放' + left) == null ||
      !inPairReach(p, left, 2.1) ||
      blocked(s, 0, left) ||
      blocked(s, 1, left + 1)
    )
      continue
    return {
      left,
      pouring: true,
      active: [true, true],
      targets: s.slots.slice(left, left + 2),
      revisions: s.revisions && [s.revisions[left], s.revisions[left + 1]],
    }
  }
}
export function sameReceiver(s, pair, h) {
  const i = pair.left + h
  return pair.revisions
    ? pair.revisions[h] === s.revisions?.[i]
    : pair.targets[h] === s.slots[i]
}
