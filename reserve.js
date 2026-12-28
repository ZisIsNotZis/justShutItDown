import { basketHint } from './basket-cycle.js'
import { discardTank } from './tea-loss.js'
import {
  advanceBrew, tankCycle, tankStage, washExpired, washLeft,
  brewAction,
  brewStatus,
  liftPrice,
  liftHint,
} from './brew.js'
import { buyEquipment } from './day.js'
import { teaExpired } from './freshness.js'

export const price = 64
export const feedPrice = 32
export const feedKeys = ['空桶自补', '开启自补', '停用自补']
export const reserveKeys = [
  '备茶桶',
  '备茶下放',
  '备桶取渣',
  '备桶提篮器',
  ...feedKeys,
]
const rate = 1000
function tank() {
  return {
    tea: 0,
    teaDate: null,
    brew: 0,
    flow: 0,
    leaves: { spent: false, rinse: 0 },
  }
}
export function emptyReserve(s) {
  if (!s.reserve) return
  discardTank(s, s.reserve, 'closing')
  const { autoLift: installed, liftMeter } = s.reserve
  s.reserve = tank()
  if (installed) s.reserve.autoLift = true
  if (liftMeter) s.reserve.liftMeter = liftMeter
}
export function advanceReserve(s, dt) {
  const v = s.reserve
  if (!v) return
  v.leaves.rinse = Math.max(0, v.leaves.rinse - dt)
  advanceBrew(v, dt, s)
  transfer(s, dt)
}
function transfer(s, dt) {
  const v = s.reserve
  if (!v.flow) return
  v.flow = Math.max(0, v.flow - dt)
  if (v.flow < 1e-8) v.flow = 0
  const left = Math.min(v.tea, v.flow * rate)
  // The inlet (1000 ml/s) outruns either outlet (at most 250 ml/s).
  // Once the bottom is wet we can credit this step's inflow before pouring.
  // Rebuilding from the initial batch would put dispensed tea back.
  s.tea = s.tea + v.tea - left
  v.tea = left
  if (!v.flow) v.teaDate = null
}
export function reserveHint(s, id) {
  const v = s.reserve
  if (!v) return '高位备茶桶 ¥' + price + ' · 主桶接茶时另泡 0.5～3 升'
  if (id === '备桶提篮器')
    return v.autoLift
      ? '备桶 · ' +
          liftHint(v) +
          '\n右键' +
          (s.prepper?.teaReserve
            ? '收回备桶派工'
            : '让小禾泡备茶，需开启空桶自补') +
          ' · 已泡 ' +
          (s.prepper?.reserveLitres ?? 0) +
          ' 升'
      : '备桶独立提篮器 ¥' + liftPrice + ' · 须在滤篮升起时安装'
  if (feedKeys.includes(id)) {
    if (s.autoFeed == null)
      return (
        '空桶自补阀 ¥' +
        feedPrice +
        ' · 主桶用尽才下放，' +
        (v.autoLift ? '备桶自动提篮' : '备桶仍需手动提篮')
      )
    if (!s.autoFeed) return '已停自补 · 点此恢复'
    if (v.flow) return '正在下放 · 停用不打断本次'
    if (v.tea && !canFinish(s, v, s.time)) return '备茶来不及放完 · 本次不自补'
    return '主桶空了自动下放 · 不弃尾茶 · 点击停用'
  }
  if (id === '备桶取渣') return basketHint(v.leaves, v.flow)
  if (v.flow && tankStage(s, s.time)) return tankStage(s, s.time) + ' · 备茶留在上桶'
  if (v.flow)
    return (
      '下放中 · ' +
      Math.ceil(v.flow) +
      ' 秒 · ' +
      (s.tea ? '主桶可接茶' : '等首股茶入桶')
    )
  if (v.brew || v.steepedAt != null) return '备桶 · ' + brewStatus(v, s.time)
  if (teaExpired(v, s.time)) return '备茶已过期 · 清渣后重新投茶'
  if (v.tea)
    return (
      '备茶 ' +
      v.tea +
      ' ml · 余 ' +
      Math.ceil(v.teaDate - s.time) +
      ' 秒 · 主桶不足 270 ml 点下放'
    )
  return v.leaves.spent
    ? '备桶先取渣'
    : v.leaves.rinse
      ? '备桶冲洗中'
      : v.autoLift
        ? '备茶桶 · 持茶包投茶，到点自动提篮'
        : '备茶桶 · 持茶包投茶，绿灯手动提篮'
}
export function reserveAction(s, id, h) {
  const v = s.reserve
  if (!v) {
    if (id !== '备茶桶' || s.hands[h]) return '空手点备茶桶安装'
    if (s.money < price) return '备茶桶还差 ¥' + (price - s.money).toFixed(2)
    buyEquipment(s, '备茶桶', price * 100)
    s.reserve = tank()
    return '备茶桶装好 · 和主桶共用热水'
  }
  if (id === '备桶提篮器') {
    if (s.hands[h]) return '空手安装备桶提篮器'
    if (v.autoLift && h === 1) {
      if (!s.prepper) return '先请小禾'
      if (!s.prepper.teaReserve && !s.autoFeed)
        return '先开启空桶自补，备茶才能自动下放'
      s.prepper.teaReserve = !s.prepper.teaReserve
      return s.prepper.teaReserve
        ? '小禾：备桶我来泡，停自补我就停投。'
        : '小禾：备桶归你，已泡的照常提篮。'
    }
    return brewAction(s, '自动提篮', h, v)
  }
  if (feedKeys.includes(id)) {
    if (s.hands[h]) return '空手操作自补阀'
    if (id === '空桶自补' && s.autoFeed != null) return '已安装自补阀'
    if (id !== '空桶自补' && s.autoFeed == null) return '先装自补阀'
    if (s.autoFeed == null) {
      if (s.money < feedPrice)
        return '自补阀还差 ¥' + (feedPrice - s.money).toFixed(2)
      buyEquipment(s, '空桶自补', feedPrice * 100)
    }
    s.autoFeed = id !== '停用自补'
    return s.autoFeed
      ? '空桶自补已开 · ' + (v.autoLift ? '备桶自动提篮' : '备桶记得提篮')
      : '已停自补 · 已开的下放阀照常放完'
  }
  if (id === '备桶取渣') return brewAction(s, '取茶渣', h, v)
  if (id === '备茶桶') {
    if (v.tea && !teaExpired(v, s.time)) return reserveHint(s, id)
    return brewAction(s, '泡茶', h, v)
  }
  if (s.hands[h]) return '空手开下放阀'
  if (v.flow || !v.tea || teaExpired(v, s.time)) return reserveHint(s, id)
  if (!canFinish(s, v, s.time)) return '备茶临期，来不及下放'
  if (s.open || s.jug?.running) return '先关出茶阀'
  if (s.brew || s.steepedAt != null) return '主桶还在泡茶'
  if (s.tea >= 270 && !teaExpired(s)) return '先把主桶用到不足 270 ml'
  return beginFeed(s)
}
function canFinish(s, v, now) {
  const delay = teaExpired(s, now) ? tankCycle : washLeft(s, now)
  return v.teaDate - now > delay + v.tea / rate + 1e-8
}
export function readyReserve(s) {
  const v = s.reserve
  return v?.tea && !v.flow && canFinish(s, v, s.time)
}
// Both outlets close when the tank empties. Only the unused part of this
// simulation step is available to the feed pipe.
export function autoFeed(s, elapsed = 0) {
  const v = s.reserve
  if (
    !s.autoFeed ||
    s.tea ||
    s.open ||
    s.jug?.running ||
    s.brew ||
    s.steepedAt != null ||
    !v?.tea ||
    v.flow ||
    !canFinish(s, v, s.time - elapsed)
  )
    return
  s.ledger.autoTea = (s.ledger.autoTea ?? 0) + v.tea
  beginFeed(s, elapsed)
  if (elapsed > 0) transfer(s, elapsed)
  return true
}
function beginFeed(s, elapsed = 0) {
  const v = s.reserve
  const delay = elapsed ? washLeft(s, s.time - elapsed) : washExpired(s, s)
  const drainTime = v.tea / rate + delay
  discardTank(s, s, 'replaced')
  s.tea = 0
  // Both tanks can finish steeping at the same instant.
  s.feedSequence = (s.feedSequence ?? 0) + 1
  s.teaDate = v.teaDate
  v.flow = drainTime
  if (tankStage(s, s.time)) return reserveHint(s, '备茶下放')
  return '下放备茶 · ' + drainTime + ' 秒后自停'
}
