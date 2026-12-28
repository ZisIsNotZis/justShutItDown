import { melonHits } from './lemon.js'
import { recipe, volume } from './drinks.js'
import { closeNow } from './brew.js'

// A scale reading maps to tea dose only after the fruit has settled.
// Floating ice, syrup, pearls or other fruit invalidate the yellow line.
export function melonLine(c, target) {
  return !!(
    target === 300 &&
    c?.label?.drink === 'melon' &&
    c.fruit &&
    melonHits(c) >= 4 &&
    !c.sugar &&
    !c.ice &&
    !c.milk &&
    !c.pearls &&
    !c.lemon &&
    !c.lid
  )
}

// Clip height follows the visible liquid surface, never the requested
// ingredients that have not yet been added. Floating solids obscure the line.
export function tapMark(c) {
  if (
    !c?.label?.drink ||
    c.label.void ||
    c.lid ||
    c.black ||
    c.ice ||
    c.lemon ||
    c.dose ||
    c.meterDose ||
    c.blended ||
    c.milkBelow ||
    (c.fruit && melonHits(c) < 4)
  )
    return
  const r = recipe(c.label)
  if (!r || r.black || r.layered || r.lemon || !!c.fruit !== !!r.fruit) return
  const ml = volume(c) - c.tea + r.tea
  if (ml > 500) return
  return Math.round(ml)
}

export function rememberLatePour(s, c) {
  const l = c.label
  if (
    s.auto ||
    !l?.drink ||
    !l.id ||
    !l.n ||
    c.black ||
    l.void ||
    (l.drink === 'melon' && !c.fruit) ||
    c.tainted ||
    c.stale
  )
    return
  const r = recipe(l)
  if (r && !r.black && !r.layered && c.tea > r.tea + r.tolerance + 1e-6)
    s.ledger.lastHeavyTea = { id: l.id, n: l.n, tea: Math.round(c.tea) }
}

export function retryPour(s, c) {
  const last = s.ledger.lastHeavyTea
  return !s.auto && last && last.id === c.label?.id && last.n === c.label?.n
    ? last
    : null
}

export function manualPrompt(s, c, target) {
  if (melonLine(c, target)) return melonPrompt(s, c)
  const retry = retryPour(s, c)
  const mark = tapMark(c)
  const clip = mark && mark !== target ? ' · 看杯壁 ' + mark + ' ml 夹线' : ''
  if (!s.open)
    return (
      (retry ? '上杯茶 ' + retry.tea + ' ml · ' : '') +
      '点红阀开始接茶，接近 ' +
      target +
      ' ml 再点一次' +
      clip
    )
  if (closeNow(s, c.tea, target)) return '现在点红阀关水！'
  if (retry && !s.trickle && c.tea >= target - 70)
    return 'Shift + 点红阀收小，再点关阀'
  const fine = s.trickle ? '已收小 · ' : ''
  if (volume(c) === c.tea && target === 220)
    return fine + '盯住杯壁近侧，200 往上一格是 220 ml，快到就关'
  return fine + '盯住茶量，接近 ' + target + ' ml 就点红阀' + clip
}

export function melonPrompt(s, c) {
  const retry = retryPour(s, c)
  if (!s.open)
    return retry
      ? '上杯茶 ' + retry.tea + ' ml · 点红阀，黄线前收小'
      : '瓜占 100 ml，点红阀加茶 300 ml 到黄线'
  if (closeNow(s, c.tea, 300)) return '现在点红阀关水！'
  if (s.trickle) return '已收小 · 盯住杯壁近侧，快到 400 黄线就点红阀'
  if (retry && c.tea >= 230) return 'Shift + 点红阀收小，再点关阀'
  return '盯住杯壁近侧，快到 400 黄线就点红阀'
}

export function heldTapCue(s, seat) {
  if (!s.open || !s.tapGrip || s.tapGrip.seat !== seat) return
  const c = s.slots[1]
  if (!c || c.lid) return '松开空格！阀下没敞口杯'
  const mark = tapMark(c)
  if (!mark) return '看杯量，松开空格关阀'
  const target = recipe(c.label).tea
  if (closeNow(s, c.tea, target)) return '现在松开空格关阀！'
  const speed = s.trickle ? '细流 · ' : target - c.tea <= 70 ? 'Shift 收小 · ' : ''
  if (melonLine(c, target))
    return speed + '茶快到 300 ml 松开空格 · 看杯壁 400 黄线'
  return speed + '接近 ' + target + ' ml 松开空格' +
    (mark !== target ? ' · 杯壁 ' + mark + ' ml 线' : '')
}
