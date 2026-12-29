import { unchill } from './cold-liner.js'
import { menu } from './drinks.js'
import { capacity } from './pickup.js'
// The physical pocket stays put even when an earlier cup is pulled out.
// Packed order stays separate for last-in-first-out unpacking and receipts.
export const bays = { 甲位: 3.47, 乙位: 4.04 }
export const pockets = Array.from({ length: capacity }, (_, i) => ({
  x: i % 2 ? 0.114 : -0.114,
  z: i < 2 ? -0.112 : 0.112,
}))
export function pocketIndex(bag, slot) {
  if (!bag) return -1
  return bag.pockets
    ? bag.pockets.indexOf(slot)
    : slot < bag.cups.length
      ? slot
      : -1
}
export function addPacked(bag, cup) {
  if (bag.pockets)
    bag.pockets.push(pockets.findIndex((_, i) => !bag.pockets.includes(i)))
  bag.cups.push(cup)
}
export function removePacked(bag, index, now) {
  if (bag.sealed) {
    delete bag.sealed
    bag.torn = true
  }
  if (index < 0) index = bag.cups.length - 1
  if (!bag.pockets && index !== bag.cups.length - 1)
    bag.pockets = bag.cups.map((_, i) => i)
  bag.pockets?.splice(index, 1)
  // All exits (bay, hand, worktop and waste) retire the same cup's alert.
  const number = bag.cups[index].label?.n
  if (bag.slip) {
    bag.slip = bag.slip.filter(n => n !== number)
    if (!bag.slip.length) delete bag.slip
  }
  if (bag.readings)
    bag.readings = bag.readings.filter((r) => r.n !== number)
  if (!bag.rework || bag.rework.number === number) {
    delete bag.problem
    delete bag.rework
  }
  unchill(bag.cups[index], now)
  return bag.cups.splice(index, 1)[0]
}
export const pocketActions = new Map(
  Object.keys(bays).flatMap((bay) =>
    pockets.map(({ x, z }, slot) => [
      '抽' + bay + slot,
      { bay, slot, x: bays[bay] + x, z: 0.075 + z },
    ]),
  ),
)
export function occupant(s, target) {
  const bag = s.bays[target.bay]
  return bag?.cups[pocketIndex(bag, target.slot)]
}

// Keep just enough of the packed order to render its departure after reload.
// Retain the printed caps by physical slot, even after repacking.
export function packedCaps(bag) {
  return pockets.map((_, slot) => {
    const l = bag.cups[pocketIndex(bag, slot)]?.label
    return l?.n
      ? { n: l.n, ice: l.ice, ...(menu[l.drink]?.hot && { drink: l.drink }) }
      : null
  })
}
export function packedContents(bag) {
  return pockets.map((_, slot) => {
    const c = bag.cups[pocketIndex(bag, slot)]
    return !c ? null : c.fruit ? 'fruit' : c.milk ? 'milk' : 'tea'
  })
}

// Lifting commits to the whole bag as seen. Adding a cup only commits to
// the selected hand and the bag itself, so two seats may still load together.
export function bayIntent(s, id, h) {
  if (!Object.hasOwn(bays, id)) return
  const held = s.hands[h]
  if (held && held.tool !== '打包袋')
    return held.tool || '装杯/' + held.label?.id + '/' + held.label?.n
  const bag = held ?? s.bays[id]
  if (!bag) return '空位'
  return [
    held ? '放袋' : '提袋',
    bag.sequence,
    bag.straws || 0,
    !!bag.sealed,
    ...(bag.coldUntil == null ? [] : [bag.coldUntil]),
    ...(bag.forOrder == null ? [] : [bag.forDay, bag.forOrder]),
    ...bag.cups.map((c) => c.label?.id + '.' + c.label?.n),
  ].join('/')
}
