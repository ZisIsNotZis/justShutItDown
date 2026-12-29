import { loseFruit } from './fruit-loss.js'
import { rackFull } from './cardboard.js'
import {
  miniHint,
  miniLead,
  miniPrice,
  dateStock,
  throughDay,
  takeWhole,
  melonDate,
} from './melon-lots.js'
import { allHands } from './hands.js'
import { receiveCost } from './day.js'
// The opening pair is on consignment. Subsequent two-fruit crates are prepaid.
export const melonOpeningCost = 500
export const leadTime = 18
export const cratePrice = 8
export const melonCredit = 6
export const stockStations = ['订小瓜', '订瓜', '订三箱', '收货', '入筐']
export function newSupply() {
  return { stock: 2, consigned: 2, eta: null, received: 0 }
}
export function carrying(s) {
  return s.hands[0]?.tool === '瓜箱'
}
// Old saves represented one inbound crate solely by its ETA.
export function crates(b) {
  return b.eta === null ? 0 : (b.crates ?? 1)
}
function inHands(s) {
  return (
    allHands(s).some((x) => x?.tool === '瓜箱') ||
    s.prepper?.hands[0]?.tool === '瓜箱'
  )
}
export function supplyHint(s, id) {
  const b = s.supply
  if (b.eta > 0) return crates(b) + ' 箱 · 还有 ' + Math.ceil(b.eta) + ' 秒到货'
  if (b.eta === 0)
    return b.dockThrough < s.day
      ? '整箱过期 · 空手退一箱，无退款'
      : '后门还剩 ' +
          crates(b) +
          ' 箱 · ' +
          melonDate(s.day, b.dockThrough ?? throughDay(s)) +
          ' · 双手搬箱'
  if (s.prepper?.hands[0]?.tool === '瓜箱')
    return '小禾正在搬最后一箱，入筐后再订'
  if (inHands(s)) return '最后一箱还在手上，先入筐'
  return id === '订三箱' ? '三箱六颗 ¥24 · 18 秒到货' : '订两颗 ¥8 · 18 秒到货'
}
export function stockAction(s, id) {
  const b = s.supply
  if (id === '订小瓜') {
    if (b.mini) return miniHint(s)
    if (s.hands.every(Boolean)) return '腾只手再订瓜'
    if (Math.round(s.money * 100) < miniPrice) return '订小瓜要 ¥2.50'
    receiveCost(s, 'mini', 1, '订小瓜', miniPrice)
    b.mini = { eta: miniLead }
    return miniHint(s)
  }
  if (id === '订瓜' || id === '订三箱') {
    if (b.eta !== null || inHands(s)) return supplyHint(s, id)
    const n = id === '订三箱' ? 3 : 1
    if (s.money < cratePrice * n)
      return n === 3
        ? '三箱要 ¥24，可以改订一箱'
        : '现金不够，空筐时可赊一颗应急'
    delete b.dockThrough
    b.crates = n
    b.eta = leadTime
    receiveCost(s, 'melon', 2 * n, '订瓜', cratePrice * 100 * n)
    return n + ' 箱 · ¥' + cratePrice * n + ' · 后门收货，记得腾双手'
  }
  if (id === '收货') {
    if (carrying(s)) {
      s.hands = [null, null]
      b.crates = crates(b) + 1
      b.eta = 0
      return '放回后门'
    }
    if (b.eta === null)
      return inHands(s) ? '搭档搬走了最后一箱' : '先在洗瓜池上方订货'
    if (b.eta > 0) return '还在路上'
    if (s.hands.some(Boolean)) return '搬箱要腾出双手'
    dateStock(s)
    if (b.dockThrough < s.day) {
      b.crates = crates(b) - 1
      if (!b.crates) b.eta = null
      b.consigned = b.stockLots.filter((lot) => lot.due).length
      loseFruit(s.ledger, 'dock', 10)
      s.prep.discarded += 10
      return '过期退箱 · 十份损耗，不退款'
    }
    s.hands = [{ tool: '瓜箱', through: b.dockThrough }, { tool: '托箱' }]
    b.crates = crates(b) - 1
    if (!b.crates) b.eta = null
    return '双手搬运 · 转身点瓜筐入库'
  }
  if (id === '入筐') {
    if (!carrying(s)) return '先到后门搬箱'
    if (rackFull(s)) return '纸板架满了，先退箱再把纸板送后门'
    if (b.stock) return '瓜筐没空位，先放回后门'
    const through = s.hands[0].through ?? b.dockThrough ?? throughDay(s)
    b.stockLots = [0, 1].map((i) => ({
      through,
      ...(i >= 2 - b.consigned ? { due: true } : {}),
    }))
    b.stock = 2
    b.received++
    b.flats = (b.flats ?? 0) + 1
    s.hands = [null, null]
    return b.eta !== null || inHands(s)
      ? '两颗入筐 · ' + supplyHint(s, id)
      : '两颗入筐，可以提前订下一箱'
  }
}
// An empty front basket doubles as a credit purchase only when there
// is no other source. The client checks the same decision before sending.
export function emptyBasketStatus(s) {
  const b = s.supply
  if (b.spare) return '后门收货台下还有整瓜，先拿存瓜'
  if (b.mini && !(b.mini.through < s.day) && b.eta === null)
    return miniHint(s)
  if (b.eta !== null) return b.eta > 0 ? '瓜还在路上' : '后门到货，空手搬箱'
  if (inHands(s)) return '搭档正在搬瓜'
  if (s.money >= cratePrice) return '瓜筐空了，点水池上方订瓜'
  return ''
}
export function withdraw(s, h) {
  const b = s.supply
  if (!b.stock) {
    const hint = emptyBasketStatus(s)
    if (hint) return hint
    receiveCost(s, 'melon', 1, '临时赊瓜', melonCredit * 100)
    s.hands[h] = { tool: '整瓜', washed: false, through: throughDay(s) }
    return '邻店赊瓜 ¥' + melonCredit + '，已记账'
  }
  const lot = takeWhole(s, 'stock', h)
  if (lot.through < s.day) {
    if (lot.due) s.hands[h].unpaid = true
    return '整瓜过期 · 送后场厨余桶'
  }
  if (lot.due) receiveCost(s, 'melon', 1, '整瓜', melonOpeningCost)
  return lot.mini ? '小瓜两份 · 放进洗瓜池' : '整瓜 · 放进洗瓜池'
}
