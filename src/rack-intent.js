import { fruitExpired } from './freshness.js'
// At these targets one click can mean either take or return. Compare the
// working hand only. Pad sweeps and continuous dosing have separate checks.
const exchanges = new Set([
  '加瓜', '捣棒', '瓜盆', '接瓜盒', '冰斗', '封杯', '按袋取盖',
  '取餐复秤', '定量奶壶', '端珠盒', '壶座', '取净壶', '清洗站',
])

export function rackIntent(s, id, h) {
  if (!exchanges.has(id) || (h !== 0 && h !== 1)) return
  const item = s.hands[h]
  if (id === '加瓜' && !item)
    return fruitExpired(s)
      ? '清瓜/' + s.fruitDates[0]
      : ['取勺', s.clean.scoop, s.clean.scoopUse].join('/')
  if (!item) return '空手'
  if (id === '取餐复秤' && !item.tool)
    return ['样杯', s.day, item.label?.id, item.label?.n, item.lid, item.milk, item.shakes].join('/')
  if (!item.tool) return '持杯'
  // Returning or washing a loaded tool may discard what is left.
  return [item.tool, !!item.catchTray, item.count, item.tea, item.until,
    item.end, item.iceAt, item.dates?.join(',')].join('/')
}
