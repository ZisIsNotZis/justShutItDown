import { post, receiveCost } from './day.js'
import { allHands } from './hands.js'
export const pearlOpeningCost = 150
export const dryLead = 18
export const scoopsPerBag = 3
export const shelfLimit = 6,
  boxCount = 4,
  boxPrice = 5
export function pearlStock() {
  return { count: shelfLimit, consigned: shelfLimit, eta: null, dock: 0 }
}
export function dryMoving(s) {
  return (
    s.prepper?.hands[0]?.tool === '干珠盒' ||
    allHands(s).some((c) => c?.tool === '干珠盒')
  )
}
export function dryCredit(s) {
  return (
    !s.dry.count && s.money < boxPrice && s.dry.eta === null && !dryMoving(s)
  )
}
export function pearlHint(s, id) {
  const b = s.dry
  if (id === '干珠架')
    return (
      (s.prepper
        ? (s.prepper.dryDuty
            ? '小禾订干珠 · Shift 右键停'
            : 'Shift 左键派小禾订干珠补架') + '\n'
        : '') +
      '干珍珠 ' +
      b.count +
      '/6 袋 · 寄售 ' +
      b.consigned +
      ' 袋 · 每袋三份'
    )
  if (s.prepper?.hands[0]?.tool === '干珠盒')
    return '小禾搬着干珠盒 · ' + s.prepper.hands[0].count + ' 袋'
  if (dryMoving(s)) return '干珠盒已取 · 点干珠架上货，余袋可退回收货架'
  if (b.eta !== null)
    return b.eta > 0
      ? '干珍珠还要 ' + Math.ceil(b.eta) + ' 秒'
      : '制冰机旁收干珠 · 剩 ' + b.dock + ' 袋'
  if (dryCredit(s)) return '空架应急 · 赊一袋 ¥2 · 18 秒到货，够煮半锅'
  return '订干珠 · 四袋 ¥5 · 18 秒到货，开锅不另扣'
}
export function dryShortage(s, n) {
  if (s.dry.count >= n) return
  return s.dry.count
    ? '只剩一袋 · 可换半锅或补货'
    : '干珍珠用完 · ' + pearlHint(s, '订干珠')
}
export function useDry(s, n) {
  const b = s.dry,
    charged = Math.min(n, b.consigned)
  b.count -= n
  b.consigned -= charged
  if (charged) post(s, '珍珠', -pearlOpeningCost * charged)
}
export function dryAction(s, id, h) {
  const b = s.dry,
    c = s.hands[h]
  if (c?.tool === '干珠盒') {
    if (id === '收干珠') {
      b.dock = c.count
      b.eta = 0
      s.hands[h] = null
      return '余下 ' + b.dock + ' 袋放回收货架'
    }
    if (id !== '干珠架') return '拿到洗盒牌下的干珠架，或放回收货架'
    if (s.clean.hands[h]) return '先放回收货架洗手'
    const n = Math.min(shelfLimit - b.count, c.count)
    if (!n) return '架满了 · 余袋送回收货架'
    b.count += n
    c.count -= n
    if (!c.count) s.hands[h] = null
    return (
      '上架 ' +
      n +
      ' 袋' +
      (c.count ? ' · 余 ' + c.count + ' 袋可送回收货架' : ' · 盒已空')
    )
  }
  if (c) return '先腾一只手'
  if (id === '干珠架') return pearlHint(s, id)
  if (dryMoving(s)) return pearlHint(s, id)
  if (id === '收干珠') {
    if (b.eta !== 0) return pearlHint(s, id)
    if (s.clean.hands[h]) return '先洗手'
    s.hands[h] = { tool: '干珠盒', count: b.dock }
    b.dock = 0
    b.eta = null
    return '拿到洗盒牌下的干珠架'
  }
  if (b.eta !== null) return pearlHint(s, id)
  const credit = id === '赊干珠'
  if (credit && !dryCredit(s)) return pearlHint(s, '订干珠')
  if (!credit && s.money < boxPrice)
    return '干珠盒还差 ¥' + (boxPrice - s.money).toFixed(2)
  receiveCost(s, 'dry', credit ? 1 : boxCount, id, credit ? 200 : 100 * boxPrice)
  b.eta = dryLead
  b.dock = credit ? 1 : boxCount
  return pearlHint(s, id)
}
