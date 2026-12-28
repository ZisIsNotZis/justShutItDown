import { storageLimit } from './ice-limits.js'
import { bucketHeld, binSize } from './ice.js'
import { bucketWater } from './ice-batches.js'
import { coolingLeft } from './fruit-cooling.js'
import { unavailable } from './layout.js'

function obsolete(s) {
  if (coolingLeft(s)) return '隔层还有冰'
  if (!s.melon) return '瓜台空着'
  if (s.fruitDates[0] <= s.time) return '先清掉过期瓜'
}
export function orderCooling(s, h) {
  const w = s.staff
  if (!w) return '先请阿满'
  if (s.hands[h]) return '空手派工'
  if (h === 1) {
    delete w.coolOnce
    return w.hands[0]?.forFruit
      ? '阿满：收到，余冰我放回去。'
      : '已取消瓜台保冷'
  }
  if (!w.active) return '先叫阿满上工'
  const reason = obsolete(s)
  if (reason) return reason
  w.coolOnce = true
  return '阿满：' + coolingStatus(s)
}
export function coolingStatus(s) {
  const w = s.staff
  if (!w?.coolOnce) return 'Shift 左键派阿满给瓜台铺一次冰'
  if (!w.active) return '暂停中，复工再提冰'
  if (w.hands[0]?.forFruit)
    return w.task === '补冰' ? '先补饮料，下一趟再铺冰' : '正送冰去瓜台'
  if (bucketHeld(s)) return '等冰桶归位'
  if (s.ice.reserve < 4) return '等后场攒够四份冰'
  if (unavailable(s, '加瓜')) return '等瓜台放稳'
  return '手上忙完就给瓜台铺一次冰'
}
export function coolingTrip(s, w) {
  return (
    w.coolOnce &&
    !w.dirty.some(Boolean) &&
    !bucketHeld(s) &&
    !unavailable(s, '加瓜') &&
    s.ice.reserve >= 4
  )
}
// A shift request covers one fill only. If the counter is emptied, a
// later batch must never inherit the old request.
export function reviewCooling(s, w) {
  if (w.coolOnce && obsolete(s)) delete w.coolOnce
}
export function deliverBucket(s, w, bucket) {
  const water = bucketWater(bucket, s.time)
  if (bucket.forFruit && w.coolOnce && w.active && !water)
    return ['瓜台铺冰', '加瓜', 0]
  const front = s.ice.bin < binSize && !s.ice.wash && !unavailable(s, '加冰')
  const rear = !s.ice.returnWash && s.ice.reserve < storageLimit(s)
  if (rear && (bucket.forFruit || !s.book.queue.length || !front))
    return ['退回余冰', '制冰机', 0]
  if (front) return ['补冰', '加冰', 0]
  if (s.ice.returnWash) return ['等退冰槽排水', null]
  if (water) return ['滤掉融水', '制冰机', 0]
  if (s.ice.wash || unavailable(s, '加冰')) return ['等冰盒归位', null]
  return ['弃多余冰', '倒掉', 0]
}
