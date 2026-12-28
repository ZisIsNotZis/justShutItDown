import { seenCup } from './cup-look.js'
import { reservedReceiver } from './mix-receiver.js'
import { describe, peelBlock, rescueHand, rescueHint } from './labels.js'
import {
  recipe,
  stratified,
  volume,
  foamHint,
  snowHint,
  slushLeft,
} from './drinks.js'
import {
  iceDelay,
  pickupRisk,
  coolsBeforeCheck,
  expiryAdvice,
} from './pickup.js'
import { slushLabel, iceHintForCup, meltHint } from './cup-ice.js'
import { handoffDeadline, urgentCup } from './rush-bag.js'
import { flagged, cupWarning } from './freshness.js'

export function receiverHint(s, c) {
  const b = s.blender
  if (
    !b?.mix ||
    !c?.label ||
    c.label.void ||
    c.lid ||
    flagged(s, c) ||
    !reservedReceiver(s, c)
  )
    return
  if (b.flow)
    return b.flow.out ? '接料中 · 等出料嘴收回' : '倒料中 · 珍珠留在接料杯'
  if (b.mix.slushUntil <= s.time) return '冰沙已化 · 先清缸'
  if (volume(c) !== (c.pearls || 0) * 45) return '接料杯里有别的料，换杯接回'
  const missing = (recipe(c.label)?.pearls || 0) - (c.pearls || 0)
  if (missing < 0) return '接料杯珍珠多了，换杯接回'
  if (missing) return '接料杯 · 还差珍珠 ' + missing + ' 勺'
  return b.until ? '接料杯 · 等停稳再接' : '接料杯 · 绿灯接回'
}
function cue(s, c, h) {
  if (flagged(s, c)) return '这杯得回收'
  if (c.burstPearls) return '珍珠已锤裂 · 回收重做'
  const order = s.book.queue.find((o) => o.id === c.label.id)
  const advice = expiryAdvice(s, c, order)
  if (advice) return advice[1]
  const receiving = receiverHint(s, c)
  if (receiving) return receiving
  if (c.slushUntil || slushLabel(c.label)) {
    const risk = pickupRisk(s, c)
    if (risk) return risk
    if (c.slushUntil) {
      const left = Math.ceil(slushLeft(c, s.time))
      return left
        ? '冰沙 · 还剩 ' + left + ' 秒，趁冰交付'
        : '冰沙已化 · 回收重做'
    }
    return iceHintForCup(c, s.time)
  }
  if (c.lid && coolsBeforeCheck(s, c, order)) return '核单前会凉 · 揭盖回温'
  const delay = iceDelay(s, order, c)
  if (delay) return '预订 · 建议 ' + delay + ' 秒后加冰'
  return [foamHint(c, s.time, h) ?? snowHint(c), meltHint(c, s.time)]
    .filter(Boolean)
    .join(' · ')
}

// A spare ticket can only rescue one cup. Keep the other hand's timer visible.
export function heldCupHints(s, selected, examining = false) {
  const target = rescueHand(s)
  const rescue = rescueHint(s, selected, target)
  const [a, b] = s.hands.map((c) => c?.label)
  const sameSlush =
    slushLabel(a) &&
    b?.drink === a.drink &&
    a.id === b.id &&
    a.sugar === b.sugar &&
    a.ice === b.ice &&
    !a.void &&
    !b.void
  const lines = s.hands.map((c, h) => {
    if (!c?.label) return examining && c && !c.tool ? seenCup(s, c, h) : ''
    const side = h ? '右手' : '左手'
    if (c.label.void) return side + ' · 废签，去标签机揭签'
    const warning = cupWarning(s, c)
    const rush = urgentCup(s, c)
    const end = rush && handoffDeadline(s, c)
    const timing = !rush
      ? ''
      : end === s.book.queue.find((o) => o.id === c.label.id)?.due
        ? '顾客还等 ' + Math.ceil(end - s.time) + ' 秒'
        : !c.foamUntil && !c.slushUntil && end < (c.until ?? Infinity)
          ? '余温 ' + Math.ceil(end - s.time) + ' 秒'
          : ''
    const hint = [
      h === target ? rescue : cue(s, c, h),
      warning,
      timing,
      rush && '可单杯递出餐口',
    ]
      .filter(Boolean)
      .join(' · ')
    if (examining) {
      const detail = seenCup(s, c, h)
      if (flagged(s, c)) return detail
      const caution =
        c.burstPearls || (recipe(c.label)?.layered && stratified(c))
          ? [warning, timing].filter(Boolean).join(' · ')
          : hint
      const peel = !peelBlock(s, 1 - h) ? (h ? ' · Q 揭签' : ' · E 揭签') : ''
      return detail + (caution ? '　' + caution : '') + peel
    }
    if (sameSlush && hint)
      return side + ' #' + c.label.id + ' · ' + c.label.n + '　' + hint
    return side + '杯签 ' + describe(c.label) + (hint ? '　' + hint : '')
  })
  return { rescue, lines }
}
