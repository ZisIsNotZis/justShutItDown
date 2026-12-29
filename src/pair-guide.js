import { flagged, teaExpired } from './freshness.js'
import { nextLabel } from './labels.js'
import { locked } from './press.js'
import { recipe, errorFor } from './drinks.js'

// Carry two matching drinks along the counter. The valve still serves one
// cup at a time. While it runs, leave control to the normal valve prompts.
export function pairGuide(s, o, mid) {
  if (
    s.open ||
    s.clean.sensorSmear ||
    locked(s, 1) ||
    s.shaker?.jobs[1] ||
    !o?.admin ||
    o.items ||
    o.sugar ||
    o.extraPearls ||
    o.drink !== 'melon' ||
    o.qty < 12 ||
    o.left < 2 ||
    s.book.accepting ||
    s.clean.hands.some(Boolean) ||
    (s.reserve?.flow && !s.tea) ||
    s.jug?.running
  )
    return
  const [left, right] = s.hands
  const { tea: target, tolerance } = recipe(o)
  const valid = (c) =>
    !c.tool &&
    !c.blended &&
    !flagged(s, c) &&
    !c.sugar &&
    !c.pearls &&
    !c.milk &&
    (!c.label || c.label.id === o.id)
  if ([left, right, mid].some((c) => c && !valid(c))) return
  const base = (c) => c?.label && c.fruit && c.hits >= 4
  const full = (c) => base(c) && Math.abs(c.tea - target) <= tolerance + 1e-6
  if (mid) {
    if (
      !right &&
      left?.fruit &&
      mid.fruit &&
      !mid.tea &&
      !left.tea &&
      !base(mid) &&
      left.label &&
      mid.label
    ) {
      if (s.clean.cycle) return [null, '等洗棒完成，捣棒自动归架']
      if (s.clean.rod && s.clean.rodUntil <= s.time)
        return s.rodWasher
          ? ['原位洗棒', '右键按洗棒']
          : ['捣棒', '右键棒上残留到期，拿下送洗']
      return [1, '右键拿回第二杯，接着捣瓜']
    }
    if (!base(mid) || mid.lid || mid.ice) return
    const first = !left && base(right) && !right.tea
    const second = !right && full(left)
    if (!first && !second) return
    if (full(mid))
      return [
        1,
        first ? '左键取回第一杯，右手留着瓜底' : '右键取回第二杯，两杯一起走',
      ]
    if (
      mid.tea < target - tolerance &&
      s.tea >= target - mid.tea &&
      !teaExpired(s)
    )
      return [
        '茶阀',
        first ? '点红阀接第一杯，留意杯量' : '点红阀接第二杯，留意杯量',
      ]
    return
  }
  if (full(left) && full(right)) {
    for (const [c, key] of [
      [left, '左键'],
      [right, '右键'],
    ]) {
      if (o.ice && !c.ice && !c.lid)
        return s.ice.bin
          ? ['加冰', key + '给这杯加冰，再一起封杯']
          : ['制冰机', key + '在后场直接加冰']
    }
    if (
      (!o.ice && (left.ice || right.ice)) ||
      (o.ice && (!left.ice || !right.ice))
    )
      return
    if (!left.lid) return ['封杯', '左键先封第一杯']
    if (!right.lid) return ['封杯', '右键再封第二杯']
    if (!errorFor(left, o, s.time) && !errorFor(right, o, s.time))
      return ['出餐', '左键交第一杯，右手还有一杯']
    return
  }
  if (
    !left ||
    left.lid ||
    left.ice ||
    right?.lid ||
    right?.ice ||
    right?.tea ||
    teaExpired(s)
  )
    return
  if (full(left) && base(right) && s.tea >= target)
    return [1, '右键放第二杯瓜底，左手端稳第一杯']
  if (left.tea || s.tea < 2 * target) return
  if (!right) {
    if (
      s.auto ||
      left.label ||
      left.fruit ||
      s.melon < 2 ||
      s.fruitDates[0] <= s.time + 15 ||
      s.teaDate <= s.time + 15 ||
      s.clean.scoopWash || s.clean.scoop === 'held' ||
      s.clean.scoopUntil <= s.time + 15 ||
      s.clean.cycle ||
      (s.clean.rod && s.clean.rodUntil <= s.time + 15)
    )
      return
    const next = nextLabel(s)
    if (
      next?.id === o.id &&
      s.printer.roll.filter((l) => l.id === o.id && l.at <= s.time).length >= 2
    )
      return ['取杯', '右键再取一杯，两杯一起沿柜台做']
    return
  }
  if (!left.label || !right.label) {
    if (nextLabel(s)?.id !== o.id) return
    return ['标签机', left.label ? '右键贴第二张签' : '左键先贴第一张签']
  }
  if (!left.fruit || !right.fruit) {
    if (
      s.melon < Number(!left.fruit) + Number(!right.fruit) ||
      s.fruitDates[0] <= s.time
    )
      return
    return ['加瓜', left.fruit ? '右键给第二杯加瓜' : '左键给第一杯加瓜']
  }
  if (!base(left) || !base(right)) {
    if (s.clean.cycle) return [null, '等洗棒完成，捣棒自动归架']
    if (s.clean.rod && s.time >= s.clean.rodUntil)
      return [1, '右键暂放第二杯，腾手洗棒']
    return ['暴锤', base(left) ? '右键按住捣第二杯' : '左键按住捣第一杯']
  }
  return [1, '左键放第一杯瓜底，右手留着第二杯']
}
