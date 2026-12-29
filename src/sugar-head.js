import { worked } from './machine-log.js'
import { syrupExpired } from './syrup.js'
import { tipMissing, tipHint } from './sugar-tip.js'
import { itemFor, pour, volume } from './drinks.js'
import { buyEquipment } from './day.js'

export const headPrice = 24
export function sugarHint(s) {
  if (!s.syrup.reader) return '空手安装 · 按签补糖，手动泵保留'
  if (s.hands.every(c=>c && !c.tool)) return '空格按签补两杯糖 · 先右后左 · 余 ' + s.syrup.left + ' 泵'
  return '持杯点读签头 · 一道金线一泵，红线超两泵 · 余 ' + s.syrup.left + ' 泵'
}
// The dose marks travel with the cup even if its label is peeled off.
export function scanSugar(s, c, queued = false) {
  const rack = s.syrup
  if (!rack.reader) {
    if (c) return '空手安装读签头 · 下方糖泵可手动加糖'
    if (s.money < headPrice)
      return '读签头还差 ¥' + (headPrice - s.money).toFixed(2)
    buyEquipment(s, '糖泵读签头', headPrice * 100)
    rack.reader = true
    return '装好读签头 · 持杯点绿牌补糖'
  }
  if (!c) return sugarHint(s)
  const need = sugarNeed(s, c)
  if (typeof need !== 'number') return need
  const l = c.label
  const count = Math.min(need, rack.left)
  for (let i = 0; i < count; i++) {
    const before = rack.left
    const result = pour(s, c, '糖泵')
    if (rack.left === before) return result
  }
  if (!queued && s.ledger?.machineLog) worked(s, c, '糖泵读签头')
  rack.lastRead = {
    day: s.day,
    at: s.time,
    count,
    seq: (rack.lastRead?.seq ?? 0) + 1,
  }
  return count < need
    ? '瓶空了 · 换瓶再扫，差一泵'
    : '补了 ' + count + ' 泵 · ' + (l.sugar === 1 ? '半糖' : '全糖') + ' 到量'
}

// Preview the same signed quantity for coaching and scanning without
// opening a valve, charging stock or flashing the reader.
export function sugarNeed(s, c) {
  const rack = s.syrup
  if (c.lid) return '已封杯'
  const l = c.label
  const order = l && !l.void && s.book.queue.find((o) => o.id === l.id)
  const line = order && itemFor(order, l.n)
  if (
    !line ||
    line.done ||
    line.drink !== l.drink ||
    (line.sugar ?? 0) !== l.sugar
  )
    return '读签失败 · 请贴有效杯签'
  const need = l.sugar - (c.sugar || 0)
  if (need < 0) return '糖已经多了，不能抽回'
  if (!need) return l.sugar ? '糖够了 · 不重复出糖' : '这杯不加糖'
  if (volume(c) + 10 * need > 500) return '余量装不下整份糖'
  if (tipMissing(s)) return tipHint(s)
  if (syrupExpired(s)) return '糖浆已过期 · 拿整瓶换下'
  if (!rack.left) return '糖泵空了 · 下架取整瓶换上'
  return need
}
