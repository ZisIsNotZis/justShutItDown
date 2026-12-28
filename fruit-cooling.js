import { cubeLife, solidFraction } from './cup-ice.js'
import { bucketWater, dateBucket } from './ice-batches.js'

// The jacket is isolated from the fruit. Four fresh scoops give one
// cubeLife of cooling. Spent coolant drains out, never back into drinks.
const cells = 4
export const coolingLeft = (s) => Math.max(0, (s.prep.coldUntil ?? 0) - s.time)
export function fillJacket(s, h) {
  const left = coolingLeft(s)
  if (left) return '隔层还有冰 · ' + Math.ceil(left) + ' 秒后再补'
  const b = s.hands[h]
  dateBucket(b, s.time)
  if (bucketWater(b, s.time)) return '桶里有融水 · 先去加冰台滤掉'
  const count = Math.min(cells, b.count)
  let seconds = 0
  for (let i = 0; i < count; i++)
    seconds += (solidFraction(b, i, s.time) * cubeLife) / cells
  if (!seconds) return '没有可用冰'
  b.iceAt.splice(0, count)
  b.count -= count
  delete b.forFruit
  if (!b.count) s.hands[h] = null
  s.prep.coldUntil = s.time + seconds
  s.ledger.fruitIce = (s.ledger.fruitIce ?? 0) + count
  return (
    '隔层装冰 ' +
    count +
    ' 份 · 台内保冷 ' +
    Math.ceil(seconds) +
    ' 秒' +
    (b.count ? ' · 桶余 ' + b.count + ' 份' : '')
  )
}
// Dates continue to mean "expires at if removed now" to every consumer.
// Only credit elapsed cold time while inside. Never revive an expired lot.
export function coldCredit(s, from, until) {
  if (until <= from || !s.prep.coldUntil) return 0
  return Math.min(
    until - from,
    Math.max(0, Math.min(s.time, s.prep.coldUntil) - from) / 2,
  )
}
export function chillFruit(s, dt) {
  if (!s.prep.coldUntil) return
  // A client's timestamp travels while the same lot is still cooling.
  s.prep.coldShift =
    (s.prep.coldShift ?? 0) + coldCredit(s, s.time - dt, Infinity)
  for (let i = 0; i < s.fruitDates.length; i++)
    s.fruitDates[i] += coldCredit(s, s.time - dt, s.fruitDates[i])
}
export function lotStamp(s) {
  const first = s.fruitDates[0]
  if (!s.prep.coldShift || first == null) return first
  return Math.round((first - s.prep.coldShift) * 1e7) / 1e7
}
export function coolingHint(s) {
  const left = coolingLeft(s)
  if (left) return '隔层保冷 ' + Math.ceil(left) + ' 秒 · 取出后按当前期限'
  if (s.hands.some((c) => c?.tool === '冰桶'))
    return '持桶点此给隔层装冰 · 最多四份'
  return s.melon ? 'Shift 点后场四份冰，提来保冷' : ''
}
