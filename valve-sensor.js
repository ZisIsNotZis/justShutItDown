import { melonHits } from './lemon.js'
import { buyEquipment } from './day.js'
import { recipe, itemFor, teaTarget, volume } from './drinks.js'
import { cupExpired } from './freshness.js'
export const valvePrice = 50
export const sensorPrice = 38
export function switchSensor(s, h) {
  if (!s.auto) return '先在右侧安装定量阀'
  if (s.hands[h]) return '空手操作感应器'
  if (s.open) return '先关茶阀'
  if (s.sensor == null) {
    if (s.money < sensorPrice)
      return '杯签感应器还差 ¥' + (sensorPrice - s.money).toFixed(2)
    buyEquipment(s, '杯签感应器', 100 * sensorPrice)
  }
  s.sensor = !s.sensor
  if (s.sensor && s.clean.sensorSmear)
    return '感应开 · 镜头有茶渍，拿抹布擦感应牌'
  return s.sensor
    ? '感应开 · 贴签后放杯接茶，拿走就停'
    : '感应关 · 按红阀定量接茶'
}
export function scanCup(s, c) {
  if (s.clean.sensorSmear) return '读不到签 · 擦感应牌，或关感应改按红阀'

  return scanLabel(s, c)
}
export const reached = '已到茶量'
export function scanLabel(s, c, at = s.time) {
  if (!c || c.lid || c.stale || c.tainted || cupExpired(s, c, at))
    return '感应跳过 · 检查杯口和原料'
  const l = c.label
  const o = l && !l.void && s.book.queue.find((x) => x.id === l.id)
  const line = o && itemFor(o, l.n)
  if (
    !line ||
    line.done ||
    line.drink !== l.drink ||
    teaTarget(c) !== recipe(line).tea
  )
    return '感应跳过 · 需要有效杯签'
  if (recipe(line).black || c.black) return '红茶请到后场红壶接取'
  if (recipe(line).layered) return '雪线请用手壶沿冰缓倒'
  if (
    recipe(line).fruit &&
    (!c.fruit || (!recipe(line).blended && melonHits(c) < 4))
  )
    return '先把瓜捣好再放杯'
  if (!recipe(line).fruit && c.fruit) return '感应跳过 · 这杯不加瓜'
  const add = teaTarget(c) - c.tea
  if (add < -1e-8) return '茶底已超量'
  if (add <= 1e-8) return reached
  if (volume(c) + add > 500 + 1e-8) return '感应跳过 · 装不下'
  return ''
}
