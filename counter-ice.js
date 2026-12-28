import { docked } from './dock-alignment.js'
import { buyEquipment, post } from './day.js'
import { binSize, bucketSpace } from './ice.js'
export const makerPrice = 88
export const iceSeconds = 4
export const iceKey = '台上制冰'
export const iceSteps = {
  制冰加一: 1,
  制冰减一: -1,
  制冰加十: 10,
  制冰减十: -10,
}
export function makerControl(id) {
  return id === iceKey || Object.hasOwn(iceSteps, id)
}
export function iceQuota(m) {
  return m.left == null
    ? '连续'
    : m.left === 0
      ? '已停'
      : '余 ' + m.left + ' 份'
}
// Set how many more portions should fall. A full bin, a moved station
// or a bucket in transit never consumes this allowance.
export function dialIce(s, h, id) {
  if (s.hands[h]) return '腾一只手调出冰量'
  const m = s.maker
  if (!m) return '先安装台上制冰机'
  const delta = iceSteps[id]
  if (delta < 0 && !m.left) return '向上滚动设份数 · Shift 每格十份'
  m.left = Math.max(0, Math.min(999, (m.left ?? 0) + delta))
  if (!m.left) {
    m.on = false
    m.progress = 0
    return '定量已清零 · 再开机连续制冰'
  }
  return (m.on ? '还制 ' : '开机后制 ') + m.left + ' 份 · 到数停机'
}
export function iceAligned(s) {
  return docked(s, '加冰')
}
export function iceStop(s) {
  if (s.ice.wash) return '冲洗中'
  if (!iceAligned(s)) return '对准右一'
  if (s.ice.bin >= binSize) return '满盒待机'
  if (s.ice.bin + bucketSpace(s) >= binSize) return '给冰桶留位'
}
export function makerHint(s) {
  const m = s.maker
  if (!m)
    return (
      '台上制冰 ¥' +
      makerPrice +
      ' · 固定右一 · 每 ' +
      iceSeconds +
      ' 秒一份，水电 ¥0.01/份'
    )
  const reserved = bucketSpace(s)
  const state = m.on
    ? (iceStop(s) ?? Math.ceil(iceSeconds - m.progress) + ' 秒后落冰')
    : m.left === 0
      ? '点此连续制冰'
      : '点此开机'
  return (
    state +
    (reserved ? ' · 留桶位 ' + reserved + ' 份' : '') +
    ' · 本班制 ' +
    (s.ledger.madeIce ?? 0) +
    ' 份 · ' +
    iceQuota(m) +
    ' · 滚轮调余量，Shift 每格十份'
  )
}
export function switchMaker(s, h) {
  if (s.hands[h]) return '空手操作台上制冰机'
  if (s.maker?.on) {
    s.maker.on = false
    return '台上制冰已停'
  }
  if (s.ice.wash) return '先等冰盒洗好'
  if (!iceAligned(s)) return '先把加冰台放回右一，横移和前后各不超过 4 厘米'
  if (!s.maker) {
    if (s.money < makerPrice) return '安装台上制冰需要 ¥' + makerPrice
    buyEquipment(s, '台上制冰机', makerPrice * 100)
    s.maker = { progress: 0 }
  }
  if (s.maker.left === 0) delete s.maker.left
  s.maker.on = true
  return makerHint(s)
}
export function freezeFront(s, dt) {
  const m = s.maker
  if (!m?.on || iceStop(s)) return
  const limit = binSize - bucketSpace(s)
  const elapsed = m.progress + dt
  const n = Math.min(
    m.left ?? Infinity,
    limit - s.ice.bin,
    Math.floor((elapsed + 1e-9) / iceSeconds),
  )
  m.progress = Math.max(0, elapsed - n * iceSeconds)
  if (!n) return
  if (m.left != null) {
    m.left -= n
    if (!m.left) {
      m.on = false
      m.progress = 0
    }
  }
  s.ice.bin += n
  if (s.ice.bin === limit) m.progress = 0
  s.ice.used = true
  s.ledger.madeIce = (s.ledger.madeIce ?? 0) + n
  post(s, '前台制冰水电', -n)
}
