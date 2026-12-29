import { brewSize, teaStep } from './tea-portions.js'
import { refillAdvice } from './boiler.js'
import { committedPour } from './press.js'
import { teaExpired } from "./freshness.js"
import { extraction, tapRate, tankCycle, washLeft } from './brew.js'
import { pickupRisk, checkSeconds } from './pickup.js'
import { prepDemand, queuePrep } from './prep-screen.js'
import { recipe } from './drinks.js'
import { visibleOffer } from './office.js'
import { teaLitres } from './tea-stock.js'
import { ticketGap } from './ticket-gap.js'

// Per-ticket demand must stay independent of the selected screen for rider checks.
export function teaDemandMl(s, o = s.book.queue[0]) {
  let ml = 0
  if (!o && s.phase === 'prep' && s.prepPage) {
    const demand = prepDemand(s)
    ml = demand.cups ? demand.tea : recipe().tea
  } else if (!o) {
    const count =
      s.phase === 'prep' && !s.book.off?.melon ? visibleOffer(s)?.take : 0
    ml = (count || 1) * recipe().tea
  } else {
    ml = ticketGap(s, [o], 'tea', 0)
  }
  return Math.max(0, ml)
}
// Forecast only the main tap route. Another source or a teammate may
// shorten it, so this is advice, never a handoff or staff eligibility gate.
export function tapPickupRisk(s, c, until) {
  const direct = pickupRisk(s, c, until)
  if (direct || !c?.label || c.label.void || !(until > s.time)) return direct
  const o = s.book.queue.find((t) => t.id === c.label.id)
  if (o?.riderAt == null) return
  const ml = teaDemandMl(s, o)
  const expired = teaExpired(s)
  const delay = expired ? tankCycle : washLeft(s, s.time)
  const brew = ml > (expired ? 0 : s.tea) ? s.brew || extraction + delay : 0
  const ready = s.time + ml / tapRate(s) + brew
  const check = Math.max(ready, o.riderAt) + checkSeconds
  if (until <= check)
    return (
      '#' +
      o.id +
      ' 骑手 · 主桶放茶' +
      (brew ? '加重泡' : '') +
      '和核袋约 ' +
      Math.ceil(check - s.time) +
      ' 秒，余期 ' +
      Math.floor(until - s.time) +
      ' 秒'
    )
}

function combined(s) {
  return s.phase === 'service' && queuePrep(s) && s.book.queue.length > 1
}
export function teaPlan(s) {
  const ml = Math.round(
    combined(s) ? ticketGap(s, s.book.queue, 'tea', 0) : teaDemandMl(s),
  )
  return { ml, litres: Math.max(teaStep(s), Math.min(3, brewSize(s, ml))) }
}
export function teaPlanNote(s) {
  if (!combined(s))
    return s.queuePrep && s.prepPage ? ['已固定合算 · 订单页右键取消'] : []
  const red = ticketGap(s, s.book.queue, 'blackTea', 0)
  return [
    (s.queuePrep ? '已固定 · ' : '') +
      '跟单合算 ' +
      s.book.queue.length +
      ' 单 · 还要接约 ' +
      (red ? '茉莉 ' + teaPlan(s).ml + ' ml · 红茶 ' + red : teaPlan(s).ml) +
      ' ml（已扣有效签杯，未扣桶存）',
  ]
}
export function packetGuide(s, h, plan = teaPlan(s)) {
  const { ml, litres } = plan
  const key = h === 1 ? '右键' : '左键'
  const held = s.hands[h]?.litres ?? (s.hands[h] ? 3 : 0)
  const left = teaLitres(s.leaves)
  if (held >= litres || (held && held * 1000 >= ml) || !left) return
  const target = Math.min(litres, left + held)
  const need =
    !s.book.queue.length && ml === recipe().tea
      ? '先试一杯'
      : (plan.backup
          ? '备桶缺口 '
          : combined(s)
            ? s.book.queue.length + ' 单还需约 '
            : '还需约 ') +
        ml +
        ' ml'
  const saving =
    !held &&
    !s.leaves.half &&
    !s.book.accepting &&
    s.book.queue.length &&
    (combined(s) || s.book.queue.length === 1) &&
    ml > 0 &&
    target * 1000 - ml >= 500
      ? ' · Shift 点蓝牌可少泡半升'
      : ''
  if (!held && target === 3)
    return [
      '茶包',
      key +
        '取整组 · ' +
        need +
        (saving ? ' · 再 Shift 点绿牌退半升' : '，泡 3 升'),
    ]
  if (held) return ['小茶包', key + '再取一小袋，凑够 ' + target + ' 升']
  const face = s.leaves.half ? '点红牌取半升' : '点蓝牌取小袋'
  return [
    '小茶包',
    key + face + ' · ' + need + '，先泡 ' + target + ' 升' + saving,
  ]
}

// Only ask for a second batch during a break between cups. No waiting for
// water here: the working tank can still serve and the other hand may be busy.
export function planBackup(s, packet, trigger = 1000) {
  const v = s.reserve
  const order = s.book.queue[0]
  if (
    !v ||
    !order ||
    (order.left < 2 && !combined(s)) ||
    (packet < 0 && order.due - s.time <= 20 &&
      s.tea >= teaDemandMl(s, order)) ||
    v.tea ||
    v.brew ||
    v.flow ||
    v.steepedAt != null ||
    s.brew ||
    s.tea <= 0 ||
    s.tea > trigger + 1e-7 ||
    s.time >= s.teaDate ||
    s.jug?.running ||
    s.slots[1] ||
    s.hands.some((c) => c && c.tool !== '茶包')
  )
    return
  const gap = teaPlan(s).ml - s.tea
  const ml = Math.round(gap - committedPour(s, combined(s)))
  if (ml <= recipe(order).tolerance) return
  const h = packet < 0 ? s.hands.indexOf(null) : packet
  const key = h === 1 ? '右键' : '左键'
  const held = packet < 0 ? 0 : (s.hands[h].litres ?? 3)
  const litres =
    held * 1000 >= ml
      ? held
      : Math.min(3, brewSize(s, ml), teaLitres(s.leaves) + held)
  if (!litres || v.leaves.rinse) return
  if (v.leaves.spent)
    return [
      '备桶取渣',
      (s.hands[0] ? '右键' : '左键') + '取备桶湿茶包，腾出滤篮',
    ]
  if (!s.boiler.on)
    return ['烧水机', (s.hands[0] ? '右键' : '左键') + '开机烧水，准备下一桶']
  if (s.boiler.litres < Math.max(litres, held)) {
    if (s.boiler.hold)
      return [
        '补水开关',
        (s.hands[0] ? '右键' : '左键') +
          refillAdvice(s, Math.max(litres, held), '恢复补水，准备下一桶'),
      ]
    return
  }
  return (
    packetGuide(s, h, { ml, litres, backup: true }) ?? [
      '备茶桶',
      key + '投进高位备桶，主桶继续接茶',
    ]
  )
}
