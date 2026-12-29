import { snapLid } from './lid-motion.js'
import { missingStraws } from './straws.js'
import { needsSeal } from './bag-seal.js'
import { post } from './day.js'
import { handReady, setLid } from './drinks.js'
import { capacity, bagTarget } from './pickup.js'
import { cupExpired } from './freshness.js'
import { startShake } from './shaker.js'

export const stackSize = 5
// The disposable lid is included in the cost of the cup.
export function bagLids(other, queue = []) {
  if (other?.tool !== '打包袋') return capacity
  const label = other.cups[0]?.label
  const order = label && !label.void && queue.find((o) => o.id === label.id)
  const target = order ? Math.min(capacity, bagTarget(order)) : capacity
  return Math.max(0, target - other.cups.length)
}
function noLids(s, bag) {
  const order = s.book.queue.find((o) => o.id === bag.cups[0]?.label?.id)
  if (order?.riderAt != null) {
    const n = missingStraws(order, bag)
    return (
      '骑手单已装齐 · 放甲位或乙位' +
      (n ? '补 ' + n + ' 支吸管' : needsSeal(order, bag) ? '压封签' : '等核袋')
    )
  }
  if (order?.pickupAt > s.time) return '预订客还没到 · 整袋放甲位或乙位'

  return bag.cups.length >= capacity ? '袋满了，先交一袋' : '这单已装齐，先交袋'
}
export function lidHint(s) {
  if(s.hands.some(c=>c?.film))return '空出另一手 · Shift + 持杯键撕膜，补料换盖 ¥0.05'
  if (s.hands.some((c) => c?.lid && !c.tool))
    return '漏加料？空出另一手 · Shift + 持杯键揭盖 ¥0.05'
  const free = s.hands.indexOf(null)
  if (free < 0) return '持杯封口 · 剩盖放回'
  const bag = s.hands[1 - free]
  const n = bagLids(bag, s.book.queue)
  return (
    '持杯封口 · 空手取五盖 · ' +
    (n ? 'Shift 取 ' + n + ' 盖装袋' : noLids(s, bag))
  )
}
export function lidRack(s, h, forBag = false) {
  const held = s.hands[h]
  if (held?.tool === '杯盖') {
    s.hands[h] = null
    return '退回 ' + held.count + ' 只杯盖'
  }
  const count = forBag ? bagLids(s.hands[1 - h], s.book.queue) : stackSize
  if (!count) return noLids(s, s.hands[1 - h])
  s.hands[h] = { tool: '杯盖', count }
  if (forBag) return '取了 ' + count + ' 盖 · 双键按住，边扣边装'
  return '拿好五只盖 · 按住扫过敞口茶杯'
}
export function capPad(s, h, i) {
  const cup = s.slots[i]
  if (!cup?.tea) return '先接茶'
  if (cup.lid) return '已封杯'
  if (cup.stale || cup.tainted || cupExpired(s, cup)) return '这杯得回收'
  if (i === 1 && s.open) return '先关茶阀'
  setLid(cup, true, s.time, h ? 1 : -1)
  const left = --s.hands[h].count
  if (!left) s.hands[h] = null
  return (
    startShake(s, i) || (left ? '扣紧了 · 余 ' + left + ' 盖' : '这摞盖用完了')
  )
}
export function lidStack(parent, round) {
  const stack = Array.from({ length: stackSize }, (_, i) =>
    snapLid(round(0, i * 0.022, 0, 0.107, 0.018, 0xfff1d6, null, parent)),
  )
  return (count) => stack.forEach((m, i) => (m.visible = i < count))
}

// Opening is a deliberate two-hand operation. The discarded snap lid
// cannot return to the clean stack, so reserve its replacement now.
export function reopen(s, h) {
  const c = s.hands[h]
  if (!c?.lid || c.tool) return '拿已封杯的饮品'
  if (s.hands[1 - h]) return '空出另一只手揭盖'
  if (s.clean.hands.some(Boolean)) return '先洗手再揭盖'
  if (!handReady(s, c)) return '还在摇，停稳再揭盖'
  if (c.stale || c.tainted || cupExpired(s, c) || c.slushUntil <= s.time)
    return '这杯不能补料，回收重做'
  if(c.film)c.peeledFilm=true
  setLid(c, false, s.time)
  c.openedLidAt = s.time
  // A head cannot be banked for later. Neither opening nor reshaking
  // resets ingredient or ice deadlines, nor restores broken layers.
  delete c.frothedAt
  delete c.foamUntil
  if (!c.blended) delete c.shakes
  post(s, '杯材', -5)
  s.ledger.replacedLids = (s.ledger.replacedLids ?? 0) + 1
  if(c.peeledFilm)return '旧膜已撕 · 补料后换新盖 ¥0.05'
  return '旧盖已弃 · 补料后换新盖 ¥0.05'
}
