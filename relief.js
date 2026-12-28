import { handsAtPause } from './stance.js'
import { cubeLife } from './cup-ice.js'
import { bottleName } from './syrup.js'
import { lastCall } from './freshness.js'
import { exposureLeft, cartonWarning } from './milk-lots.js'
import { recipe, warmSeconds, pearlDeadline } from './drinks.js'

// Name one actionable deadline. A lost cup must not hide another that
// can still be saved. Read actual contents even when a bag is sealed.
export function handDeadline(s, hands) {
  if (s.phase === 'closed') return ''
  let next = Infinity,
    alert = '',
    lost = ''
  function watch(left, name, event, expired, limit = lastCall) {
    if (left <= 0) lost ||= name + ' · ' + expired
    else if (left <= limit && left < next) {
      next = left
      alert = name + ' · ' + Math.ceil(left) + ' 秒后' + event
    }
  }
  for (const [h, item] of hands.entries()) {
    if (!item) continue
    const hand = h ? '右手' : '左手'
    if (item.tool === '奶盒')
      watch(
        item.through < s.day ? 0 : exposureLeft(item),
        hand + '奶盒',
        '离柜超时',
        '奶已过期，报废',
        cartonWarning,
      )
    if (item.tool === '定量奶壶' && item.count)
      watch(item.until - s.time, hand + '奶壶', '奶到期', '弃奶送洗')
    if (item.tool === '分茶壶' && item.tea)
      watch(item.until - s.time, hand + '分茶壶', '茶到期', '弃茶送洗')
    if (item.tool === '珍珠勺' && item.count)
      watch(pearlDeadline(item) - s.time, hand + '珍珠勺', '珍珠到期', '送洗')
    if ((item.tool === '冰斗' || item.tool === '冰桶') && item.count) {
      for (const start of item.iceAt ?? []) {
        if (start != null)
          watch(start + cubeLife - s.time, hand + item.tool, '有冰化水', '滤掉融水')
      }
    }
    if (item.tool === '瓜盆')
      watch(item.dates?.[0] - s.time, hand + '瓜盆', '首份到期', '有过期瓜')
    for (const c of item.cups ?? [item]) {
      if (c.tool) continue
      const l = c.label
      const name =
        hand + (l ? ' #' + l.id + (l.qty > 1 ? '-' + l.n : '') : '杯')
      if (l?.void || c.tainted || c.stale || c.until <= s.time) {
        lost ||= name + ' · 回收'
        continue
      }
      if (c.slushUntil <= s.time) {
        lost ||= name + ' · 冰沙已化，回收'
        continue
      }
      watch(c.slushUntil - s.time, name, '冰沙化开', '冰沙已化，回收')
      watch(c.until - s.time, name, '杯料到期', '回收')
      if (!l) continue
      const o = s.book.queue.find((q) => q.id === l.id)
      if (o) watch(o.due - s.time, name, '顾客离开', '顾客已离开')
      if (!c.lid) continue
      const r = recipe(l)
      if (r?.hot) watch(warmSeconds(c, s.time), name, '失温', '需复温')
      if (r?.foam) watch(c.foamUntil - s.time, name, '消泡', '需补摇')
    }
  }
  return alert || lost
}

// Inputs are in the operating seat's perspective, as in asSeat().
function unfinished(s) {
  return s.partner.hands.some(Boolean) || s.partner.dirty.some(Boolean)
}

function block(s, seat) {
  if (!unfinished(s)) return '搭档已经空手收好工位'
  if (s.moving || s.hands.some(Boolean)) return '先腾空双手再接班'
  if (s.clean.hands.some(Boolean)) return '先洗净双手再接班'
  if (s.partner.hands.some((c) => c?.drop || c?.dose || c?.atBlender))
    return '等搭档这次出料收手'
  const here = s.positions[seat],
    there = s.positions[1 - seat]
  const dx = there.x - here.x,
    dz = there.z - here.z
  const d = Math.hypot(dx, dz)
  if (d > 0.68) {
    const right = dx * Math.cos(here.yaw) - dz * Math.sin(here.yaw)
    const forward = -dx * Math.sin(here.yaw) - dz * Math.cos(here.yaw)
    const way =
      Math.abs(right) > Math.abs(forward)
        ? right > 0
          ? 'D 右移'
          : 'A 左移'
        : forward > 0
          ? 'W 前进'
          : 'S 后退'
    return '走近蓝牌 · ' + way + ' ' + d.toFixed(1) + ' 米'
  }
}

export function reliefHint(s, seat) {
  if (!unfinished(s)) return ''
  const risk = handDeadline(s, s.partner.hands)
  const work = s.partner.hands
    .filter(Boolean)
    .map((c) =>
      c.tool === '糖瓶'
        ? bottleName(c)
        : c.tool || (c.label ? '#' + c.label.id + ' 杯' : '杯子'),
    )
  if (s.partner.dirty.some(Boolean)) work.push('待洗手')
  return (
    '搭档离线 · ' +
    (risk || work.join('、')) +
    (risk && s.partner.dirty.some(Boolean) ? ' · 待洗手' : '') +
    (risk ? '\n' : ' · ') +
    (block(s, seat) || 'Shift+Y 接管原位双手') +
    '\n'
  )
}

export function takeShift(s, seat) {
  const reason = block(s, seat)
  if (reason) return reason
  // Change who operates the two bodies, not the contents of either hand.
  ;[s.hands, s.partner.hands] = [s.partner.hands, s.hands]
  ;[s.clean.hands, s.partner.dirty] = [s.partner.dirty, s.clean.hands]
  ;[s.positions[0], s.positions[1]] = [s.positions[1], s.positions[0]]
  s.ledger.lastRelief = {
    at: s.time,
    seat,
    work: handsAtPause(s) || '空手待洗',
  }
  s.ledger.reliefs = (s.ledger.reliefs ?? 0) + 1
}
