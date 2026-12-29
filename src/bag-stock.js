import { post } from './day.js'
import { allHands, carriedPackaging } from './hands.js'
export const sleeveSize = 10
export const bagCapacity = 2 * sleeveSize
const travel = 18
export function bagsLeft(s) {
  return s.bagStock?.left ?? bagCapacity
}
// Returns keep their space until the first cup goes in or the opener
// accepts the folds. Run between actions, outside staff hand substitution.
function reserved(s) {
  let count = 0
  for (const item of [
    ...allHands(s),
    ...(s.staff?.hands || []),
    ...Object.values(s.bays || {}),
  ]) {
    if (item?.tool === '袋摞' && !item.paid) count += item.count
    if (item?.tool === '打包袋' && !item.used) count++
  }
  return count
}
export function migrateBags(s) {
  if (!s.bagStock && s.hands) {
    const n = reserved(s)
    if (n) s.bagStock = { left: Math.max(0, bagCapacity - n) }
  }
}
export function advanceBags(s, dt) {
  const bin = s.bagStock
  if (!bin || bin.left > sleeveSize) return
  const held = reserved(s)
  while (bin.left + held <= sleeveSize) {
    bin.eta ??= travel
    if (dt + 1e-8 < bin.eta) {
      bin.eta -= dt
      return
    }
    dt -= bin.eta
    bin.left += sleeveSize
    delete bin.eta
  }
}
export function takeBags(s, n) {
  if (bagsLeft(s) < n) return false
  s.bagStock ??= { left: bagCapacity }
  s.bagStock.left -= n
  return true
}
export function returnBags(s, n) {
  if (s.bagStock) s.bagStock.left = Math.min(bagCapacity, s.bagStock.left + n)
}
export function bagStockHint(s, stack) {
  const n = bagsLeft(s)
  const wait = s.bagStock?.eta
  const tip = wait
    ? Math.ceil(wait) + ' 秒补十只'
    : n < sleeveSize
      ? '先装架或退回余袋'
      : ''
  return [
    '出餐口余 ' + n + ' 袋',
    tip,
    stack ? '取还整摞袋 ×10' : '取还四杯袋 · 按住扫装，点空垫取回',
  ]
    .filter(Boolean)
    .join(' · ')
}

// Keep prepaid folds separate from the returnable counter stock.
export const looseBagCost = 25
export const caseCost = 300
export const caseSize = 2 * sleeveSize
function buyCase(count) {
  return count * looseBagCost > caseCost
}
// Match the restocker: empty the opener before loading another sleeve.
// Mounted consignment folds are billed only on first insertion.
export function bagPurchasePlan(s, need, parcels = carriedPackaging(s)) {
  const loaded = Math.min(need, s.opener?.left || 0)
  const paid = Math.min(loaded, s.opener?.paid || 0)
  const carried = Math.min(need - loaded, parcels.bags)
  const dock = Math.min(need - loaded - carried, s.bagDock?.left || 0)
  const gap = need - loaded - carried - dock
  const cases = s.opener
    ? Math.floor(gap / caseSize) + Number(buyCase(gap % caseSize))
    : 0
  const loose = loaded - paid + Math.max(0, gap - cases * caseSize)
  return {
    need,
    paid,
    carried,
    dock,
    loose,
    cases,
    spare: Math.max(0, cases * caseSize - gap),
    cents: loose * looseBagCost + cases * caseCost,
  }
}
export function shouldOrderBags(s, short) {
  return (
    s.opener?.autoBuy &&
    !s.bagDock?.left &&
    !carryingPaid(s) &&
    s.money * 100 >= caseCost &&
    buyCase(short)
  )
}
export function readyBags(s) {
  return s.bagDock?.eta ? 0 : s.bagDock?.left || 0
}
function carryingPaid(s) {
  return [...allHands(s), ...(s.staff?.hands || [])].some(
    (c) => c?.tool === '袋摞' && c.paid,
  )
}
export function bagDockHint(s) {
  if (!s.opener) return '预付袋专供撑袋架 · 先到取餐台下安装'
  const duty = s.opener.restock
    ? s.opener.autoBuy
      ? 'Shift 右键停订 · '
      : 'Shift 右键托管订袋 · '
    : ''
  return duty + dockStatus(s)
}
function dockStatus(s) {
  if (s.bagDock?.eta)
    return '二十只预付袋 · ' + Math.ceil(s.bagDock.eta) + ' 秒到'
  if (readyBags(s))
    return '收袋架余 ' + readyBags(s) + ' 只 · 每手最多拿十只，余袋可退回此处'
  if (carryingPaid(s)) return '预付袋先装入撑袋架或退回此处'
  return 'Shift 左键订二十只 ¥3 · 十八秒到，撑袋架开袋免扣'
}
export function receiveBags(s, id, h) {
  const item = s.hands[h]
  if (item?.tool === '袋摞' && item.paid && id === '收袋') {
    s.bagDock.left += item.count
    s.hands[h] = null
    return '余袋放回收袋架'
  }
  if (item) return '先空出一只手'
  if (s.clean.hands[h]) return '先洗手'
  if (!s.opener) return bagDockHint(s)
  if (id === '订袋' && h === 1) {
    if (!s.opener.restock) return '先到撑袋架右键派阿满补袋 · Shift 左键自己订'
    s.opener.autoBuy = !s.opener.autoBuy
    return s.opener.autoBuy
      ? '阿满：还缺十三只袋，我就花三块订二十只。'
      : '阿满：我只搬袋，不再下单。'
  }
  if (id === '订袋') {
    if (s.bagDock?.left || carryingPaid(s)) return bagDockHint(s)
    if (s.money < caseCost / 100) return '整件袋要 ¥3 · 前台仍可散取'
    post(s, '打包袋', -caseCost)
    const log = s.ledger.bagSupply
    if (log) {
      log.bought += caseSize
      if (s.hands === s.staff?.hands) log.byStaff += caseSize
    }
    s.bagDock = { left: caseSize, eta: travel }
    return '已订二十只 · 到货在收杯架上方'
  }
  if (!readyBags(s)) return bagDockHint(s)
  const count = Math.min(sleeveSize, s.bagDock.left)
  s.bagDock.left -= count
  s.hands[h] = { tool: '袋摞', count, paid: true }
  return '预付袋 ×' + count + ' · 拿到撑袋架装入'
}
