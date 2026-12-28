import { unpackHint } from './unpack.js'
import {
  receiveAhead,
  milkPurchase,
  milkPrice,
  smallMilkPrice,
} from './milk-stock.js'
import {
  dryMoving,
  dryLead,
  boxPrice,
  shelfLimit,
  scoopsPerBag,
} from './pearl-stock.js'
import { pearlGap } from './staff-dry.js'
import { caseBalance } from './case-budget.js'
import {
  boilSeconds,
  restTime,
  recipe,
  teaTarget,
  traySize,
  transferBlock,
  trayHeld,
  pearlDeadline,
} from './drinks.js'
import { weightHold } from './bag-scale.js'
import { bulk, schedule, checkAdvice } from './pickup.js'
import { blank } from './stage-guide.js'
import { nextLabel } from './labels.js'
import { openingLane } from './opening-note.js'
import { shortCup } from './valve-risk.js'
import { flagged } from './freshness.js'

// A ticket stays on the real roll. The upstream seat can start a second
// walk-in when the first cup is on the shared pad or in the peer's hands.
function direct(o) {
  return (
    o?.qty === 1 &&
    o.left === 1 &&
    !o.items &&
    o.riderAt == null &&
    o.pickupAt == null &&
    !o.remakes?.[1]
  )
}
function relayDrink(o) {
  return direct(o) && ['melon', 'jasmine'].includes(o.drink)
}
function matches(c, order) {
  return order && c?.label?.id === order.id && !c.label.void
}
// Both seats must be able to recover a missed shutoff. A cup exactly at
// the line still belongs to the person waiting to close the tap.
function tapRisk(s) {
  const c = s.slots[1]
  return (
    s.open &&
    (!c ||
      c.lid ||
      !c.label ||
      flagged(s, c) ||
      shortCup(s) ||
      c.tea > teaTarget(c) + 1e-6)
  )
}
export function pairContext(s, seat, continuous, early = true) {
  if (seat == null || !s.partner) return
  const lane = openingLane(s, seat)
  const head = s.book.queue[0]
  const context = { seat, lane, head, continuous, early }
  if (!continuous || s.phase !== 'service') return context
  // Keep the two stations staffed when the queue sorts a short walk-in
  // ahead of a department order. A cup already in production keeps its label.
  const short = (o) => relayDrink(o) || (direct(o) && o.drink === 'latte')
  const group = s.book.queue.find((o) => bulk(o) && o.admin)
  const finish = !short(head) && head !== group
  const onLine = [s.slots[1], ...s.hands, ...s.partner.hands].some((c) =>
    matches(c, group),
  )
  if (
    group &&
    (!finish || onLine) &&
    group.drink === 'melon' &&
    group.pickupAt == null &&
    group.riderAt == null &&
    (!group.items ||
      group.items.every(
        (l) => l.drink === 'melon' && !l.sugar && !l.extraPearls,
      )) &&
    !group.sugar &&
    !group.extraPearls &&
    !group.remakes &&
    !s.staff &&
    !s.prepper &&
    !s.slots.some((c, i) => i !== 1 && c?.label) &&
    !tapRisk(s)
  ) {
    const mid = s.slots[1]
    const eligible = (l) =>
      l &&
      !l.void &&
      s.book.queue.find((o) => o.id === l.id && (o === group || short(o)))
    if (mid && (!eligible(mid.label) || flagged(s, mid))) return context
    context.group = true
    context.finish = finish
    context.head = group
    if (seat === 0) {
      const label =
        s.hands.find((c) => eligible(c?.label))?.label ?? nextLabel(s)
      const next = eligible(label)
      if (
        next &&
        (!mid || label.id !== mid.label.id || label.n !== mid.label.n)
      ) {
        context.parallel = !!mid
        context.next = next
        context.label = label
      }
    }
    return context
  }
  // While a metered cup fills, the first seat can start the next ticket
  // of the same reservation. Keep the second seat available to lift it.
  const filling = s.slots[1]
  if (
    seat === 0 &&
    s.auto &&
    head?.pickupAt != null &&
    head.items &&
    !head.remakes &&
    !s.moving &&
    !s.jug?.running &&
    !filling?.lid &&
    matches(filling, head) &&
    !flagged(s, filling) &&
    !tapRisk(s) &&
    (s.open || filling.tea >= teaTarget(filling)) &&
    !s.staff &&
    !s.prepper &&
    !s.partner.hands.some(Boolean) &&
    !s.partner.dirty.some(Boolean) &&
    !s.clean.hands.some(Boolean) &&
    !s.hands.every(Boolean) &&
    !s.hands.some((c) => c && (c.tool || c.tea || c.lid || flagged(s, c))) &&
    !s.slots.some((c, i) => i !== 1 && c?.label && !c.label.void)
  ) {
    const label = s.hands.find((c) => c?.label)?.label ?? nextLabel(s)
    if (
      label?.id === head.id &&
      !label.void &&
      label.n !== filling.label.n &&
      ['melon', 'jasmine', 'latte'].includes(label.drink) &&
      !label.extraPearls
    ) {
      context.parallel = true
      context.next = head
      context.label = label
    }
  }
  if (!direct(head)) return context
  if (
    s.staff ||
    s.prepper ||
    seat !== 0 ||
    !relayDrink(head) ||
    s.hands.some((c) => c?.tool) ||
    s.clean.hands.some(Boolean) ||
    s.slots.some((c, i) => i !== 1 && c?.label && !c.label.void)
  )
    return context
  const mid = s.slots[1]
  const first = mid || s.partner.hands.find((c) => matches(c, head))
  if (!matches(first, head) || flagged(s, first) || tapRisk(s)) return context
  const next = s.book.queue[1]
  if (!relayDrink(next)) return context
  const held = s.hands.find(Boolean)
  if (
    s.hands.every(Boolean) ||
    (held && (flagged(s, held) || (held.label && !matches(held, next))))
  )
    return context
  if (!matches(held, next) && nextLabel(s)?.id !== next.id) return context
  context.next = next
  context.parallel = !!mid
  return context
}

function splitLabel(s, head, id) {
  if (
    s.open ||
    s.moving ||
    s.clean.hands.some(Boolean) ||
    s.partner.dirty.some(Boolean) ||
    s.hands.every(Boolean) ||
    s.partner.hands.every(Boolean)
  )
    return
  const strip = (item) =>
    item?.tool === '标签' &&
    item.strip[0]?.id === head.id &&
    !item.strip[0].void
  const cup = (item) =>
    blank(item) && !item.label && !item.drop && !item.dose && !item.atBlender
  const giver = s.hands.findIndex(cup)
  const receiver = s.hands.findIndex(strip)
  if (id === '标签机' && giver >= 0 && s.partner.hands.some(strip)) {
    if (s.offer?.mine && s.offer.h === giver)
      return [null, '端稳空杯，等搭档接住']
    return [
      null,
      '搭档拿着 #' +
        head.id +
        ' 纸签，面对面按 ' +
        (giver ? 'U' : 'Y') +
        ' 递空杯',
    ]
  }
  if (id === '取杯' && receiver >= 0 && s.partner.hands.some(cup))
    return [
      null,
      '面对面等搭档递空杯，再按 ' + (receiver ? 'Y' : 'U') + ' 接住',
    ]
}

// A short manual batch can cook while the first operator finishes a drink.
// Do not start a second plan while the front ticket needs the same pot.
function backPot(s, pair, id) {
  if (recipe(pair.head)?.pearls) return
  const { pot } = s.kitchen
  if (pot.stage === 'boiling' && !s.stirrer && pot.stirs < 3)
    return ['珍珠锅', '左键按住搅开珍珠，还差 ' + (3 - pot.stirs) + ' 下']
  if (pot.stage === 'drain') return ['珍珠锅', '左键提篮沥水，可以离手']
  if (pot.stage === 'coating' && !s.stirrer)
    return ['珍珠锅', '左键按住拌糖，还差 ' + (2 - pot.folds) + ' 下']
  if (
    !pair.early ||
    id !== '取杯' ||
    s.open ||
    s.jug?.running ||
    !['empty', 'dirty', 'ready', 'expired', 'clumped'].includes(pot.stage) ||
    !s.dry.count ||
    !s.boiler.on ||
    s.kitchen.tray?.landing
  )
    return
  const near = s.book.queue
    .slice(1, 4)
    .filter((o) => direct(o) && o.due > s.time + boilSeconds + restTime)
  const { tray } = s.kitchen
  // Budget a cook cycle plus the two finishing actions. A short-lived
  // portion can still be served, but cannot cover the whole lead time.
  const missing = pearlGap(s, 0, near, s.time + boilSeconds + restTime + 5)
  if (!missing) return
  const half = missing <= scoopsPerBag || s.dry.count === 1
  if (s.boiler.litres < (half ? 1 : 2)) return
  const unpack = unpackHint(s, '珍珠锅')
  if (unpack) return ['珍珠锅', '左键' + unpack]
  if (pot.stage === 'ready') {
    if (
      pot.left + (tray?.stage === 'ready' ? tray.left : 0) > traySize ||
      pearlDeadline(pot) <= s.time + 1 ||
      trayHeld(s)
    )
      return
    if (tray?.stage === 'dirty' || tray?.stage === 'expired')
      return [
        '洗珍珠盒',
        tray.left ? '左键报废过期珍珠，洗盒' : '左键洗空盒，准备分装',
      ]
    if (transferBlock(s)) return
    return ['珍珠盒', '左键分装锅底 ' + pot.left + ' 勺，腾锅续煮']
  }
  if (pot.stage !== 'empty')
    return [
      '清锅',
      pot.left
        ? '左键报废' +
          (pot.stage === 'expired' ? '过期' : '结块') +
          '珍珠，洗锅'
        : '左键洗空锅，准备续煮',
    ]
  if (!!s.halfPot !== half)
    return [
      '珍珠份量',
      '左键切到' + (half ? '半锅' : '整锅') + '，后面缺 ' + missing + ' 勺',
    ]
  return ['珍珠锅', '左键提前煮' + (half ? '半锅' : '整锅') + '珍珠 · J 暂缓']
}

function restock(s, pair, pending) {
  if (
    !pair.early ||
    s.open ||
    s.jug?.running ||
    (s.slots[1] && !s.brew) ||
    (!pending && s.book.queue.length < 2)
  )
    return
  const next = pending ?? s.book.queue.slice(1).filter(direct)
  if (pending) {
    const receive = receiveAhead(s, pending)
    if (receive) return receive
  }
  const needs = (field) =>
    next.some((o) =>
      o.items
        ? o.items.some((line) => !line.done && recipe(line)?.[field])
        : recipe(o)?.[field],
    )
  const milk = !s.brew && needs('milk') && milkPurchase(s)
  if (milk && milk !== '缺款')
    return [
      milk,
      '左键提前订' +
        (milk === '订奶'
          ? '两大盒奶 ¥' + milkPrice
          : '两小盒奶 ¥' + smallMilkPrice) +
        ' · J 暂缓',
    ]
  if (
    needs('pearls') &&
    s.dry.eta === null &&
    !dryMoving(s) &&
    caseBalance(s) >= boxPrice * 100 &&
    pearlGap(
      s,
      s.dry.count * scoopsPerBag,
      (pending ?? s.book.queue).filter((o) => o.due > s.time + dryLead),
    )
  )
    return ['订干珠', '左键提前订干珠 ¥' + boxPrice + ' · J 暂缓']
}

export function pairAdvice(s, pair, advice, focus) {
  if (!pair) return advice
  const { seat, head, continuous } = pair
  // A shared warning is still needed when the cup leaves or runs over.
  // Only defer to an operator still standing in front of the live tap.
  if (continuous && advice[0] === '茶阀' && !s.open &&
      head?.items && matches(s.slots[1], head) &&
      s.tapStart?.seat === 1 - seat && s.tapStart.until > s.time) {
    const peer = s.positions?.[1 - seat]
    if (peer && Math.hypot(peer.x, peer.z - 0.27) <= 2.1)
      return [null, '搭档刚放下第 ' + s.slots[1].label.n + ' 杯，等他开阀']
  }
  if (continuous && advice[0] === '茶阀' && s.open && !s.auto && s.tapSeat != null) {
    if (s.tapSeat === seat || tapRisk(s)) return advice
    const peer = s.positions?.[s.tapSeat]
    if (peer && Math.hypot(peer.x, peer.z - 0.27) <= 2.1)
      return [null, '搭档在接第 ' + s.slots[1].label.n + ' 杯，留意水位，漏关就点红阀']
    return advice
  }
  // The turning arc crosses both lanes. A cup in hand does not prevent
  // stepping aside, including during group work and expired-cup recovery.
  if (
    continuous &&
    !s.open &&
    s.positions?.[seat]?.x < -2.5 &&
    s.partner.hands.some((c) => c?.tool === '瓜箱') &&
    !s.hands.some((c) => c?.tool === '瓜箱')
  )
    return ['茶阀', '等搭档搬箱，往茶桶方向让出后门']
  // A single infusion can take several small packets. Give the operator
  // who started measuring room to finish, including when the shelf is empty.
  if (
    (advice[0] === '小茶包' || advice[0] === '茶包') &&
    !s.hands.some((c) => c?.tool === '茶包' || c?.tool === '茶盒') &&
    s.partner.hands.some((c) => c?.tool === '茶包')
  )
    return [null, '搭档已拿干茶，等这桶投完再取']
  // If the other operator parked a different order to free the tap,
  // don't cycle that same cup back under the valve before they can pour.
  const pad = advice[0]
  const parked = Number.isInteger(pad) && pad !== 1 && s.slots[pad]
  if (
    continuous &&
    !pair.group &&
    direct(head) &&
    !s.open &&
    !s.hands.some(Boolean) &&
    parked?.label &&
    !parked.label.void &&
    parked.label.id !== head.id &&
    !flagged(s, parked) &&
    s.partner.hands.some(
      (c) => matches(c, head) && !c.lid && c.tea < teaTarget(c) - 1e-6,
    )
  )
    return [
      null,
      '先留着 #' + parked.label.id + '，等搭档给 #' + head.id + ' 接茶',
    ]
  // A one-bag shortage can leave the selector on half even after delivery.
  // Only change a requested start, never interrupt a cup to fill the pot.
  if (
    continuous &&
    pair.early &&
    advice[0] === '珍珠锅' &&
    s.kitchen.pot.stage === 'empty' &&
    s.halfPot &&
    !s.staff &&
    !s.prepper &&
    !s.open &&
    head?.items &&
    head.pickupAt != null &&
    head.pickupAt < s.time + 200 &&
    s.dry.count >= 2 &&
    s.boiler.on &&
    s.boiler.litres >= 2 &&
    !s.clean.hands.some(Boolean) &&
    !unpackHint(s, '珍珠锅') &&
    pearlGap(s, scoopsPerBag, [head])
  )
    return ['珍珠份量', '左键切到整锅，这张预约还差三勺以上 · J 暂缓']
  // Use the initial print backlog, not every brief pause under the valve.
  // Only accepted, near-term bookings justify leaving the pickup station.
  if (
    continuous &&
    pair.early &&
    seat === 1 &&
    advice[0] === '标签机' &&
    head?.qty > 1 &&
    !s.staff &&
    !s.prepper &&
    !s.open &&
    !s.hands.some(Boolean) &&
    !s.clean.hands.some(Boolean) &&
    s.printer.roll.some((l) => l.id === head.id && l.at > s.time) &&
    !s.printer.roll.some((l) => l.id === head.id && l.at <= s.time)
  ) {
    const pending = s.book.queue.filter(
      (o) =>
        o.pickupAt != null &&
        o.pickupAt < s.time + 200 &&
        o.left &&
        o.due > s.time + boilSeconds + restTime,
    )
    if (pending.length) {
      if (
        s.dry.eta === 0 &&
        !dryMoving(s) &&
        s.dry.dock + s.dry.count <= shelfLimit &&
        pearlGap(s, s.dry.count * scoopsPerBag, pending)
      )
        return ['收干珠', '左键把到货的干珠搬到锅旁 · J 暂缓']
      const supply = restock(s, pair, pending)
      if (supply) return supply
    }
  }
  if (pair.group) {
    const [id] = advice
    if (s.hands.some(Boolean) || s.clean.hands.some(Boolean)) return advice
    if (pair.finish && seat === 0 && !pair.next)
      return [null, '等搭档收好团单杯，再做 #' + s.book.queue[0].id]
    if (!s.slots[1]) {
      const bags = Object.entries(s.bays).filter(([, bag]) =>
        matches(bag?.cups[0], head),
      )
      const packed = bags.reduce((sum, [, bag]) => sum + bag.cups.length, 0)
      const issue = bags.find(
        ([, bag]) =>
          bag.problem || weightHold(bag) || bag.cups.some((c) => flagged(s, c)),
      )
      if (issue && seat === 0 && (packed === head.left || id === issue[0]))
        return [null, '等搭档检查' + issue[0] + '，先别补做']
      if (!issue && packed === head.left) {
        const job = schedule(s).find((j) => j.order.id === head.id)
        if (job) return checkAdvice(job, s.time)
      }
      if (
        seat === 0 &&
        id == null &&
        packed + s.partner.hands.filter((c) => matches(c, head)).length ===
          head.left
      )
        return [
          null,
          s.partner.hands.some((c) => matches(c, head) && !c.lid)
            ? '等搭档补好尾杯再装袋'
            : '搭档在装最后一袋，等窗口核单',
        ]
    }
    if (
      seat === 1 &&
      !s.slots[1] &&
      ![
        '茶包',
        '小茶包',
        '收茶',
        '订茶',
        '烧水机',
        '补水开关',
        '取茶渣',
        '泡茶',
        '制冰机',
        '打包袋',
        '甲位',
        '乙位',
      ].includes(id)
    )
      return [null, '等搭档把捣好的瓜杯放到红阀下']
    if (seat === 0 && !pair.parallel && s.slots[1])
      return [null, '第 ' + s.slots[1].label.n + ' 杯交给搭档，给茶阀让位']
    return advice
  }
  // Reserve the rear doorway before the case expands into the aisle.
  if (
    continuous &&
    seat === 1 &&
    advice[0] === '收货' &&
    !s.staff &&
    !s.prepper &&
    !s.open &&
    !s.hands.some(Boolean) &&
    !s.partner.hands.some(Boolean)
  )
    return s.positions?.[seat]?.x < -2.5
      ? ['茶阀', '等搭档搬箱，往茶桶方向让出后门']
      : [null, '一号位收瓜箱，留出后门']
  if (
    continuous &&
    seat === 1 &&
    s.brew &&
    advice[0] === '泡茶' &&
    !s.staff &&
    !s.prepper &&
    !s.hands.some(Boolean) &&
    !s.clean.hands.some(Boolean) &&
    !head?.items &&
    !recipe(head)?.pearls &&
    !recipe(head)?.milk
  ) {
    const job = restock(s, pair)
    if (job) return job
  }
  if (!direct(head) || s.staff || s.prepper || tapRisk(s)) return advice
  const [id] = advice
  const split = splitLabel(s, head, id)
  if (split) return split
  if (s.hands.some(Boolean) || s.clean.hands.some(Boolean)) return advice
  const first =
    s.day === 1 &&
    !s.served &&
    head.admin &&
    head.drink === 'melon' &&
    s.book.queue.length === 1
  if (!continuous && !first) return advice
  if (!continuous && id === '接单开关' && s.book.accepting && seat === 0)
    return [null, '搭档在绿屏停新单，你来做第一杯']
  const mid = s.slots[1]
  const order = focus ? s.book.queue.find((o) => o.id === focus.id) : head
  if (!direct(order)) return advice
  if (
    seat === 0 &&
    relayDrink(head) &&
    matches(mid, head) &&
    ['取茶渣', '小茶包', '茶包', '泡茶', '收茶', '烧水机', '补水开关'].includes(
      id,
    )
  )
    return [null, '搭档给 #' + head.id + ' 续茶，留出茶桶前的位置']
  if (seat === 1 && continuous && !relayDrink(order) && order === head) {
    const job = backPot(s, pair, id) || (id === '取杯' && restock(s, pair))
    if (job) return job
  }
  if (id === '取杯') {
    const peer = s.partner.hands
    if (peer.some((c) => matches(c, order)))
      return [null, '搭档手里有 #' + order.id + '，不用再拿杯']
    if (peer.some((c) => c?.strip?.some((l) => l.id === order.id && !l.void)))
      return [null, '#' + order.id + ' 的纸签在搭档手里，等贴签']
    if (peer.some((c) => blank(c) && !c.label))
      return [null, '搭档已拿空杯，等贴签']
  }
  if (!relayDrink(order)) {
    if (
      seat === 1 &&
      continuous &&
      !tapRisk(s) &&
      !s.partner.hands.some((c) => c?.label && !matches(c, order))
    )
      return [null, '搭档在做 #' + order.id + '，留出操作台']
    return advice
  }
  if (seat === 0 && matches(mid, order) && (id === '茶阀' || id === 1))
    return [
      null,
      s.open
        ? '搭档在接茶，留意杯壁刻度'
        : '往左让出茶阀，搭档接手 #' + order.id,
    ]
  if (seat === 1 && id === '取杯' && !mid)
    return [null, '搭档先做 #' + order.id + '，你在红阀下接杯']
  return advice
}
