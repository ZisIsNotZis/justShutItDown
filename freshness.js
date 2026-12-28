import { withdrawPortions } from './fruit-receiver.js'
import { loseFruit } from './fruit-loss.js'
import { dateIce } from './cup-ice.js'
// In-game quality windows. Deadlines are absolute shift seconds. Each portion
// carries its original deadline even through a bowl, a return or a save.
// Ignore only accumulated sub-nanolitre residue from many short pours.
export const emptyTeaMl = 1e-7
export const fruitWindow = 240
export const teaWindow = 360
// Only material touching the implement can shorten its reuse window.
// A later portion never renews an earlier contact.
export function residueUntil(previous, at, portion) {
  return Math.min(
    previous ?? Infinity,
    at + fruitWindow,
    portion?.until ?? Infinity,
  )
}
// Contact follows the selected lot, not the shortest bin date or the tea
// already in the cup. Cooling the bin later cannot cool residue on the rack.
export function scoopExpired(s) {
  return s.clean.scoop === 'dirty' && s.clean.scoopUntil <= s.time
}
export function migrateDates(s) {
  if (s.clean.scoop === 'dirty' || s.clean.scoop === 'held')
    s.clean.scoopUntil ??= s.time
  s.fruitDates ??= Array(s.melon).fill(s.time + fruitWindow)
  if (s.tea && s.teaDate == null) s.teaDate = s.time + teaWindow
  for (const item of [
    ...s.slots,
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...(s.staff?.hands ?? []),
    ...(s.prepper?.hands ?? []),
    s.blender?.cup,
    ...Object.values(s.bays ?? {}),
  ]) {
    if (!item) continue
    if (item.tool === '瓜盆')
      item.dates ??= Array(item.count).fill(s.time + fruitWindow)
    // Every holder can become the only available operator after a reload.
    // Backfill only missing clocks, never start an existing portion over.
    for (const c of item.tool === '打包袋' ? item.cups : [item]) {
      dateIce(c, s.time)
      if (!c.tool && (c.tea || c.fruit) && c.until == null)
        c.until = s.time + (c.fruit ? fruitWindow : teaWindow)
    }
  }
  if (s.prep.board?.cuts && !s.prep.board.until)
    s.prep.board.until = s.time + fruitWindow
}
export function cupExpired(s, c, now = s.time) {
  return c?.until != null && now >= c.until
}
// Last call on the physical cup. Use the same absolute instant as delivery.
export const lastCall = 15
export function cupWarning(s, c) {
  if (!c || c.tool || c.label?.void || c.tainted || c.stale) return ''
  const left = c.until - s.time
  if (!(left > 0 && left <= lastCall)) return ''
  return left < 1 ? '不到 1 秒到期' : '余期 ' + Math.ceil(left) + ' 秒'
}
export function flagged(s, c) {
  return cupExpired(s, c) || c.label?.void || c.stale || c.tainted
}
export function teaExpired(s, now = s.time) {
  return s.tea > 0 && now >= s.teaDate
}
export function fruitExpired(s) {
  return s.fruitDates[0] <= s.time
}
// The front bin is ordered by original cut deadline, even after a refill.
// Withdraw one batch only. A later batch never inherits a shorter clock.
export function shortFruit(s) {
  const until = s.fruitDates[0]
  if (!(until > s.time && until <= s.time + 15)) return
  let count = 1
  while (s.fruitDates[count] === until) count++
  return { count, until }
}
// A second batch must be available. Never suggest clearing the only
// usable fruit, and never fetch the next cup with the withdrawing hand.
export function withdrawalStep(s, h, seconds = 15) {
  const lot = shortFruit(s)
  if (
    !lot ||
    h < 0 ||
    s.hands[h] ||
    s.clean.hands[h] ||
    lot.until - s.time > seconds ||
    !(s.fruitDates[lot.count] > s.time + 15)
  )
    return
  return [
    '撤临期瓜',
    (h ? '右键' : '左键') +
      ' + Shift 可撤首批 ' +
      lot.count +
      ' 份瓜，余 ' +
      Math.ceil(lot.until - s.time) +
      ' 秒 · 也可持杯直接加瓜',
  ]
}
export function shortFruitHint(s) {
  const lot = shortFruit(s)
  if (!lot) return ''
  return (
    '首批 ' +
    lot.count +
    ' 份 · 余 ' +
    Math.ceil(lot.until - s.time) +
    ' 秒 · 空手 Shift 点击撤这批'
  )
}
export function withdrawFruit(s, h, one = false) {
  if (s.hands[h]) return '腾手再撤瓜'
  if (s.clean.hands[h]) return '先洗手'
  if (s.moving === '加瓜') return '先把加瓜台放稳'
  const lot = one ? { count: 1 } : shortFruit(s)
  if (!lot)
    return fruitExpired(s)
      ? '已有过期瓜，松开 Shift 空手清理'
      : '仅剩 15 秒内可提前撤瓜'
  s.ledger.earlyFruitWaste = (s.ledger.earlyFruitWaste ?? 0) + lot.count
  discardFruit(s, lot.count, 'early')
  return '提前撤瓜 ' + lot.count + ' 份 · 已计弃瓜，余 ' + s.melon + ' 份'
}
function discardFruit(s, n, reason = 'counter') {
  withdrawPortions(s, s.fruitDates, 0, n)
  s.melon -= n
  loseFruit(s.ledger, reason, n)
  s.prep.discarded += n
}
export function clearFruit(s) {
  const n = s.fruitDates.filter((t) => t <= s.time).length
  if (!n) return '果料盒没有到期的瓜'
  discardFruit(s, n)
  return '撤下到期瓜 ' + n + ' 份'
}
export function condition(s) {
  const notes = []
  if (teaExpired(s)) notes.push('茶到期 · 清滤篮后投新茶包')
  if (fruitExpired(s)) notes.push('瓜到期 · 空手点加瓜清理')
  if (s.prep.board?.until <= s.time) notes.push('板上瓜到期 · 点弃板瓜')
  if (s.prep.catchDates[0] <= s.time) notes.push('接瓜盒到期 · 空手清理')
  if (s.hands.some((c) => c?.catchTray && c.dates[0] <= s.time))
    notes.push('接瓜盒到期 · 归盒再清理')
  if (s.hands.some((c) => !c?.catchTray && c?.dates?.[0] <= s.time))
    notes.push('盆内到期 · 还盆再清理')
  return notes.join('　')
}
