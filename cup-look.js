import { melonHits } from './lemon.js'
import { carryingCups } from './passing-grip.js'
import { mixProgress } from './mixing.js'
import { flagged, cupWarning } from './freshness.js'
import { recipe, stratified } from './drinks.js'

// Only the local grip changes. Contact poses own the hands during a pour,
// pickup, handoff or strike, even when the inspection key stays down.
export function cupLook(s, prior, dt, requested, busy) {
  if (busy || !carryingCups(s, s.hands)) return 0
  return requested
    ? Math.min(1, prior + dt / 0.25)
    : Math.max(0, prior - dt / 0.2)
}

export function liftCup(g, hand, amount, aspect) {
  const t = amount * amount * (3 - 2 * amount)
  const side = hand ? 1 : -1
  const depth = Math.min(0.64, Math.max(0.505, 0.44 / aspect))
  g.position.x += side * (0.163 - 0.23) * t
  g.position.y += 0.135 * t
  g.position.z += (0.58 - depth) * t
  g.rotation.y = side * 1.38 * t
}

export function seenCup(s, c, h) {
  const side = h ? '右手' : '左手'
  const label = c.label
  const line = label && !label.void ? recipe(label) : null
  const parts = [
    side + (label?.id != null ? ' #' + label.id + ' / ' + (label.n ?? 1) : ''),
  ]
  if (line) parts.push(line.name)
  if (label?.void) parts.push('废签')
  if (c.burstPearls) parts.push('珍珠锤裂了，回收重做')
  else if (c.pearls || line?.pearls) {
    const scoops = c.pearls ?? 0
    parts.push(scoops ? '整珠 ' + scoops + ' 勺' : '杯底没珠')
    if (line && scoops !== (line.pearls ?? 0))
      parts.push(line.pearls ? '签要 ' + line.pearls + ' 勺' : '签上没珠')
  }
  if (c.lemon) parts.push('柠檬片')
  if (stratified(c)) parts.push('茶在上层')
  else if (c.milk && c.tea)
    parts.push(
      c.blended
        ? '已搅打'
        : mixProgress(c, s.time) >= 1
          ? c.heatMix >= 1 || c.pearlsThroughTea
            ? '茶奶已混合'
            : '奶茶摇匀'
          : '茶奶未混匀',
    )
  else if (c.fruit)
    parts.push(
      c.blended ? '瓜已打绵' : melonHits(c) >= 4 ? '瓜已捣碎' : '还有瓜块',
    )
  else if (c.tea) parts.push('有茶')
  else if (c.milk) parts.push('有奶')
  else if (c.sugar) parts.push('有糖浆')
  else if (!c.pearls && !c.ice && !c.sugar && !c.lemon) parts.push('空杯')
  if (c.ice && !c.blended) parts.push('加过冰')
  if (!label?.void && flagged(s, c)) parts.push('这杯得回收')
  return parts
    .concat(!label && cupWarning(s, c))
    .filter(Boolean)
    .join(' · ')
}
