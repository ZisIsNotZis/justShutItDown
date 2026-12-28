import { spoilsOvernight } from './melon.js'
import { cupExpired } from './freshness.js'
import { padOpen } from './layout.js'
import { locked } from './press.js'

// A void ticket, missing ingredient or collapsed foam can still be rescued.
export function spoiled(s, c) {
  return !!(c && !c.tool && (c.tainted || c.stale || cupExpired(s, c)))
}
export function scrapPair(s) {
  return s.hands.every(c => spoiled(s, c) && !c.dose && !c.atBlender && !c.drop)
}
function loosePad(s, i) {
  const c = s.slots[i]
  return (
    c &&
    !c.tool &&
    !c.drop &&
    !c.dose &&
    padOpen(s, i) &&
    !(i === 1 && s.open) &&
    !locked(s, i) &&
    !s.shaker?.jobs[i]
  )
}
export function scrapPad(s, i) {
  return spoiled(s, s.slots[i]) && loosePad(s, i)
}
export function scrapOrder(s, h) {
  const w = s.staff
  if (!w) return '先请阿满'
  if (s.hands.some(Boolean)) return '先腾出双手再派工'
  w.clearCups = h === 0
  if (!w.clearCups) return '阿满：手上这趟倒完就停。'
  return w.active
    ? '阿满：隔夜、污染和过期的我收，废签先给你留着。'
    : '已派工，复工后收废杯'
}
export function scrapHint(s) {
  if (!s.staff || s.hands.some(Boolean)) return ''
  return s.staff.clearCups
    ? '阿满收废杯 · Shift 右键停收'
    : 'Shift 左键派阿满收台面坏杯 · 废签可留'
}
// Only the owner's closing guide proposes clearing cancelled drinks.
// During service a valid drink can still be relabelled. Staff never
// discard one just because the sticker was voided.
export function scrapGuide(s) {
  const closing =
    s.phase === 'service' && !s.book.accepting && !s.book.queue.length
  const cancelled = (c) => closing && c?.label?.void && !c.tool
  const waste = (c) => spoiled(s, c) || (cancelled(c) && spoilsOvernight(c))
  const h = s.hands.findIndex(waste)
  const empty = s.hands.findIndex((c) => cancelled(c) && !waste(c))
  if (h < 0 && empty >= 0)
    return ['标签机', (empty ? '右键' : '左键') + '揭废签，干净空杯留下']
  if (h < 0 && s.hands.some(Boolean)) return
  const free = s.hands.findIndex((c, i) => !c && !s.clean.hands[i])
  if (free >= 0) {
    const key = free ? '右键' : '左键'
    const delegated = s.staff?.active && s.staff.clearCups
    const i = s.slots.findIndex(
      (c, i) => waste(c) && (!delegated || !spoiled(s, c)) && loosePad(s, i),
    )
    if (i >= 0)
      return [
        i,
        key +
          (h >= 0
            ? '再拿一杯，一起回收'
            : spoiled(s, s.slots[i])
              ? '拿坏杯去回收'
              : '取撤单余饮，收工前回收'),
      ]
    if (h < 0) {
      const pad = s.slots.findIndex(
        (c, i) => cancelled(c) && !waste(c) && loosePad(s, i),
      )
      if (pad >= 0) return [pad, key + '拿撤单空杯去揭废签']
    }
  }
  if (scrapPair(s)) return ['倒掉', '空格一起回收两杯，再去洗手']
  if (h >= 0)
    return [
      '倒掉',
      (h ? '右键' : '左键') +
        (waste(s.hands[1 - h])
          ? '先倒这杯，再倒另一杯'
          : spoiled(s, s.hands[h])
            ? '回收坏杯，再去洗手'
            : '倒掉撤单余饮，再去洗手'),
    ]
}
