import { cubeLife } from './cup-ice.js'

// Open containers use the same clock as cups. Cold storage pauses it:
// keep only previously exposed portions, oldest first. The rest are fresh.
export function storedAt(s, source, i = 0) {
  return s.time - (s.ice[source + 'Ages']?.[i] ?? 0)
}
export function drawIce(s, source, n) {
  const starts = Array.from({ length: n }, (_, i) => storedAt(s, source, i))
  const key = source + 'Ages'
  const ages = s.ice[key]
  if (ages) {
    if (source === 'reserve' && n && ages.length) s.ice.returnUsed = true
    ages.splice(0, n)
    if (!ages.length) delete s.ice[key]
  }
  s.ice[source] -= n
  return starts
}
export function dateBucket(bucket, now) {
  if (bucket?.tool === '冰桶') bucket.iceAt ??= Array(bucket.count).fill(now)
}
export function bucketWater(bucket, now) {
  let n = 0
  while (n < bucket.count && now - bucket.iceAt?.[n] >= cubeLife) n++
  return n
}
export function bucketHint(bucket, now) {
  const water = bucketWater(bucket, now)
  if (water) return '冰桶 · ' + water + ' 份已化水，去加冰台滤掉'
  const age = now - bucket.iceAt?.[0]
  return (
    '冰桶 ×' +
    bucket.count +
    (age >= cubeLife * 0.75
      ? ' · 有些只剩冰碴，快用'
      : age >= cubeLife * 0.5
        ? ' · 已有融水'
        : '')
  )
}
export function unloadBucket(s, bucket, source, limit) {
  dateBucket(bucket, s.time)
  const waste = bucketWater(bucket, s.time)
  if (waste) {
    bucket.iceAt.splice(0, waste)
    bucket.count -= waste
    s.ledger.wasteIce = (s.ledger.wasteIce ?? 0) + waste
  }
  const n = Math.min(bucket.count, limit - s.ice[source])
  const carried = bucket.iceAt
    .splice(0, n)
    .map((at) => s.time - at)
    .filter((age) => source === 'reserve' || age > 0)
  if (source === 'reserve' && (n || waste)) {
    s.ice.returnUsed = true
    s.ice.returnSerial = (s.ice.returnSerial || 0) + 1
  }
  if (carried.length) {
    const ages = (s.ice[source + 'Ages'] ??= [])
    ages.push(...carried)
    ages.sort((a, b) => b - a)
  }
  s.ice[source] += n
  bucket.count -= n
  return { n, waste }
}

// A separate return chute holds exposed portions ahead of fresh stock.
// Its wash circuit never touches the cabinet or the front bin.
export function returnStage(m) {
  const left = m.returnWash
  return left > 1 ? '冲洗' : left > 0.35 ? '消毒' : left > 0 ? '排水' : ''
}
export function returnCount(m) {
  return m.reserveAges?.length ?? 0
}
export function returnDirty(m) {
  return !!(m.returnUsed || returnCount(m))
}
export function returnHint(m) {
  const stage = returnStage(m)
  if (stage) return '退冰槽' + stage + '中 · 新冰照取'
  if (!returnDirty(m)) return '退冰槽已净'
  const n = returnCount(m)
  return n ? '撤掉退冰 ' + n + ' 份再洗 · 新冰留仓 · 也可先取用'
    : '退冰已用完 · 空手洗槽'
}
export function washReturn(s, h) {
  const m = s.ice
  if (s.hands[h]) return '空手点退冰槽'
  if (m.returnWash || !returnDirty(m)) return returnHint(m)
  const count = returnCount(m)
  if (count) {
    drawIce(s, 'reserve', count)
    s.ledger.wasteIce = (s.ledger.wasteIce ?? 0) + count
    s.ledger.returnWaste = (s.ledger.returnWaste ?? 0) + count
  }
  delete m.returnUsed
  m.returnWash = 2
  return '退冰槽冲洗中 · 弃退冰 ' + count + ' 份 · 新冰留仓'
}
