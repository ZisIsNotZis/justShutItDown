import { post } from './day.js'
export const pumpCents = 10
export const deliveryTime = 30
export function exchangeHint(s) {
  const { delivery, empty } = s.syrup
  if (!delivery)
    return empty
      ? '加急换 ' +
          empty +
          ' 瓶 · 运费 ¥1 · ' +
          deliveryTime +
          ' 秒后到 · 明早免费换'
      : '先把白色空瓶退回糖瓶架'
  if (s.time < delivery.at)
    return (
      '换糖 ' +
      delivery.left +
      ' 瓶 · 还要 ' +
      Math.ceil(delivery.at - s.time) +
      ' 秒'
    )
  const hand = s.hands.findIndex(
    (x) => x?.tool === '糖瓶' && !x.count && !x.expired,
  )
  return (
    (hand < 0
      ? '拿架上的白瓶来换'
      : (hand ? '右键' : '左键') + '点到货整瓶交换') +
    ' · 剩 ' +
    delivery.left +
    ' 瓶 · 打烊撤走'
  )
}
function exchange(s, id, h) {
  const rack = s.syrup,
    d = rack.delivery,
    item = s.hands[h]
  if (id === '加急换糖') {
    if (d || !rack.empty) return exchangeHint(s)
    if (item) return '空手叫配送'
    if (s.money * 100 < freightCents)
      return '运费还差 ¥' + (freightCents / 100 - s.money).toFixed(2)
    post(s, '糖浆加急运费', -freightCents)
    rack.delivery = { at: s.time + deliveryTime, left: rack.empty }
    return exchangeHint(s)
  }
  if (!d || s.time < d.at) return exchangeHint(s)
  if (item?.tool !== '糖瓶' || item.count) return exchangeHint(s)
  item.count = doses
  delete item.exchange
  d.left--
  if (!d.left) delete rack.delivery
  return '换到整瓶 · 直接装泵或放回糖瓶架'
}
// Shift dates are game tuning. The seal breaks on first metered draw.
// Consignment bills each dose once, on dispensing or surrender of stale stock.
export const syrupDays = 4
export function syrupExpired(s, day = s.day) {
  const r = s.syrup
  return r.left > 0 && r.opened != null && day >= r.opened + syrupDays
}
export function syrupDate(s) {
  const r = s.syrup
  if (!r.left) return '空瓶'
  if (r.opened == null) return '未开封'
  const end = r.opened + syrupDays - 1
  return (
    '第' +
    r.opened +
    '天开 · ' +
    (s.day > end
      ? '已过期'
      : s.day === end
        ? '今天到期'
        : '用至第' + end + '天')
  )
}
export function recordDraw(s) {
  const r = s.syrup
  r.opened ??= s.day
  r.left--
  if (!r.left) delete r.opened
  post(s, '糖浆', -pumpCents)
}
export const doses = 20,
  rackSize = 5
export function syrupStore() {
  return { left: doses, full: rackSize, empty: 0 }
}
export function syrupAction(s, id, h) {
  const bottle = s.hands[h],
    rack = s.syrup
  if ((id === '糖瓶架' || id === '白糖瓶') && bottle?.tool === '糖瓶') {
    if (bottle.expired) {
      rack.empty++
      s.hands[h] = null
      return '过期糖瓶回收 · 残糖 ' + bottle.expired + ' 泵已计损'
    }
    if (bottle.count) rack.full++
    else rack.empty++
    s.hands[h] = null
    if (!bottle.count && s.rack && !rack.delivery) {
      const need = s.printer.roll.reduce(
        (sum, label) => sum + (label.void ? 0 : label.sugar || 0),
        0,
      )
      const plan = syrupPlan(s, need)
      if (plan.first)
        return '按余签 · ' + syrupAdvice(plan) + '，订奶牌下方换糖'
    }
    return bottle.count ? '整瓶归架' : '空瓶归架 · 明早换新'
  }
  if (bottle?.expired) return '过期糖瓶送回下架回收'
  if (s.clean.hands[h]) return '先洗手'
  if (id === '加急换糖' || id === '糖浆交接') return exchange(s, id, h)
  if (
    id === '白糖瓶' ||
    (id === '糖瓶架' && !rack.full && rack.delivery && rack.empty)
  ) {
    if (bottle || !rack.empty || !rack.delivery) return exchangeHint(s)
    rack.empty--
    s.hands[h] = { tool: '糖瓶', count: 0, exchange: true }
    return '拿好空瓶 · 交接架在订奶牌下方'
  }
  if (id === '糖瓶架') {
    if (bottle) return '空手取整瓶'
    if (!rack.full) return exchangeHint(s)
    rack.full--
    s.hands[h] = { tool: '糖瓶', count: doses }
    return syrupExpired(s) ? '点糖泵换下过期瓶' : '点空糖泵换瓶'
  }
  if (!bottle.count) return '空瓶放回下方糖瓶架'
  if (id !== '糖泵') return '点糖泵换瓶，或退回糖瓶架'
  // The last dose is already reserved in the metering chamber. The bottle
  // can be changed while the other hand withdraws the cup.
  if (syrupExpired(s)) {
    bottle.expired = rack.left
    s.ledger.expiredSyrup = (s.ledger.expiredSyrup || 0) + rack.left
    s.ledger.wasteSugar = (s.ledger.wasteSugar || 0) + rack.left
    post(s, '过期糖浆', -pumpCents * rack.left)
    delete rack.opened
    rack.left = bottle.count
    bottle.count = 0
    return '换下过期糖浆 ' + bottle.expired + ' 泵 · 红瓶退回下架'
  }
  if (rack.left) return '泵里还剩 ' + rack.left + ' 泵 · 用完再换'
  delete rack.opened
  rack.left = bottle.count
  bottle.count = 0
  return '新瓶装好 · 把空瓶放回下架'
}

// Pump gauge + shelf contacts. A bottle in someone's hand isn't on the rack.
// Each exchange collects every returned bottle and can carry at most one rack.
export const freightCents = 100
export function syrupPlan(s, need, day = s.day) {
  const tomorrow = day > s.day
  const pump = syrupExpired(s, day) ? 0 : s.syrup.left
  const full = tomorrow ? rackSize : s.syrup.full
  const onSite = pump + full * doses
  const delivery = tomorrow ? null : s.syrup.delivery
  const inbound = delivery?.left ?? 0
  const missing = Math.max(0, Math.ceil((need - onSite) / doses) - inbound)
  const trips = Math.ceil(missing / rackSize)
  const first = Math.min(missing, rackSize)
  const empty = tomorrow ? 0 : s.syrup.empty
  const wait = delivery ? Math.max(0, Math.ceil(delivery.at - s.time)) : 0
  return { pump, full, onSite, inbound, wait, missing, trips, first, empty }
}

// Only the shelf sensor can prompt an early call. Use printed work still
// on the roll as a lower bound, never a forecast of future customers.
export function earlyExchange(s) {
  if (
    !s.rack || s.phase !== 'service' || s.open || s.syrup.delivery || !s.syrup.empty ||
    s.money * 100 < freightCents || s.hands.some(Boolean) ||
    [s.partner, s.staff, s.prepper].some((w) =>
      w?.hands?.some((item) => item?.tool === '糖瓶'),
    )
  ) return
  const need = s.printer.roll.reduce(
    (sum, label) => sum + (label.void ? 0 : label.sugar || 0), 0,
  )
  const plan = syrupPlan(s, need)
  if (plan.first && plan.empty >= plan.first) return plan
}

export function syrupAdvice(plan) {
  const { inbound, wait, first, empty, trips } = plan
  if (inbound)
    return wait
      ? '已叫换糖 · ' + wait + ' 秒后换 ' + inbound + ' 瓶'
      : '换糖已到 · 带白瓶去换 ' + inbound + ' 瓶'
  if (!first) return ''
  if (empty >= first) return '现在叫加急 · 可换 ' + empty + ' 瓶'
  return (
    '攒到 ' +
    first +
    ' 个空瓶叫加急' +
    (trips > 1 ? ' · 至少 ' + trips + ' 趟' : '')
  )
}

// White bottles are the deposit. Never reserve a replacement in the UI.
export function bottlePairTarget(s, id) {
  if (id === '糖浆交接') return '双瓶换糖'
  if (id === '糖瓶架' || id === '白糖瓶')
    return s.hands.some(Boolean) ? '双瓶归架' : '双取白瓶'
}

export function bottleName(c) {
  if (c.expired) return '过期红瓶 ' + c.expired + ' 泵'
  return c.count ? '整瓶糖浆 ' + c.count + ' 泵' : '白色空糖瓶'
}

function bottleState(c) {
  if (!c) return '空手'
  if (c.tool !== '糖瓶') return '占手'
  return c.expired ? '红瓶' : c.count ? '整瓶' : '白瓶'
}

// A second delayed shelf click must not turn a pickup into a return.
// Other players may move interchangeable stock while the message travels.
export function bottleIntent(s, id, h) {
  if (id === '加急换糖') return s.syrup.empty + '/' + !!s.syrup.delivery
  if (id === '双瓶归架' || id === '双取白瓶' || id === '双瓶换糖')
    return s.hands.map(bottleState).join('/')
  if (id === '糖瓶架' && !s.hands[h]) return s.syrup.full ? '取整瓶' : '无整瓶'
  if (id === '糖瓶架' || id === '白糖瓶' || id === '糖浆交接' || id === '糖泵')
    return bottleState(s.hands[h])
}

export function bottlePair(s, id) {
  const rack = s.syrup
  if (id === '双瓶归架') {
    if (!s.hands.every((c) => c?.tool === '糖瓶'))
      return '两手各拿一瓶，单瓶点对应手归架'
    for (const h of [0, 1]) syrupAction(s, '糖瓶架', h)
    return '两瓶归架 · 整瓶 ' + rack.full + ' · 空瓶 ' + rack.empty
  }
  if (s.clean.hands.some(Boolean)) return '双手先洗净'
  if (id === '双取白瓶') {
    if (s.hands.some(Boolean)) return '双手先腾空'
    if (!rack.delivery) return exchangeHint(s)
    if (rack.empty < 2 || rack.delivery.left < 2)
      return '只够换一瓶，单手点白瓶'
    for (const h of [0, 1]) syrupAction(s, '白糖瓶', h)
    return '左右手各一只白瓶 · 对准交接架按空格换糖'
  }
  if (!s.hands.every((c) => bottleState(c) === '白瓶'))
    return '两手各拿一只白瓶，单瓶点对应手换糖'
  if (!rack.delivery || s.time < rack.delivery.at) return exchangeHint(s)
  if (rack.delivery.left < 2) return '只剩一瓶，单手点交接架换糖'
  for (const h of [0, 1]) syrupAction(s, '糖浆交接', h)
  return '换到两瓶 · 点糖泵装一瓶，或对准糖瓶架按空格归架'
}
