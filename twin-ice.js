import { buyEquipment } from './day.js'
import { iceNeeded, volume, warmth } from './drinks.js'
import { iceTicket } from './ice-doser.js'
import { iceAction } from './ice.js'
import { iceDelay } from './pickup.js'
import { slushWindow, scoopMl } from './cup-ice.js'

export const twinIcePrice = 36
export function twinStamp(s) {
  return JSON.stringify(
    s.hands.map((c) => [iceTicket(s, c) ?? null, Number(c?.ice || 0)]),
  )
}
function dose(s, h) {
  const c = s.hands[h]
  if (!c) return '空'
  if (c.tool || c.atBlender || c.dose || c.blended) return '占用'
  if (s.clean.hands[h]) return '先洗手'
  if (warmth(c, s.time)) return '热饮'
  if (!iceTicket(s, c)) return '查杯签'
  const target = iceNeeded(c.label)
  if (!target) return '去冰'
  const n = target - Number(c.ice || 0)
  if (n <= 0) return '已够'
  const order = s.book.queue.find((o) => o.id === c.label.id)
  if (
    iceDelay(s, order, c) ||
    (target === 3 && order.pickupAt > s.time + slushWindow)
  )
    return '等取件'
  if (volume(c) + n * scoopMl > 500) return '装不下'
  return n
}
export function preferFront(s, need) {
  if (!s.twinIce || s.ice.wash || s.ice.bin < need) return false
  const front = s.ice.binAges?.[0] ?? 0,
    back = s.ice.reserveAges?.[0] ?? 0
  if (s.ice.reserve < need) return true
  if (front !== back) return front < back
  return !!s.twinIce.front
}
export function twinGuide(s, c) {
  if (!s.twinIce || (s.twinIce.day === s.day && s.time - s.twinIce.at < 0.36))
    return
  const h = s.hands.indexOf(c)
  if (h < 0) return
  const n = dose(s, h)
  const other = dose(s, 1 - h)
  if (
    typeof n !== 'number' ||
    s.ice.reserve < n + (typeof other === 'number' ? other : 0)
  )
    return
  if (n === 1 && typeof other !== 'number') return
  if (preferFront(s, n + (typeof other === 'number' ? other : 0))) return
  return [
    '制冰机',
    '后门对准双口按空格 · ' +
      (h ? '右' : '左') +
      '杯补 ' +
      n +
      ' 份' +
      (typeof other === 'number' ? '，另一杯补 ' + other + ' 份' : ''),
  ]
}
export function twinHint(s) {
  return !s.twinIce
    ? '空手点蓝牌装双口 ¥' + twinIcePrice + ' · 后机共用储冰'
    : '空格按签补冰 · 左 ' +
        dose(s, 0) +
        ' / 右 ' +
        dose(s, 1) +
        ' · 后机余 ' +
        s.ice.reserve +
        ' 份 · 空手左键优先后机，右键优先前台'
}
export function twinAction(s, id, h) {
  if (!s.twinIce) {
    if (id !== '装双口' || s.hands[h] || s.money < twinIcePrice)
      return twinHint(s)
    buyEquipment(s, '后机双口', twinIcePrice * 100)
    s.twinIce = {}
    return '双口装好 · 持杯对准制冰机按空格'
  }
  if (id === '装双口') {
    if (s.hands[h]) return twinHint(s)
    s.twinIce.front = h === 1
    return '跟单优先' + (h ? '前台' : '后机双口') + ' · 缺冰或融化时换来源'
  }
  const m = s.twinIce
  if (m.day === s.day && s.time - m.at < 0.36) return '双口正在落冰'
  const amounts = [0, 0]
  const notes = [0, 1].map((h) => {
    const n = dose(s, h)
    if (typeof n !== 'number') return n
    if (n > s.ice.reserve) return '缺冰'
    const before = s.ice.reserve
    for (let i = 0; i < n; i++) iceAction(s, '制冰机', h)
    amounts[h] = before - s.ice.reserve
    return '+' + amounts[h]
  })
  const total = amounts[0] + amounts[1]
  if (total) {
    Object.assign(m, { at: s.time, day: s.day, amounts })
    s.ledger.twinIce = (s.ledger.twinIce ?? 0) + total
    s.ledger.twinPress = (s.ledger.twinPress ?? 0) + 1
  }
  return (
    '左 ' + notes[0] + ' · 右 ' + notes[1] + ' · 余 ' + s.ice.reserve + ' 份'
  )
}
