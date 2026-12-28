import { shortCup } from './valve-risk.js'
import { melonHits } from './lemon.js'
import {
  recipe,
  iceNeeded,
  volume,
  ingredientError,
  canTopUp,
  foamHint,
  warmHint,
  snowHint,
  shakeCount,
  slushLeft,
  warmth,
  wings,
} from './drinks.js'
import { flagged, cupWarning } from './freshness.js'
import { closeNow } from './brew.js'

// A correct fill is only one part of the job. Reuse the physical
// shelf, heat and foam clocks instead of predicting an order verdict.
function finishCheck(s, c, r) {
  if (r.icePortions && c.blended && !slushLeft(c, s.time))
    return '冰沙已化，重做'
  if (r.layered) return snowHint(c)
  if (r.hot || warmth(c, s.time)) {
    const pad =
      (!s.open && s.slots[1] === c) ||
      (s.wings && wings.some((i) => s.slots[i] === c))
    return warmHint(c, s.time, pad)
  }
  if (ingredientError(c, c.label)) {
    if (!c.lid) return
    return canTopUp(c, c.label) ? '封杯台 Shift 揭盖补料' : '用料不符，核对杯签'
  }
  if (r.icePortions)
    return '冰沙还剩 ' + Math.ceil(slushLeft(c, s.time)) + ' 秒'
  const h = s.hands.indexOf(c)
  if (r.foam && c.lid) return foamHint(c, s.time, h < 0 ? undefined : h)
  if (!c.lid) return '待封杯'
  if (r.milk && !r.blended && !(c.shakes >= 4))
    return (
      (h < 0 ? '取杯' : h ? '按住 E' : '按住 Q') +
      ' 摇匀茶奶，还差 ' +
      (4 - shakeCount(c, s.time)) +
      ' 下'
    )
}
// Check only the physical cup being consulted. Quantities refer to the
// printed ticket, not unseen order changes or an inferred sale outcome.
export function cupCheck(s, c) {
  const label = c?.label
  if (!label || label.void || c.tool || !Number.isFinite(c.tea)) return
  const r = recipe(label)
  if (!r) return
  if (flagged(s, c)) return '这杯已不能交付，请丢弃重做'
  const parts = []
  const ml = Math.round(c.tea)
  const total = Math.round(volume(c))
  const off = c.tea - r.tea
  const range =
    off > r.tolerance + 1e-6
      ? '超量'
      : off < -r.tolerance - 1e-6
        ? '未到线'
        : '在范围内'
  if (c.tea && (c.mixedTea || !!c.black !== !!r.black))
    return '茶底不符 · ' + ingredientError(c, label)
  parts.push(
    (r.black ? '红茶 ' : '茶 ') + ml + '/' + r.tea + ' ml（' + range + '）',
  )
  if (ml !== total) parts.push('含料约 ' + total + ' ml')
  if (c.burstPearls) parts.push('珍珠已锤裂')
  if (r.lemon || c.lemon)
    parts.push(
      !r.lemon
        ? '多了柠檬'
        : !c.lemon
          ? '缺柠檬'
          : r.infusion
            ? '热浸 ' + Math.floor(c.infused ?? 0) + '/' + r.infusion + ' 秒'
            : '取汁 ' + (c.juice || 0) + '/2 · 捶皮 ' + (c.zest || 0) + '/2',
    )
  if (r.fruit || c.fruit)
    parts.push(
      !r.fruit
        ? '多了瓜'
        : !c.fruit
          ? '缺瓜'
          : r.blended
            ? c.blended
              ? '已搅打'
              : '瓜块待搅打'
            : '捣瓜 ' + melonHits(c) + '/4',
    )
  for (const [name, actual, target, unit] of [
    ['珍珠', c.pearls, r.pearls, '勺'],
    ['奶', c.milk, r.milk, 'ml'],
    ['糖', c.sugar, label.sugar, '泵'],
    ['冰', Number(c.ice || 0), iceNeeded(label), '份'],
  ])
    if (actual || target)
      parts.push(name + ' ' + (actual || 0) + '/' + (target || 0) + ' ' + unit)
  const finish = finishCheck(s, c, r)
  if (finish) parts.push(finish)
  const warning = cupWarning(s, c)
  if (warning) parts.push(warning)
  return parts.join(' · ')
}
export function tapCheck(s, aim) {
  if (!s.open) return ''
  if (aim !== 1 && aim !== '茶阀' && aim !== '小流量')
    return '茶阀开着 · 松开 R 看阀下'
  const c = s.slots[1]
  if (!c || c.lid) return '茶阀开着，没杯接茶！松开 R，点红阀'
  if (!c.label || c.label.void || !recipe(c.label) || flagged(s, c))
    return '茶阀开着 · 松开 R 看杯，点红阀停茶'
  const target = recipe(c.label).tea
  const level = '阀下茶 ' + Math.round(c.tea) + ' / ' + target + ' ml'
  if (volume(c) >= 500 - 1e-6) return level + ' · 杯满了！松开 R，点红阀'
  if (shortCup(s)) return level + ' · 装不下！松开 R，点红阀'
  if (s.auto) return level + ' · 定量放茶中'
  return (
    level +
    (closeNow(s, c.tea, target)
      ? ' · 松开 R，立即点红阀！'
      : ' · 松开 R 看杯，接近目标点红阀')
  )
}
