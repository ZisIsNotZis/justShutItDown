import {
  ingredientError,
  volume,
  itemFor,
  recipe,
  heatDuration,
  warmth,
} from './drinks.js'
import { cupExpired } from './freshness.js'
import { selectPearls } from './pearl-source.js'

// A portion size transfers to warm drinks, but they need a separate
// round trip to a heated pad before the usual finishing route.
function portion(line) {
  const r = recipe(line)
  return r?.pearls && !r.layered ? r.pearls : 0
}
export function lessonHint(s) {
  const sizes = Object.keys(s.pearlLessons ?? {})
  return sizes.length
    ? '阿满已学 ' +
        sizes.join('、') +
        ' 勺 · Shift 点' +
        (s.staff?.portionDuty ? '停派' : '派他补珍珠')
    : '拿按签加好珍珠的样杯点牌教阿满'
}
export function teachPortion(s, h) {
  const w = s.staff,
    c = s.hands[h]
  if (!w?.active) return '请阿满上班再教'
  if (s.clean.hands[h] || c?.tainted) return '手和样杯都得干净'
  if (!c) {
    if (!s.pearlLessons) return lessonHint(s)
    w.portionDuty = !w.portionDuty
    return w.portionDuty
      ? '阿满：珍珠我补，勺给我留着。'
      : '阿满：手里这杯做完，珍珠交还给你。'
  }
  const label = c.label
  const o = label && !label.void && s.book.queue.find((q) => q.id === label.id)
  const line = o && itemFor(o, label.n)
  const n = line && !line.done && portion(line)
  if (!n) return '拿在售的珍珠奶茶杯来教，雪线要先铺底'
  if (c.lid || c.stale || cupExpired(s, c)) return '拿没封口的新鲜样杯'
  if (c.pearls !== n || c.pearlCatch?.day !== s.day)
    return '阿满：签上写着 ' + n + ' 勺，按签舀好再给我看。'
  const r = recipe(line)
  const target = {
    ...c,
    milk: c.milk || r.milk,
    sugar: Math.max(c.sugar || 0, line.sugar || 0),
    ice: c.ice || line.ice,
  }
  const issue = ingredientError(target, line)
  if (issue || volume(target) > 500)
    return '阿满：这杯我可不敢照着学。' + (issue || '要溢杯了')
  const lessons = (s.pearlLessons ??= {})
  if (!lessons[n]) {
    lessons[n] = { day: s.day, id: o.id, cup: label.n }
    ;(s.ledger.portionLessons ??= []).push(n)
  }
  w.portionDuty = true
  return '阿满：记住了，' + n + ' 勺。给我留只手拿勺，别一趟塞两杯。'
}
export function learnedPortion(s, line) {
  if (recipe(line)?.hot) return 0
  const n = portion(line)
  return s.pearlLessons?.[n] ? n : 0
}
export function missingPortion(s, c, line) {
  const n = learnedPortion(s, line)
  if (
    !s.staff ||
    !n ||
    c.lid ||
    (recipe(line).blended && !c.blended) ||
    (!s.staff.portionDuty && !s.staff.hands.includes(c))
  )
    return 0
  return Math.max(0, n - (c.pearls || 0))
}
export function portionPlan(s, c, line) {
  return selectPearls(s, c, missingPortion(s, c, line), true)
}
export function portionBlock(s, c, line) {
  return portionPlan(s, c, line).problem
}

export function trainedWing(s, line) {
  const w = s.staff
  return !!(
    s.wings &&
    w?.active &&
    w.nearTap &&
    w.portionDuty &&
    recipe(line)?.hot &&
    s.pearlLessons?.[portion(line)]
  )
}

// Only the pearls may be missing. Milk and sugar must already be measured.
// Check the real outstanding line again on every approach to the pot.
export function warmPortion(s, c) {
  if (
    !c?.label ||
    c.label.void ||
    c.lid ||
    c.stale ||
    c.tainted ||
    !recipe(c.label)?.hot ||
    warmth(c, s.time) > 0 ||
    cupExpired(s, c)
  )
    return
  const o = s.book.queue.find((q) => q.id === c.label.id)
  const line = o && itemFor(o, c.label.n)
  if (!line || line.done || !recipe(line).hot || line.drink !== c.label.drink)
    return
  const n = portion(line)
  if (!n || !s.pearlLessons?.[n] || (c.pearls || 0) >= n) return
  const full = { ...c, pearls: n }
  if (ingredientError(full, line) || volume(full) > 500) return
  // Never start a dose that cannot survive even uninterrupted heating.
  const heat = heatDuration(line)
  if (c.until <= s.time + heat + 1 || o.due <= s.time + heat + 1)
    return { problem: '等不到热垫亮绿灯，先别加珠！' }
  return selectPearls(s, c, n - (c.pearls || 0), true, heat)
}
