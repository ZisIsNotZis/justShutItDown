import { bays, pocketActions } from './bag-pocket.js'
import { pairStart } from './paired.js'
// Only acknowledge a change of ownership. Using a tool on a pad, a failed
// pickup, and the second click on an occupied hand must not animate a cup.
export function transfer(id, h, before, after, s, stockBefore = Infinity) {
  if (before?.tool || after?.tool || !!before === !!after) return
  if (before && s && Object.hasOwn(bays, id)) {
    const bag = s.bays[id]
    const i = bag?.cups.indexOf(before) ?? -1
    if (i >= 0)
      return {
        id: '抽' + id + (bag.pockets?.[i] ?? i),
        h,
        taking: false,
        order: before.label.id,
        number: before.label.n,
      }
  }
  // After emptying one column the other becomes active. Reconstruct
  // each hand's origin, including a double draw spanning both columns.
  const source = (later, hand = 0) => {
    if (hand >= stockBefore) return { loose: true }
    if (stockBefore === 1) later = 0
    if (!s?.twinCups) return {}
    const n = (s.cupStock || 0) + later
    const crossed = s.cupStock <= 10 && n >= 10
    return { rackSide: !!s.cupRight !== crossed ? 1 : -1 }
  }
  if (id === '倒掉' && before)
    return { id, h, taking: false, cup: before }
  if (id === '取杯' && before) return { id, h, taking: false, ...(s?.twinCups ? { rackSide: s.cupRight ? 1 : -1 } : {}) }
  if (id === '取杯' && after) return { id, h, taking: true, ...source(0) }
  if (id === '双抽杯' && after)
    return [0, 1].map((hand) => ({
      id: '取杯',
      h: hand,
      taking: true,
      delay: hand * 0.12,
      ...source(1 - hand, hand),
    }))
  const left = pairStart(id)
  if (left != null)
    return [0, 1].map((hand) => ({ id: left + hand, h: hand, taking: !!after }))
  if (pocketActions.has(id) && after) return { id, h, taking: true }
  if (id === '接杯架' || Number.isInteger(id)) return { id, h, taking: !!after }
}

// Take the origin before removePacked mutates the bag in place. Animate
// only after the host confirms the corresponding physical cup left.
export function wasteTransfer(id, h, bag, hands) {
  if (id === '双杯回收' || (id === '倒掉' && hands && bag && !bag.tool)) {
    const cups = []
    for (const hand of id === '双杯回收' ? [0, 1] : [h]) {
      const c = hands[hand]
      if (!c || c.tool) return
      cups.push({
        h: hand, label: c.label, lid: !!c.lid,
        kind: c.fruit ? 'fruit' : c.milk ? 'milk' : 'tea',
      })
    }
    return () => cups.every(c => !hands[c.h]) ? { id: '回收落杯', cups } : undefined
  }
  if (!/^清废袋[1-4]$/.test(id) || bag?.tool !== '打包袋') return
  const count = bag.cups.length
  const last = bag.cups.at(-1)
  if (!last) return
  const event = {
    id: '回收落杯',
    label: last.label,
    h,
    slot: bag.pockets?.at(-1) ?? count - 1,
    kind: last.fruit ? 'fruit' : last.milk ? 'milk' : 'tea',
  }
  return () => (bag.cups.length === count - 1 ? event : undefined)
}

// A hand-held bag exchanges a cup with the opposite hand. Snapshot the
// four pockets before the splice and emit only a confirmed ownership change.
export function bagTransfer(id, h, hands) {
  if (id !== '袋内取放' || hands[h]?.tool !== '打包袋') return
  const bag = hands[h],
    other = 1 - h,
    before = hands[other]
  const previous = before ? null : bag.cups.slice()
  const slots = bag.pockets?.slice()
  return () => {
    const cup = before ?? hands[other]
    if (!cup?.label || hands[h] !== bag || !!before === !!hands[other]) return
    const i = (previous ?? bag.cups).indexOf(cup)
    if (i < 0 || (!before && bag.cups.includes(cup))) return
    return {
      id,
      h: other,
      taking: !before,
      slot: (before ? bag.pockets : slots)?.[i] ?? i,
      order: cup.label.id,
      number: cup.label.n,
    }
  }
}
