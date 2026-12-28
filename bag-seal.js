import { post } from './day.js'
import { flagged } from './freshness.js'
import { missingStraws, strawStations } from './straws.js'
export const sealStations = Object.fromEntries(
  Object.values(strawStations).map(({ bay, x }) => [
    bay + '封袋',
    { bay, x, y: 1.109, z: 0.347 },
  ]),
)
export const packControls = { ...sealStations, ...strawStations }
export function needsSeal(order, bag) {
  return order?.riderAt != null && order.sealRequired && !bag?.sealed
}
export function canSeal(s, bag) {
  if (
    !bag?.cups.length ||
    bag.problem ||
    bag.sealed ||
    bag.readings?.some((r) => r.held)
  )
    return false
  const o = s.book.queue.find((o) => o.id === bag.cups[0].label.id)
  return (
    needsSeal(o, bag) &&
    bag.cups.length === o.left &&
    !missingStraws(o, bag) &&
    bag.cups.every((c) => c.lid && c.label.id === o.id && !flagged(s, c))
  )
}
export function sealBag(s, bay, h) {
  if (s.hands[h]) return '空手压封签'
  if (s.clean.hands[h]) return '先洗手'
  const bag = s.bays[bay]
  if (bag?.sealed) return '已封好，抽杯会撕开封签'
  if (!canSeal(s, bag)) return '先核对杯子和吸管，处理异常再封袋'
  if (bag.torn) post(s, '补封签', -5)
  delete bag.torn
  bag.sealed = true
  bag.placed = s.time
  return bay + ' · #' + bag.cups[0].label.id + ' 已封袋 · 抽杯会撕开封签'
}
