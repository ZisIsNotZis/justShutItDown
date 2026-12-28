import { locked } from './press.js'
import { fruitTicket, sweepTicket } from './sweep-ticket.js'
import { recipe, ingredientError, errorFor } from './drinks.js'
import {
  withdrawalStep,
  flagged,
  fruitExpired,
  teaExpired,
} from './freshness.js'
import { nextLabel } from './labels.js'
// One hand starts the next cup while the metered tap fills the first.
// Restrict this rhythm to identical office drinks with a clean, working tap.
export function relay(s, o, mid, stage, alternate = false) {
  if (
    !s.auto ||
    !o?.admin ||
    o.qty < 5 ||
    o.drink !== 'melon' ||
    o.items ||
    s.book.accepting ||
    s.clean.hands.some(Boolean) ||
    s.clean.sensorSmear ||
    (s.reserve?.flow && !s.tea) ||
    s.jug?.running
  )
    return
  const [left, right] = s.hands
  const same = (c) =>
    c?.label?.id === o.id && !flagged(s, c) && !c.milk && !c.sugar && !c.pearls
  const base = (c) => same(c) && c.fruit && c.hits >= 4 && !c.lid && !c.ice
  const target = recipe(o).tea
  const finish =
    right &&
    same(right) &&
    !ingredientError({ ...right, ice: right.ice || o.ice }, o)
  if (finish) {
    if (!mid && base(left) && !left.tea && s.tea >= target && !teaExpired(s))
      return [1, '左键放下一杯瓜底，右手留着上一杯']
    if (
      mid &&
      base(mid) &&
      !s.open &&
      !mid.tea &&
      s.tea >= target &&
      !teaExpired(s)
    )
      return ['茶阀', '点红阀，接茶时右手继续出杯']
    if (!right.ice && o.ice && !right.lid)
      return s.ice.bin
        ? ['加冰', '右键给上一杯加冰']
        : ['制冰机', '右键到后场给上一杯加冰']
    if (!right.lid) return ['封杯', '右键封好上一杯']
    if (!errorFor(right, o, s.time)) return ['出餐', '右键交上一杯，左手接着做']
  }
  if (right || !base(mid)) return
  if (
    !left &&
    s.open &&
    s.reserve &&
    !s.reserve.tea &&
    !s.reserve.brew &&
    s.tea <= 1000 &&
    o.left > 3
  )
    return
  const full = !s.open && Math.abs(mid.tea - target) < 1e-6
  if (!s.open && !full) return
  const collect =
    full && left && !left.tool
      ? [1, '右键取接满的杯，左手留着下一杯']
      : undefined
  // A row has already spent its fruit and paper. Do not fetch a sixth
  // ticket while a dated base from the current row is within reach.
  const start = stage === 'left' ? 3 : 8
  let staged
  if (
    stage &&
    !left &&
    !s.partner &&
    !(stage === 'left' && s.press && s.press.stage !== 'idle')
  ) {
    for (let i = start; i < start + 5; i++) {
      const c = s.slots[i]
      if (
        !same(c) ||
        c.label.n === mid.label.n ||
        c.tea ||
        c.ice ||
        c.lid ||
        locked(s, i) ||
        s.shaker?.jobs[i] ||
        !sweepTicket(s, c) ||
        (!c.fruit && !fruitTicket(s, c))
      )
        continue
      if (staged == null || c.label.n < s.slots[staged].label.n) staged = i
    }
  }
  // If the valve stops mid-stroke, finish the base before walking back.
  if (
    s.tea < target - mid.tea + target ||
    (!left?.fruit &&
      !s.slots[staged]?.fruit &&
      (!s.melon || fruitExpired(s))) ||
    s.clean.cycle ||
    (s.clean.rod && s.time + 4 >= s.clean.rodUntil)
  )
    return collect
  if (!left && s.open && staged != null)
    return [
      staged,
      '左键拿第 ' + s.slots[staged].label.n + ' 杯，趁接茶做下一杯',
    ]
  if (!left && s.open && !stage && nextLabel(s)?.id === o.id)
    return ['取杯', '定量接茶中，左键取下一杯']
  if (
    !left ||
    left.tool ||
    left.tea ||
    left.lid ||
    left.ice ||
    flagged(s, left)
  )
    return collect
  if (!left.label && nextLabel(s)?.id === o.id)
    return ['标签机', '左键给下一杯贴签']
  if (!same(left)) return collect
  if (!left.fruit) {
    if (s.clean.scoopWash || s.clean.scoop === 'held' || s.clean.scoopUntil <= s.time)
      return collect
    if (alternate) {
      const withdraw = withdrawalStep(s, 1)
      if (withdraw) return withdraw
    }
    return ['加瓜', '左键给下一杯加瓜']
  }
  if (left.hits < 4)
    return [
      '暴锤',
      full
        ? '左键先捣完下一杯，再取接满的茶'
        : '左键按住暴锤牌，趁接茶捣下一杯',
    ]
  return collect
}
