import { markOpening } from './opening-notes.js'
import { brewSize } from './tea-portions.js'
import { basketSeconds, basketHint } from './basket-cycle.js'
import { blackStage, redDeadline, redLiftLeft } from './black-pot-state.js'
import { discardTank, loseTea } from './tea-loss.js'
import { drawWater, waterHint, secondsPerLitre } from './boiler.js'
import { buyEquipment, post } from './day.js'
import { teaExpired, teaWindow, emptyTeaMl } from './freshness.js'

// Compressed shop time. The holding deadline starts at extraction, even if
// the player delays lifting the basket.
export const teaCentsPerLitre = 100
export const liftPrice = 36
export function tapRate(s) {
  return s.trickle ? 24 : 80
}
// Allow the same reaction time in the guide and the recipe comparison.
export function closeNow(s, tea, target) {
  return tea + tapRate(s) * 0.125 >= target - 1e-8
}
// Fictional closed-loop wash. The packet and its hot water wait above
// the vessel until the separate waste line has drained.
export const tankCycle = 3
export function washLeft(tank, now) {
  return Math.max(0, (tank.washUntil ?? 0) - now)
}
export function tankStage(tank, now) {
  const left = washLeft(tank, now)
  return left > 2 ? '桶壁冲洗' : left > 0.5 ? '桶阀消毒' : left > 0 ? '废水排空' : ''
}
export function washExpired(shop, tank) {
  if (teaExpired(tank, shop.time)) {
    tank.washUntil = shop.time + tankCycle
    const key = tank === shop ? 'mainWashes' : 'reserveWashes'
    shop.ledger[key] = (shop.ledger[key] ?? 0) + 1
  }
  return washLeft(tank, shop.time)
}
export const extraction = 8
export const liftWarning = 8
const grace = 40
export function bitter(s, now = s.time) {
  return s.steepedAt != null && now + 1e-9 >= s.steepedAt + grace
}
export function liftRemaining(s, now = s.time) {
  if (s.steepedAt == null) return null
  return bitter(s, now) ? 0 : Math.ceil(s.steepedAt + grace - now - 1e-9)
}
// Count actual basket movements, never a click, a failed attempt or a reload.
function basketRecord(shop, tank) {
  const daily = (shop.ledger.baskets ??= {})
  const key = tank === shop ? 'main' : 'reserve'
  return (daily[key] ??= { manual: 0, automatic: 0, bitter: 0 })
}
// The motor owns its lifetime reading. Receipts retain a value snapshot
// even after the next shift or the oldest receipt rolls out of history.
function recordMotor(shop, tank, purchased = false) {
  const row = basketRecord(shop, tank)
  if (purchased) {
    row.purchased = true
    tank.liftMeter = { paid: 100 * liftPrice, cycles: 0, from: shop.day }
  } else {
    const meter = (tank.liftMeter ??= { cycles: 0, from: shop.day })
    meter.cycles++
    row.automatic++
  }
  row.meter = { ...tank.liftMeter }
}
export function liftHint(tank) {
  if (!tank.autoLift)
    return '自动提篮 ¥' + liftPrice + ' · 到点提篮，湿茶包仍要取出'
  const m = tank.liftMeter
  return (
    (m?.paid ? '装机后' : '接档后') +
    '自动提篮 ' +
    (m?.cycles ?? 0) +
    ' 次 · 湿茶包仍要取出'
  )
}
function lift(s, shop) {
  if (s === shop && shop.prepper) {
    delete shop.prepper.liftOpening
    delete shop.prepper.liftRefill
  }
  const batch = s.batch ?? 3000
  const spoiled = bitter(s, shop.time)
  const record = basketRecord(shop, s)
  if (spoiled) {
    record.bitter += batch
    loseTea(shop.ledger, 'bitter', batch)
  } else {
    record.manual++
    if (s === shop) markOpening(shop, 'lift')
    s.tea = batch
    s.teaDate = s.steepedAt + teaWindow
  }
  s.leaves.spent = true
  s.steepedAt = null
  return spoiled
    ? '泡苦了，弃茶 ' + batch + ' ml · 到桶顶取茶渣'
    : '滤篮提起 · 茉莉茶 ' + batch + ' ml'
}
export function advanceBrew(s, dt, shop = s) {
  const now = shop.time
  if (!s.brew) return
  const readyAt = now - dt + s.brew
  s.brew = Math.max(0, s.brew - dt)
  if (s.brew > 1e-9) return
  s.brew = 0
  s.steepedAt = readyAt
  if (s.autoLift) {
    recordMotor(shop, s)
    if (s === shop) markOpening(shop, 'lift', readyAt)
    s.tea = s.batch ?? 3000
    s.teaDate = readyAt + teaWindow
    s.leaves.spent = true
    s.steepedAt = null
  }
}
// Compare actual deadlines before rounding for display. A lost batch can wait.
export function liftQueue(s) {
  const queue = []
  function add(tank, id, name) {
    if (tank?.steepedAt == null || tank.flow) return
    const left = liftRemaining(tank, s.time)
    queue.push({ id, name, left, due: left ? tank.steepedAt + grace : Infinity })
  }
  add(s, '泡茶', '主桶')
  add(s.reserve, '备茶桶', '备桶')
  if (blackStage(s) === '提篮')
    queue.push({
      id: '泡红茶', name: '红壶', left: redLiftLeft(s), due: redDeadline(s),
    })
  return queue.sort((a, b) => a.due - b.due)
}
export function basketAlert(s) {
  return liftQueue(s)
    .filter(({ left }) => left > 0 && left <= liftWarning)
    .map(({ name, left }) => name + ' ' + left + ' 秒')
    .join(' · ')
}
export function brewStatus(s, now = s.time) {
  if (tankStage(s, now)) return tankStage(s, now) + (s.brew ? " · 排净再浸泡" : " · 独立排污")
  if (s.brew)
    return (
      (s.batch ?? 3000) +
      ' ml · 浸泡 ' +
      Math.ceil(s.brew) +
      's' +
      (s.autoLift ? ' · 自动提篮' : ' · 绿灯提篮')
    )
  if (s.steepedAt != null)
    return bitter(s, now)
      ? '茶已泡苦 · 点桶弃茶'
      : '空手点桶提篮 · 还剩 ' + liftRemaining(s, now) + ' 秒'
  return '余茶 ' + Math.round(s.tea) + ' ml'
}
export function brewAction(shop, id, h, s = shop) {
  if (shop.reserve?.flow && id !== '取茶渣') return '备茶下放中'
  const packet = shop.hands[h]?.tool === '茶包'
  if (shop.hands[h] && !packet) return '腾一只手操作茶桶'
  if (id === '自动提篮') {
    if (s.autoLift) return '已安装 · 浸泡结束自动提篮'
    if (s.brew || s.steepedAt != null) return '提起滤篮再安装'
    if (shop.money < liftPrice)
      return '自动提篮器还差 ¥' + (liftPrice - shop.money).toFixed(2)
    buyEquipment(
      shop,
      shop === s ? '主桶提篮器' : '备桶提篮器',
      100 * liftPrice,
    )
    recordMotor(shop, s, true)
    s.autoLift = true
    return '已装好 · 绿灯亮起自动提篮'
  }
  if (id === '取茶渣' && !s.leaves.spent)
    return s.leaves.rinse ? basketHint(s.leaves) : '提篮后再取湿茶包'
  if (s.brew) return brewStatus(s, shop.time)
  if (s.steepedAt != null) return packet ? '空手点桶提篮' : lift(s, shop)
  if (s.leaves.spent) {
    if (packet || id !== '取茶渣') return '先空手点桶顶取茶渣'
    shop.hands[h] = { tool: '湿茶包', count: 1 }
    s.leaves.spent = false
    s.leaves.rinse = basketSeconds
    return '湿茶包送左端倒掉 · 滤篮冲洗中'
  }
  if (s.leaves.rinse) return '滤篮冲洗中 · 还能接茶'
  if (!packet) return '先在桶右侧取茉莉茶包'
  if (
    (s === shop && (shop.jug?.running || shop.open)) ||
    (s.tea >= 270 && !teaExpired(s, shop.time))
  )
    return '桶里还有茶，先用完再泡'
  if (s === shop && s.loader?.packet) return '预投仓已有茶包，先取回或等它投茶'
  const litres = shop.hands[h].litres ?? 3
  return startBatch(shop, s, litres, h)
}
function startBatch(shop, s, litres, h) {
  const shortage = drawWater(shop, litres)
  if (shortage) return shortage
  if (s === shop && shop.prepper) delete shop.prepper.startTea
  const delay = washExpired(shop, s)
  const discarded = Math.round(s.tea)
  discardTank(shop, s, 'replaced')
  s.tea = 0
  s.teaDate = null
  if (h != null) shop.hands[h] = null
  if (s === shop) markOpening(shop, 'steep')
  s.brew = extraction + delay
  s.batch = litres * 1000
  post(shop, '茶底', -teaCentsPerLitre * litres)
  return (
    (discarded ? '弃尾 ' + discarded + ' ml · ' : '') + brewStatus(s, shop.time)
  )
}

// Spring-return drain. A frame of contact cannot throw away a whole tank.
export function drainTea(s, h, contact, staff = false) {
  if (s.hands[h]) return '空手按住排茶'
  if (s.clean.hands[h]) return '先洗手'
  if (s.open || s.jug?.running || s.reserve?.flow) return '先停出茶和下放'
  if (!s.tea) return '主桶已空'
  const seconds = Math.min(0.1, contact, s.time - (s.ledger.lastDrain ?? -1))
  if (!(seconds > 0)) return ''
  const amount = Math.min(s.tea, seconds * 1000)
  s.ledger.lastDrain = s.time
  discardTank(s, s, staff ? 'staffDrain' : 'drained', amount)
  if (!staff) s.ledger.drained = (s.ledger.drained || 0) + amount
  if (s.tea - amount < emptyTeaMl) washExpired(s, s)
  s.tea -= amount
  if (s.tea < emptyTeaMl) {
    s.tea = 0
    s.teaDate = null
  }
  return '排茶 · 主桶余 ' + Math.round(s.tea) + ' ml'
}

export const loaderPrice = 48
export const loaderKeys = ['装预投仓', '预投茶包', '取回预投']
export function loaderHint(s) {
  if (!s.autoLift) return '先安装主桶自动提篮器'
  if (!s.loader)
    return '预投仓 ¥' + loaderPrice + ' · 提前放一批干茶，空桶自动投'
  const n = s.loader.packet?.litres
  if (!n) return '持茶包预投 0.5～3 升 · 主桶用空、滤篮洗净后自动取热水'
  const why = s.brew
    ? '本桶浸泡中'
    : s.leaves.spent
      ? '先取茶渣'
      : s.leaves.rinse
        ? '滤篮冲洗中'
        : teaExpired(s)
          ? '主桶茶已过期 · 按住排茶'
          : s.reserve?.flow
            ? '备茶下放中'
            : s.tea
              ? '等主桶用空'
              : waterHint(s, n)
  return '已放 ' + n + ' 升份 · ' + why + ' · 空手点仓取回'
}
export function useLoader(s, id, h) {
  if (!s.autoLift || s.clean.hands[h])
    return !s.autoLift ? '先装主桶提篮器' : '先洗手'
  const c = s.hands[h]
  if (id === '装预投仓' && !s.loader) {
    if (c) return '空手安装预投仓'
    if (s.money < loaderPrice)
      return '预投仓还差 ¥' + (loaderPrice - s.money).toFixed(2)
    buyEquipment(s, '预投仓', loaderPrice * 100)
    s.loader = {}
    if (s.prepper) delete s.prepper.handBrew
  } else if (
    id === '预投茶包' &&
    s.loader &&
    !s.loader.packet &&
    c?.tool === '茶包'
  ) {
    s.loader.packet = { ...c, litres: c.litres ?? 3 }
    s.hands[h] = null
    return '干茶已入仓 · 投茶时再扣款'
  } else if (id === '取回预投' && s.loader?.packet && !c) {
    s.hands[h] = s.loader.packet
    delete s.loader.packet
    return '取回干茶包 · 可退回茶架'
  }
  return loaderHint(s)
}
// An unopened packet owns a rack slot until water is drawn. Only one batch
// can be armed, so there is at most one extra start boundary in a tick.
export function loaderWait(s, rate) {
  const n = s.loader?.packet?.litres
  const b = s.boiler
  if (
    !n ||
    !s.autoLift ||
    !b.on ||
    s.brew ||
    s.steepedAt != null ||
    s.leaves.spent ||
    s.reserve?.flow
  )
    return Infinity
  if ((s.tea && !rate) || (b.hold && b.litres < n)) return Infinity
  return Math.max(
    s.tea ? s.tea / rate : 0,
    s.leaves.rinse,
    (n - b.litres) * secondsPerLitre - b.progress,
  )
}
export function fireLoader(s) {
  const n = s.loader?.packet?.litres
  if (!n || s.open || s.jug?.running || loaderWait(s, 0) > 0) return
  startBatch(s, s, n)
  s.loader.firedAt = s.time
  s.loader.day = s.day
  delete s.loader.packet
  const log = (s.ledger.preloaded ??= { batches: 0, litres: 0 })
  log.batches++
  log.litres += n
}

// Retrospective only. A reserve transfer breaks the link between the last
// packet and the main tank. Count even spills as draws, never as savings.
export function lastBrewReview(s) {
  if (
    s.reserve ||
    ![500, 1000, 1500, 2000, 2500, 3000].includes(s.batch) ||
    !(s.tea > 0 && s.tea <= s.batch)
  )
    return
  const drawn = s.batch - s.tea
  const needed = brewSize(s, drawn)
  const saved = s.batch / 1000 - needed
  if (saved <= 0) return
  return {
    litres: s.batch / 1000,
    drawn: Math.ceil(drawn - 1e-7) || 0,
    needed,
    cents: saved * teaCentsPerLitre,
  }
}
