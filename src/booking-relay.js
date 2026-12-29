import { mainSocket } from './wash-station.js'
import { recipe, volume } from './drinks.js'
import { nextLabel } from './labels.js'
import { sweepTicket } from './sweep-ticket.js'
import {
  withdrawalStep,
  teaExpired,
  fruitExpired,
  scoopExpired,
  flagged,
} from './freshness.js'
import { shortage } from './cup-stock.js'

const drinks = new Set(['melon', 'jasmine', 'latte', 'boba'])
// Nothing is reserved. Re-read the printed ticket, hands and tap on every
// frame, including after a save or a change in the front of the queue.
export function bookingRelay(s, o) {
  if (
    !s.auto ||
    s.partner ||
    (s.open && !s.slots[1]) ||
    !o?.items ||
    o.pickupAt == null ||
    s.clean.hands.some(Boolean) ||
    s.clean.sensorSmear ||
    s.jug?.running ||
    s.brew ||
    teaExpired(s)
  )
    return
  const [a, b] = s.hands,
    m = s.slots[1]
  const valid = (c) =>
    c?.label?.id === o.id && drinks.has(c.label.drink) && sweepTicket(s, c)
  const ready = (c) =>
    valid(c) &&
    !c.tea &&
    !c.milk &&
    !c.pearls &&
    !c.sugar &&
    !c.ice &&
    (c.label.drink === 'melon' ? c.fruit && c.hits >= 4 : !volume(c))
  const full = (c) => valid(c) && Math.abs(c.tea - recipe(c.label).tea) < 0.001
  if (a?.tool === '捣棒' && !b && valid(m) && !mainSocket(s))
    return ['清洗站', '左键趁接茶送洗捣棒']
  if (a) {
    if (!full(a) || a.dose) return
    if (
      !m &&
      ready(b) &&
      a.label.n + 1 === b.label.n &&
      s.tea >= recipe(b.label).tea
    )
      return [1, '右键放下一杯，左手保留第 ' + a.label.n + ' 杯']
    if (
      !s.open &&
      !b &&
      ready(m) &&
      a.label.n + 1 === m.label.n &&
      s.tea >= recipe(m.label).tea
    )
      return ['茶阀', '左键开定量阀，趁接茶做完上一杯']
    return
  }
  if (!valid(m)) return
  const remaining = recipe(m.label).tea - m.tea
  if (!s.open && full(m) && b && !b.tool)
    return [1, '左键接回满杯，右手拿稳下一杯']
  if (
    !s.open ||
    s.tea < remaining ||
    remaining < 0 ||
    Math.abs(s.valveRemaining - remaining) > 0.001
  )
    return
  const next = nextLabel(s)
  const canTear =
    next?.id === o.id && next.n === m.label.n + 1 && valid({ label: next })
  if (
    !b &&
    canTear &&
    next.drink === 'melon' &&
    s.clean.rod &&
    s.time + 3 >= s.clean.rodUntil &&
    !s.clean.cycle
  ) {
    if (s.rodWasher) return ['原位洗棒', '左键趁接茶洗棒，别等瓜进杯']
    if (!mainSocket(s)) return ['捣棒', '左键拿棒，趁接茶送洗']
  }
  if (!b) {
    if (
      canTear &&
      !shortage(s, 1) &&
      s.tea >= remaining + recipe(next).tea &&
      remaining >= 95 &&
      !s.slots.some((c) => c !== m && c?.label?.id === o.id)
    )
      return ['取杯', '右键趁接茶取下一杯', next]
    return
  }
  if (!b.tool && !b.label && !volume(b) && canTear && !b.stale && !b.tainted)
    return ['标签机', '右键给下一杯贴签', next]
  if (
    !valid(b) ||
    b.label.n !== m.label.n + 1 ||
    b.label.drink !== 'melon' ||
    b.tea
  )
    return
  if (
    !b.fruit &&
    !s.clean.cycle &&
    (!s.clean.rod || s.time + 1.3 < s.clean.rodUntil) &&
    s.melon &&
    !fruitExpired(s) &&
    !scoopExpired(s) &&
    !s.clean.scoopWash &&
    s.clean.scoop !== 'held'
  )
    return withdrawalStep(s, 0) || ['加瓜', '右键给下一杯加瓜']
  if (
    b.fruit &&
    b.hits < 4 &&
    !s.clean.cycle &&
    (!s.clean.rod || s.time < s.clean.rodUntil)
  )
    return ['暴锤', '右键按住暴锤牌，趁接茶捣下一杯']
}
export function finishWhileFilling(s, o) {
  const [a, b] = s.hands,
    m = s.slots[1]
  return (
    s.auto &&
    !s.partner &&
    !b &&
    !a?.dose &&
    !s.clean.hands.some(Boolean) &&
    o?.pickupAt != null &&
    o.items &&
    !s.clean.sensorSmear &&
    a?.label?.id === o.id &&
    !flagged(s, a) &&
    drinks.has(a.label.drink) &&
    Math.abs(a.tea - recipe(a.label).tea) < 0.001 &&
    m?.label?.id === o.id &&
    a.label.n + 1 === m.label.n &&
    drinks.has(m.label.drink) &&
    Math.abs(s.valveRemaining + m.tea - recipe(m.label).tea) < 0.001 &&
    !!sweepTicket(s, m)
  )
}
