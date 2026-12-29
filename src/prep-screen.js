import { addMilkCups } from './milk-portions.js'
import { uncovered } from './lot-plan.js'
import { allHands } from './hands.js'
import { capacity as baseIce, overnightStock, cycle as iceCycle } from './ice-limits.js'
import { brewSize } from './tea-portions.js'
import { redBooking, redIndices } from './red-route.js'
import { planRedCups, redPotsFor, redPotMl, redPackCents } from './black-pot-state.js'
import { binSize } from './ice.js'
import { waitDeadline } from './wait-deadline.js'
import { openingPace, recordDelivery } from './intake.js'
import { rackPrice, rackReport, shortageReport } from './rack.js'
import { buyEquipment, cutoff } from './day.js'
import { recipe, iceNeeded } from './drinks.js'
import { visibleOffer, officeTake, officeChoices, officeItems, patience, officeName } from './office.js'
import { openingBookings, openingSchedule } from './orders.js'
import { cartonMl } from './milk-stock.js'
import { capacity, checkSeconds } from './pickup.js'
import { doses, syrupPlan, syrupAdvice, deliveryTime } from './syrup.js'
import { scoopsPerBag } from './pearl-stock.js'

export const prepPrice = 16

// The gross page previews the whole queue. Pinning keeps that scope while
// checking the till, tomorrow's orders or shelf stock.
export function queuePrep(s) {
  return s.prepPage === 'gross' || (!!s.prepPage && s.queuePrep === true)
}

function redPlans(s) {
  const occupied = officeTake(s) ? 1 : 0
  return openingBookings(
    s,
    occupied,
    s.day + Number(s.phase === 'service'),
  ).filter(({ p }) => redBooking(p))
}
function routeKey(s, id) {
  return s.phase === 'service'
    ? id === '看明早' || (id === '看备料' && s.prepPage === 'tomorrow')
    : id === '看备料'
}
function flexible(s) {
  if (s.phase !== 'prep' || !s.prepPage || s.time >= cutoff) return []
  return openingSchedule(s, officeTake(s) ? 1 : 0).filter(o => o.later > o.regular)
}
// Compare the same confirmed bookings at both pickup choices. A deadline
// constrains every cup due by then, including ties. No future walk-ins.
// An extra block of work before all bookings consumes slack on every
// deadline. The tightest rate and the smallest time buffer can differ.
function openingLoad(orders, later, book) {
  const seconds = book.secondsPerCup || 10
  const jobs = orders.map(o => {
    const pickupAt = later ? o.later : o.regular
    return { guest: o.guest, qty: o.qty, pickupAt, due: o.due - o.wait + pickupAt }
  }).sort((a, b) => a.due - b.due)
  let cups = 0, peak, spare = Infinity, wait = Infinity
  for (const job of jobs) {
    cups += job.qty
    if (!peak || job.due * peak.cups < peak.due * cups)
      peak = { guest: job.guest, due: job.due, cups }
    spare = Math.min(spare, job.due - cups * seconds)
    if (book.secondsPerCup && book.protectWait)
      wait = Math.min(wait, waitDeadline(job) - cups * seconds)
  }
  // Cancellation is strict, the wait review threshold is inclusive.
  const margin = book.secondsPerCup ? book.margin || 0 : 0
  const extra = Math.min(Math.ceil((spare - margin) / seconds) - 1, Math.floor(wait / seconds))
  return { ...peak, extra, spare, wait }
}
export function openingPressure(s) {
  if (!s.prepPage || s.phase !== 'prep' || s.time >= cutoff) return []
  const qty=officeTake(s)
  const orders=openingSchedule(s,qty ? 1 : 0)
  if (!orders.some(o=>o.later>o.regular)) return []
  const office=visibleOffer(s)
  if (qty && office) orders.push({
    guest:officeName(office.qty,office.catering),qty,wait:0,regular:0,later:0,
    due:patience(qty,office.catering),
  })
  const active=s.book.staggerDay===s.day
  const describe=(later)=>{
    const { guest, due, cups, extra, spare, wait } = openingLoad(orders, later, s.book)
    const room = spare <= 0 ? '预订有撤单风险'
      : wait < 0 ? '预订有久等风险'
      : extra > 0 ? '可先做约 ' + extra + ' 杯' : '先做预订'
    return (later===active?'▶ ':'　')+(later?'错峰':'原约')+' · '+guest+' 撤单前累计交 '+
      cups+' 杯 / '+due+' 秒 · 每分钟约 '+(60*cups/due).toFixed(1)+' 杯 · '+room
  }
  const b = s.book
  const basis = b.secondsPerCup
    ? b.secondsPerCup + ' 秒档' + (b.margin ? ' · 留 ' + b.margin + ' 秒' : '') + (b.protectWait ? ' · 保口碑' : '')
    : '假设每杯 10 秒，未开按时接单'
  return ['开门前试算 · ' + basis + ' · 仅算预订，开门散客也占余量', describe(false), describe(true)]
}
function windowsText(plans, field) {
  return plans.map(o => o.guest + ' ' + o[field] + '秒').join('、')
}
export function redRouteStamp(s, id, h) {
  if (id === '错峰取餐')
    return JSON.stringify([s.day, s.phase, s.book.staggerDay,
      flexible(s).map(o => [o.guest, o.p.reservedFrom, o.qty, o.later])])
  if (h !== 1 || !s.prepPage || !routeKey(s, id)) return
  const plans = redPlans(s)
  if (plans.length)
    return JSON.stringify([
      s.day,
      s.phase,
      ...plans.map(({ p }) => [p.reservedFrom, !!p.groupRed]),
    ])
}
export function prepKeyHint(s, id) {
  if (id === '错峰取餐') {
    const plans = flexible(s)
    const active = s.book.staggerDay === s.day
    if (!plans.length) return active ? '暂无可错峰接龙 · 右键取消今天的安排' : '第二单起，街坊接龙满12杯可错峰 · 固定活动照旧'
    return (active ? '已错峰' : '左键约错峰') +
      ' · 开门后 ' + windowsText(plans, 'later') +
      '\n' + (active ? '右键恢复 · ' : '') + 'Tab 看插单余量 · 仅今天 · 改菜单后重排，早做可能放过期'
  }
  const plan = routeKey(s, id) && redPlans(s)[0]
  if (plan)
    return (
      (id === '看备料' && s.phase === 'service'
        ? '左键看待交杯'
        : '左键看预订') +
      ' · 右键' +
      (plan.p.groupRed ? '恢复接龙签序' : '红茶按款出签，保留杯号')
    )
  switch (id) {
    case '固定合算':
      return s.queuePrep
        ? '整队备料已固定 · 右键取消，回到按单泡茶'
        : '左键固定合算 · 翻页也按整队备茶、奶和珍珠'
    case '装备料屏':
      return '备料屏 ¥' + prepPrice + ' · 汇总预订和余签，不盘库存'
    case '看明早':
      return '明早预订合算 · 改菜单或回复后重算'
    case '看备料':
      return '按预订或待交杯合算 · 不扣库存'
    case '看余签':
      return '只算签机里的单，含待印签'
    case '回订单':
      return s.queuePrep
        ? '回订单 · 已固定整队备料'
        : '回订单 · 可在同处固定整队备料'
  }
}

export function pressPrepKey(s, h, id) {
  if (s.hands[h]) return '空手操作备料键'
  if (id === '装备料屏') {
    if (s.prepPage) return '本店已装备料屏'
    if (s.money < prepPrice) return '备料屏需要 ¥' + prepPrice
    buyEquipment(s, '备料屏', 100 * prepPrice)
  } else if (!s.prepPage) return '先加装备料屏'
  if (id === '错峰取餐') {
    if (s.phase !== 'prep' || s.time >= cutoff) return '只能开门前约错峰'
    const plans = flexible(s)
    if (h === 1) delete s.book.staggerDay
    else if (plans.length) s.book.staggerDay = s.day
    else return '没有能晚点取的街坊接龙'
    return (h === 1 ? '恢复原约' : '已约错峰') +
      (plans.length ? ' · 开门后 ' + windowsText(plans, h === 1 ? 'regular' : 'later') : '')
  }
  if (h === 1 && routeKey(s, id)) {
    const plans = redPlans(s)
    if (plans.length) {
      s.prepPage = s.phase === 'service' ? 'tomorrow' : 'gross'
      const before = redPotsFor(prepDemand(s))
      const group = !plans[0].p.groupRed
      for (const { p } of plans) {
        if (group) p.groupRed = true
        else delete p.groupRed
      }
      return (
        (group ? '红茶按款 · 保留杯号' : '已恢复接龙签序') +
        ' · 红茶 ' +
        before +
        ' → ' +
        redPotsFor(prepDemand(s)) +
        ' 壶'
      )
    }
  }
  if (id === '固定合算') {
    if (s.prepPage !== 'orders') return '先回订单，再设置合算'
    if (h === 1) {
      delete s.queuePrep
      return '已取消固定 · 看备料时仍会合算'
    }
    s.queuePrep = true
    return '已固定合算 · 翻页和隔天仍按整队备料'
  }
  if (id === '算缺口') {
    if (!s.rack) return '先装货架感应'
    s.prepPage = 'shortage'
    return '按预订日算补订款 · Tab 查明细，未下单'
  }
  if (id === '货架感应') {
    if (!s.rack) {
      if (s.money < rackPrice) return '货架感应需要 ¥' + rackPrice
      buyEquipment(s, '货架感应', 100 * rackPrice)
      s.rack = true
    }
    s.prepPage = 'rack'
    return '上排看架上，下排看配送 · 还得自己搬'
  }
  if (id === '看余签' && s.phase !== 'service') return '开门出签后才有余签'
  if (id === '看明早') {
    if (s.phase !== 'service') return '开门前直接看备料'
    s.prepPage = 'tomorrow'
    return '明早预订 · 随菜单和团单回复更新'
  }
  s.prepPage = id === '回订单' ? 'orders' : id === '看余签' ? 'roll' : 'gross'
  if (id === '装备料屏' && s.phase === 'service') recordDelivery(s, 0)
  return s.prepPage === 'orders'
    ? '已切回订单'
    : s.prepPage === 'roll'
      ? '含待印签，撕下就不计'
      : '按配方合算，库存还得自己看'
}

// Opening estimates only include promises visible to the player. The
// unannounced office walk-in still takes a spot at the counter.
export function prepDemand(s, milkWindows) {
  return forecast(s, null, milkWindows).total
}
function forecast(s, promises, milkWindows, groupOverride) {
  let firstCheck, position, bags = 0
  function beginOrder(wait) {
    firstCheck = s.time + wait + checkSeconds
    position = 0
  }
  const total = {
    cups: 0,
    tea: 0,
    milk: 0,
    pearls: 0,
    fruit: 0,
    sugar: 0,
    ice: 0,
  }
  function add(line, n = 1) {
    const r = recipe(line)
    total.cups += n
    if (r.black) planRedCups(total, r.tea, n)
    else total.tea += n * r.tea
    total.milk += n * (r.milk || 0)
    if (milkWindows && firstCheck != null) {
      if (r.milk) {
        for (let i = position; i < position + n;) {
          const count = Math.min(position + n - i, capacity - i % capacity)
          const at = firstCheck + Math.floor(i / capacity) * checkSeconds
          const last = milkWindows.at(-1)
          if (last?.at === at) last.need += count * r.milk
          else milkWindows.push({ at, need: count * r.milk })
          i += count
        }
      }
      position += n
    }
    total.pearls += n * (r.pearls || 0)
    total.fruit += r.fruit ? n : 0
    if (r.lemon) total.lemon = (total.lemon || 0) + n
    total.sugar += n * (line.sugar || 0)
    total.ice += iceNeeded(line) * n
  }
  const tomorrow =
    (s.prepPage === 'tomorrow' || s.prepPage === 'shortage') &&
    s.phase === 'service'
  if (s.phase === 'prep' || tomorrow) {
    if (!tomorrow && s.time >= cutoff) return { total, bags }
    const office = visibleOffer(s)
    if (office?.take && !s.book.off?.melon) {
      promises?.push({
        guest: officeName(office.qty, office.catering), start: 0,
        qty: office.take, due: patience(office.take, office.catering),
      })
      bags += Math.ceil(office.take / capacity)
      beginOrder(0)
      const items = officeItems(office)
      if (items) items.forEach((line) => add(line))
      else add({ drink: 'melon', ice: !office.catering }, office.take)
    }
    const officeSlot = officeTake(s) ? 1 : 0
    for (const { p, flavours, copies, guest, qty, wait, due } of openingSchedule(
      s,
      officeSlot,
      s.day + Number(tomorrow),
    )) {
      beginOrder(wait)
      promises?.push({ guest, qty, pickupAt: wait, due })
      // Orders cannot share a bag, even at the same pickup window.
      bags += Math.ceil((flavours.length * copies) / capacity)
      if (redBooking(p) ? (groupOverride ?? p.groupRed) : p.groupRed) {
        for (const i of redIndices(flavours)) add(flavours[i], copies)
      } else for (const line of flavours) add(line, copies)
    }
  } else if (s.prepPage === 'roll') {
    for (const l of s.printer.roll) if (!l.void) add(l)
  } else
    for (const o of s.book.queue) {
      if (o.items) {
        if (o.groupRed) {
          for (const i of redIndices(o.items))
            if (!o.items[i].done) add(o.items[i])
        } else for (const line of o.items) if (!line.done) add(line)
      } else add(o, o.left)
    }
  return { total, bags }
}
function shortages(s, promises) {
  const { total, bags } = forecast(s, promises)
  const report = shortageReport(s, total, bags)
  report.route = openingRoute(s, total, s.phase === 'service')
  return report
}

// Rebuild even the reservation queue: declining frees a counter slot.
// Only the expanded terminal needs the extra calculations.
export function compareOrders(s) {
  const offer = visibleOffer(s)
  if (s.prepPage !== 'shortage' || !s.rack || !offer || s.book.off?.melon)
    return []
  return officeChoices
    .filter((take) => take <= offer.qty)
    .map((take) => {
      const preview = { ...s, book: { ...s.book, office: { ...offer, take } } }
      const promises = []
      const report = shortages(preview, promises)
      return {
        take,
        selected: take === offer.take,
        pace: openingPace(promises, s.book.secondsPerCup),
        cups: report.quote.cups.need,
        quote: report.quote,
      }
    })
}
// Recipe quantities and minimum batch sizes, never a reading of open stock.
export function batchPlan(demand, s) {
  const { tea, milk, pearls, black = 0 } = demand
  const pots = redPotsFor(demand)
  const brew = brewSize(s, tea)
  const bags = Math.ceil(pearls / scoopsPerBag)
  return {
    brew,
    bags,
    water: brew + bags + pots,
    ...(pots ? { redPots: pots, redSpare: pots * redPotMl - black } : {}),
    tea: brew * 1000 - tea,
    milk: Math.ceil(milk / cartonMl) * cartonMl - milk,
    pearls: bags * scoopsPerBag - pearls,
  }
}
// Snapshot only accepted opening orders. Recalculate explicitly after
// changing the menu. Don't silently extend a running batch for walk-ins.
export function plannedWater(s) {
  if (!s.prepPage || s.phase !== 'prep') return 0
  return batchPlan(prepDemand(s), s).water
}
// A load count from recipe totals, not a sensor on a bucket in transit.
// Empty bins tomorrow, current bin today. Make no promises about ice production.
function openingRoute(s, demand, tomorrow) {
  const { water } = batchPlan(demand, s)
  const target = tomorrow ? null : s.boiler.limit
  const lines = []
  if (target != null && target !== water)
    lines.push(
      '烧水机仍按 ' +
        target +
        ' 升 · ' +
        (water
          ? '现需 ' + water + ' 升，Shift 点下牌重设'
          : '预订已清空，点下牌恢复自动补水'),
    )
  else if (target != null)
    lines.push(
      '已设 ' +
        target +
        ' 升 · ' +
        (s.boiler.hold ? '已停补' : '烧够停补') +
        '，散单缺水点下牌恢复',
    )
  else if (water)
    lines.push(
      (tomorrow ? '明早' : '开早') +
        '按住 Shift 点烧水机下牌，按预订烧 ' +
        water +
        ' 升 · 改单后重设',
    )
  const gap = demand.ice - (tomorrow ? 0 : s.ice.bin)
  if (gap > binSize && !s.maker) {
    if (gap > baseIce) {
      const stock = tomorrow ? overnightStock(s) : s.ice.reserve
      const missing = gap - stock
      const wait = missing > 0 ? (tomorrow ? iceCycle : s.ice.remaining) + (Math.ceil(missing / 6) - 1) * iceCycle : 0
      lines.push('后机' + (tomorrow ? '按今晚收班' : '现存') + stock + ' 份' + (wait ? ' · 连续腾仓，最早 ' + Math.ceil(wait) + ' 秒出齐' : ' · 够这批'))
    }
    lines.push(
      '前台还缺 ' +
        gap +
        ' 份冰 · 空手点后场制冰机，按满桶 ' +
        binSize +
        ' 份算，至少提 ' +
        Math.ceil(gap / binSize) +
        ' 趟',
    )
    if (demand.fruit)
      lines.push('切完瓜，趁第一桶茶浸泡清果皮、扎袋送后场，回来洗手提篮')
  }
  return lines
}
export function batchLines(plan) {
  if (!plan) return []
  const spare = [
    plan.tea && (plan.redPots ? '茉莉 ' : '茶 ') + plan.tea + ' ml',
    plan.redSpare && '红茶尾量共 ' + plan.redSpare + ' ml',
    plan.milk && '奶 ' + plan.milk + ' ml',
    plan.pearls && '珍珠 ' + plan.pearls + ' 勺',
  ].filter(Boolean)
  return [
    '预订用热水 ' +
      plan.water +
      (plan.redPots
        ? ' 升 · 按签红茶 ' + plan.redPots + ' 壶，茉莉 '
        : ' 升 · 泡茶 ') +
      plan.brew +
      ' 升' +
      (plan.bags ? '，煮珠 ' + plan.bags + ' 升' : ''),
    '按大盒奶开料 · ' +
      (spare.length ? '预计剩余 ' + spare.join('、') : '茶、奶、珍珠无余量'),
    ...(plan.redSpare >= redPotMl
      ? ['红壶尾量不能拼壶，取件时间允许时试试同款连做']
      : []),
    ...(plan.milk >= cartonMl / 2
      ? [
          '最后一盒换小盒，预计余奶 ' +
            (plan.milk - cartonMl / 2) +
            ' ml · 先看柜里日期',
        ]
      : []),
    ...(plan.bags === 3 ? ['三袋干珠 · 先煮半锅分装三勺，洗锅再煮整锅'] : []),
    '按标准配方估算，未扣库存和在制品',
  ]
}
// Printed order only. A torn strip may already have been dosed, so never
// infer a bottle shortage from the whole undelivered queue.
function sugarWatch(s, sugar, tomorrow) {
  if (
    !s.rack ||
    !sugar ||
    (s.phase === 'service' && !tomorrow && s.prepPage !== 'roll')
  )
    return
  const p = syrupPlan(s, sugar, s.day + Number(tomorrow))
  if (p.onSite >= sugar) return
  let stop = ''
  if (s.phase === 'service' && !tomorrow) {
    let left = p.onSite
    for (const l of s.printer.roll) {
      if (l.void) continue
      left -= l.sugar || 0
      if (left < 0) {
        stop = '#' + l.id + ' 第' + l.n + '杯'
        break
      }
    }
  }
  const action = syrupAdvice(p)
  return {
    warning: (stop ? stop + ' 前补糖' : '糖浆需补货') + ' · ' + action,
    lines: [
      '糖泵可用 ' +
        p.pump +
        ' 泵 ＋ ' +
        (tomorrow ? '明早' : '架上') +
        p.full +
        ' 瓶 ＝ ' +
        p.onSite +
        ' 泵 · 按' +
        (stop ? '余签顺序，未计手持瓶和已撕签' : '开门预订，未计手持瓶'),
      (stop ? stop + ' 前补糖 · ' : '') + action,
      ...(p.trips
        ? [
            '还要换 ' +
              p.missing +
              ' 瓶 · 每趟 ' +
              deliveryTime +
              ' 秒，运费 1 元 · 空瓶先退下架',
          ]
        : []),
    ],
  }
}
export function openMilkPlan(s, windows) {
  const lots = [{ amount: s.kitchen.milk, until: s.kitchen.milkUntil }]
  addMilkCups(s, lots)
  for (const c of allHands(s))
    if (c?.tool === '定量奶壶') lots.push({ amount: 130 * c.count, until: c.until })
  const need = windows.reduce((n, w) => n + w.need, 0)
  const available = lots.reduce((n, l) => n + (l.until > s.time ? l.amount : 0), 0)
  const gap = uncovered(windows, lots)
  return { gap, short: Math.min(need, available) - (need - gap) }
}

export function prepReport(s) {
  if (!s.prepPage || s.prepPage === 'orders' || s.phase === 'closed') return
  if (s.prepPage === 'rack' && s.rack) return rackReport(s)
  if (s.prepPage === 'shortage' && s.rack) return shortages(s)
  const windows = []
  const demand = prepDemand(s, windows)
  const short = s.phase === 'prep' && windows.length && openMilkPlan(s, windows).short
  const { cups, tea, black, milk, pearls, fruit, lemon, sugar, ice } = demand
  const tomorrow = s.prepPage === 'tomorrow'
  const watch = sugarWatch(s, sugar, tomorrow)
  const mode = tomorrow
    ? '明早预订'
    : s.phase === 'prep'
      ? '开门预订'
      : s.prepPage === 'roll'
        ? '未取签'
        : '待交杯'
  const red = (tomorrow || s.phase === 'prep') && black && redPlans(s)[0]
  // Compare the whole morning. The tail of an earlier order can change
  // how many pots either sequence needs. Never toggle a live reservation.
  const compare = []
  if (red) {
    const group = !red.p.groupRed
    const other = forecast(s, null, null, group).total
    const saved = redPotsFor(demand) - redPotsFor(other)
    compare.push(
      (group ? '改按款' : '恢复接龙') + '预计 ' + redPotsFor(other) + ' 壶 · ' +
      (saved ? (saved > 0 ? '少用' : '多用') + Math.abs(saved) +
        ' 升水、滤包 ¥' + Math.abs(saved) * redPackCents / 100 : '滤包用量不变') +
      '，未计手接尾茶',
    )
  }
  const note = red
    ? red.p.groupRed
      ? '红茶按款 · 原杯号不变'
      : '红茶按接龙 · 右键按款出签'
    : tomorrow
      ? s.book.queue.some((o) => o.admin)
        ? '小叶还没交单 · 暂不算她的新单'
        : '按当前菜单和回复 · 不含散客'
      : s.phase === 'prep'
        ? '按当前上架与承接量 · 不含散客'
        : s.prepPage === 'roll'
          ? '含待印签 · 撕下即扣，退签加回'
          : '含在制和已装袋 · 交付后扣除'
  return {
    ...(watch ? { risk: watch.warning, sugarLines: watch.lines } : {}),
    route: tomorrow || s.phase === 'prep'
      ? [...compare, ...openingRoute(s, demand, tomorrow)] : [],
    batch:
      cups && (tomorrow || s.phase === 'prep') ? batchPlan(demand, s) : undefined,
    title: mode + '  /  ' + cups + ' 杯',
    cells: [
      black
        ? ['茶底 ml', '茉莉 ' + tea, '红茶 ' + black]
        : ['茶底', tea + ' ml', brewSize(s, tea) + ' 升份'],
      ['鲜奶', milk + ' ml', ...(short ? ['临期 ' + short + 'ml', true] : [Math.ceil(milk / cartonMl) + ' 大盒'])],
      [
        '珍珠',
        pearls + ' 勺',
        '干珠 ' + Math.ceil(pearls / scoopsPerBag) + ' 袋',
      ],
      lemon
        ? ['水果', '瓜 ' + fruit + ' 份', '柠檬 ' + lemon + ' 份']
        : [
            '西瓜',
            fruit + ' 份',
            fruit && fruit % 5 > 0 && fruit % 5 <= 2
              ? (fruit > 5 ? Math.floor(fruit / 5) + '大+' : '') + '1小瓜'
              : Math.ceil(fruit / 5) + ' 颗大瓜',
          ],
      [
        '糖浆',
        sugar + ' 泵',
        Math.ceil(sugar / doses) + ' 瓶',
        ...(watch ? [true] : []),
      ],
      ['冰块', ice + ' 份', '按杯签'],
    ],
    note: note + ' · 未扣库存',
  }
}
