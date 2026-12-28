import { bucketWater, returnHint, washReturn, drawIce, storedAt, unloadBucket } from './ice-batches.js'
import { hasDoser } from './ice-doser.js'
import { pour } from './drinks.js'
import { allHands } from './hands.js'
import { bankHint, switchBank, meterBank } from './ice-bank.js'
import { capacity, cycle, fillLimit, storageLimit } from './ice-limits.js'
export {capacity, cycle}
export const binSize = 12
export function iceStore() {
  return { bin: binSize, reserve: capacity, remaining: cycle }
}
export function drainIce(s) {
  s.ledger.wasteIce = (s.ledger.wasteIce || 0) + s.ice.bin
  s.ice.bin = 0
  delete s.ice.binAges
}
export function advanceIce(s, dt) {
  const m = s.ice
  if (m.returnWash) m.returnWash = Math.max(0, m.returnWash - dt)
  if (m.wash) m.wash = Math.max(0, m.wash - dt)
  const limit = fillLimit(s)
  if (m.reserve >= limit) return
  m.remaining -= dt
  while (m.remaining <= 0) {
    const before = m.reserve
    m.reserve = Math.min(limit, m.reserve + 6)
    meterBank(s, before, m.reserve)
    if (m.reserve === limit) {
      m.remaining = cycle
      break
    }
    m.remaining += cycle
  }
}
function carriedBucket(s) {
  return allHands(s).find(isBucket) ?? s.staff?.hands?.find(isBucket)
}
const isBucket = (c) => c?.tool === '冰桶'
export function bucketHeld(s) {
  return !!carriedBucket(s)
}
// The return filter keeps meltwater out of the bin. Even a fruit bucket
// can be redirected to drinks, so reserve its remaining solid portions.
export function bucketSpace(s) {
  const bucket = carriedBucket(s)
  return bucket ? bucket.count - bucketWater(bucket, s.time) : 0
}
export function iceAction(s, id, h) {
  if (id === '扩容仓') return switchBank(s, h)
  if (id === '洗退冰槽') return washReturn(s, h)
  const jacket = id === '保冷冰'
  const small = jacket || id === '四份冰'
  if (small && s.hands[h]) return '空手取四份冰 · 持杯点上方冰槽'
  const item = s.hands[h],
    m = s.ice,
    source = small || id === '制冰机' ? 'reserve' : 'bin'
  if (source === 'bin' && m.wash) return '冰盒冲洗中 · 可去后门直接加冰'
  if (id === '撤冰清洗') {
    if (item) return '空手启动冲洗'
    if (hasDoser(s)) return '先把冰斗挂回一起洗'
    if (s.maker) s.maker = { on: false, progress: 0 }
    if (!m.doserUsed && !m.used && !m.bin) return '冰盒已经洗净'
    const count = m.bin
    drainIce(s)
    m.doserUsed = false
    m.used = false
    m.wash = 2
    return (
      '弃冰 ' + count + ' 份 · ' + (s.doser ? '冰斗和冰盒' : '冰盒') + '冲洗中'
    )
  }
  if (item?.tool === '冰桶') {
    if (id === '倒掉') {
      s.ledger.wasteIce = (s.ledger.wasteIce || 0) + item.count
      s.hands[h] = null
      s.clean.hands[h] = true
      return '余冰已弃 · 洗手'
    }
    if (source === 'reserve' && m.returnWash) return '退冰槽洗消中 · 稍后再退或倒入前台'
    const { n, waste } = unloadBucket(
      s,
      item,
      source,
      source === 'bin' ? binSize : storageLimit(s),
    )
    if ((n || waste) && source === 'bin') m.used = true
    if (m.reserve >= fillLimit(s)) m.remaining = cycle
    if (!item.count) s.hands[h] = null
    if (waste)
      return (
        '滤掉 ' +
        waste +
        ' 份融水 · 入冰 ' +
        n +
        ' 份' +
        (item.count ? ' · 桶余 ' + item.count : '')
      )
    return item.count
      ? '还有 ' + item.count + ' 份 · 可退回制冰机'
      : '冰桶倒空，挂回'
  }
  if (!item) {
    if (source === 'bin') return '冰盒剩 ' + m.bin + ' 份 · 后门旁取冰桶'
    if (bucketHeld(s)) return '冰桶已取走'
    const count = jacket
      ? Math.min(m.reserve, 4)
      : Math.min(m.reserve, binSize - m.bin, small ? 4 : binSize)
    if (!count) return !jacket && m.bin === binSize ? '冰盒已满' : '制冰中'
    s.hands[h] = { tool: '冰桶', count, iceAt: drawIce(s, 'reserve', count) }
    if (jacket) {
      s.hands[h].forFruit = true
      return '提了 ' + count + ' 份 · 持桶点加瓜台隔层'
    }
    return '拿到 ' + count + ' 份冰 · 点加冰台倒入'
  }
  if (!m[source])
    return source === 'bin' ? '冰盒空了，去后门旁制冰机' : '还在制冰'
  const before = item.ice
  const result = pour(s, item, '加冰', storedAt(s, source))
  if (item.ice !== before) {
    drawIce(s, source, 1)
    if (source === 'bin') m.used = true
  }
  return result
}
export function iceHint(s, id) {
  if (id === '扩容仓') return bankHint(s)
  if (id === '洗退冰槽') return returnHint(s.ice)
  if (id === '四份冰')
    return bucketHeld(s)
      ? '冰桶已取走'
      : '空手提桶 · 最多四份，前台还放得下 ' +
          (binSize - s.ice.bin) +
          ' 份 · Shift 提冰给瓜台保冷'
  if (id !== '制冰机') {
    if (s.ice.wash) return '冰盒冲洗中 · ' + Math.ceil(s.ice.wash) + ' 秒'
    if (id === '撤冰清洗' && hasDoser(s)) return '先挂回冰斗再洗'
    if (id === '撤冰清洗')
      return '将丢弃 ' + s.ice.bin + ' 份余冰并冲洗 · 空手启动'
    return '冰盒 ' + s.ice.bin + '/12 · 后门制冰机补冰'
  }
  const m = s.ice
  return (
    '制冰机 ' +
    m.reserve +
    '/' +
    storageLimit(s) +
    (m.reserve < fillLimit(s) ? ' · ' + Math.ceil(m.remaining) + ' 秒后出冰' : '') +
    ' · 空手取桶 / 持杯加冰'
  )
}
