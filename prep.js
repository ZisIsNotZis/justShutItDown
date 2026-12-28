import { addPortions, withdrawPortions } from './fruit-receiver.js'
import { iceFraction, loseTopIce } from './loose-ice.js'
import { solidFraction } from './cup-ice.js'
import { takeFruitLot } from './lot-plan.js'
import { loseMilk } from './milk-loss.js'
import { citrusStrike, melonHits, lemonHint } from './lemon.js'
import { fruitDocked, workPads, padOpen } from './layout.js'
import { toolOut } from './hands.js'
import { volume, warmth } from './drinks.js'
import { fruitExpired, cupExpired } from './freshness.js'
import { soilRod } from './hygiene.js'
import { cup, drawCups, returnStack, shortage, advanceLoose } from './cup-stock.js'
// Positions are in metres, ordered to keep old saves' valve index stable.
export const fixedPads = [
  [-0.36, 0.27],
  [0, 0.27],
  [0.36, 0.27],
  ...Array.from({ length: 5 }, (_, i) => [-2.04 + i * 0.32, 0.42]),
  ...Array.from({ length: 5 }, (_, i) => [0.76 + i * 0.32, 0.42]),
]
export const pads = [...fixedPads, ...workPads]
export { cup }
export const tools = ['五连杯', '瓜盆', '捣棒']
// Taking cups after tearing the strip lets the player count them against
// the tickets. A bare hand can still pull a full stack before printing.
export function stackSize(other) {
  if (other?.tool === '标签' && other.strip.some((l) => l.void)) return 0
  if (
    other?.tool === '标签' &&
    other.count >= 2 &&
    other.count < 5 &&
    other.count === other.strip.length
  )
    return other.count
  return 5
}
export function stackIntent(s, h) {
  const item = s.hands[h]
  return item
    ? item.tool === '五连杯'
      ? -item.count
      : null
    : stackSize(s.hands[1 - h])
}
export function rack(s, id, h) {
  const item = s.hands[h]
  if (item) {
    if (item.tool !== id) return '先腾出这只手'
    if (id === '五连杯') returnStack(s, item)
    if (id === '瓜盆') {
      if (item.catchTray) return '接瓜盒放回砧板右侧'
      if (item.count && !fruitDocked(s)) return '先把余瓜倒回加瓜台'
      s.melon += item.count
      addPortions(s, item.dates)
    }
    s.hands[h] = null
    return '已归位'
  }
  if (
    id !== '五连杯' &&
    toolOut(s, id)
  )
    return '在另一只手里'
  if (id === '瓜盆' && !fruitDocked(s)) {
    s.hands[h] = { tool: id, count: 0, dates: [] }
    return '空盆点接瓜盒换盆，或点加瓜台装瓜'
  }
  if (id === '瓜盆' && fruitExpired(s)) return '空手点加瓜清掉过期瓜'
  if (id === '瓜盆' && !s.melon) return '先切瓜再装盆'
  const count =
    id === '五连杯'
      ? stackSize(s.hands[1 - h])
      : id === '瓜盆'
        ? Math.min(s.melon, 5)
        : 1
  if (id === '五连杯' && !count) return '废签先退回标签机'
  if (id === '五连杯' && shortage(s, count)) return shortage(s, count)
  const stocked = id === '五连杯' && drawCups(s, count)
  if (id === '瓜盆') s.melon -= count
  s.hands[h] = { tool: id, count }
  if (stocked) s.hands[h].stocked = stocked
  if (id === '瓜盆') s.hands[h].dates = withdrawPortions(s, s.fruitDates, 0, count)
  return id === '捣棒'
    ? '中心捣瓜或冰柠檬 · 持棒手 Q 或 E 换落点'
    : '按住扫过杯位 · 剩 ' + count
}
export function fruit(c, until) {
  if (c.lid) return '已封杯'
  if (c.fruit) return '已经有瓜了'
  c.fruit = true
  delete c.topTea
  c.until = Math.min(c.until ?? Infinity, until)
  return '鲜瓜一份'
}
export function crush(s, c, source, at = s.time) {
  delete c.topTea
  if (c.pearls) c.burstPearls = true
  c.hits++
  c.impact = { day: s.day, at, source }
  const key = source === 'press' ? 'machineHits' : 'handHits'
  s.ledger[key] = (s.ledger[key] ?? 0) + 1
}
// The submerged rod displaces up to 50 ml. Only free-flowing tea and
// milk normally escape. A protruding second or third scoop can tumble out.
export function iceAtRim(c, now) {
  return !c?.lid && !c?.blended && (c?.fruit || c?.lemon) &&
    Number(c.ice) >= 2 && volume(c) > 450 + 1e-6 &&
    solidFraction(c, Number(c.ice) - 1, now) >= 0.5
}
export function splashAmount(c) {
  if (!(c?.fruit || c?.lemon) || c.lid) return 0
  const excess = volume(c) - 450
  return excess > 1e-6 ? Math.min(excess, c.tea + (c.milk || 0)) : 0
}
function displace(s, c, spot) {
  const amount = splashAmount(c)
  if (!amount) return 0
  const milk = c.milk
    ? Math.min(
        amount,
        c.milk,
        Math.max(
          amount - c.tea,
          Math.round((amount * c.milk) / (c.tea + c.milk)),
        ),
      )
    : 0
  const tea = amount - milk
  c.tea = Math.max(0, c.tea - tea)
  if (milk) c.milk -= milk
  const ledger = s.ledger
  ledger.spilled += tea
  if (milk) loseMilk(ledger, 'splash', milk)
  ledger.splashed = (ledger.splashed || 0) + amount
  const puddles = (s.clean.splashes ??= {})
  puddles[spot] = {
    ...puddles[spot],
    ml: (puddles[spot]?.ml || 0) + amount,
    at: s.time,
    latest: amount,
  }
  return amount
}
// Only effective lemon strokes contribute to juice and peel extraction.
// The machine and the hand rod keep separate contact and cleaning clocks.
export function crushLemon(s, c, field, source, at = s.time) {
  c[field] = (c[field] || 0) + 1
  crush(s, c, source, at)
  c.impact.citrus = true
  c.impact.edge = field === 'zest'
}
function impactLoss(s, c, pad, citrus) {
  const spot = pad ?? '暴锤'
  if (iceAtRim(c, s.time)) {
    loseTopIce(s, c, spot)
    return '杯口顶飞一份冰！用抹布清台'
  }
  const ml = displace(s, c, spot)
  if (ml) return '溅出 ' + Math.round(ml) + ' ml！' + (citrus ? '' : '下次先捣瓜再加茶')
}
export function gripStrikeBlock(s, h) {
  const c = s.hands[h]
  if (!c || c.tool || s.hands[1 - h]?.tool !== '捣棒') return '一手拿杯，另一手拿棒'
  if (s.clean.cycle) return '捣棒还在清洗'
  if (s.clean.hands.some(Boolean)) return '先洗手'
  if (c.stale || c.tainted || cupExpired(s, c)) return '这杯得回收'
  if (c.lid || warmth(c, s.time)) return '热杯或封杯不能捣'
  if (s.clean.rod && s.time >= s.clean.rodUntil) return '捣棒残留到期，先送洗'
  if (iceAtRim(c, s.time) || splashAmount(c)) return '太满了，放上杯垫再捣'
}

export function pound(s, c, pad, id = '暴锤', source = pad == null ? 'bench' : 'rod') {
  if (!c.lid && citrusStrike(c, id === '捶皮')) {
    if (!c.ice) return '先加一份冰再捶'
    if (s.clean.rod && s.time >= s.clean.rodUntil) return '捣棒残留到期，先送洗'
    const field = id === '捶皮' ? 'zest' : 'juice'
    if (c[field] >= 2) return lemonHint(c) || '已经出香了，别再锤了'
    soilRod(s, c, source !== 'grip')
    crushLemon(s, c, field, source)
    return impactLoss(s, c, pad, true) || lemonHint(c) || '果汁和皮香都出来了'
  }
  if (id === '捶皮') return '杯里还没柠檬片'
  if (c.lid) return '已封杯'
  if (!c.fruit) return '先加瓜'
  if (s.clean.rod && s.time >= s.clean.rodUntil) return '捣棒残留到期，先送洗'
  soilRod(s, c, source !== 'grip')
  crush(s, c, source)
  const loss = impactLoss(s, c, pad, false)
  if (loss) return loss
  if (c.burstPearls) return '珍珠也锤裂了！先捣瓜再加珠'
  return melonHits(c) >= 4 ? '瓜碎了！' : '咚！'.repeat(melonHits(c))
}
export function fruitBlock(s, h, target = s.hands[1 - h], pad = '手中') {
  const item = s.hands[h]
  if (item?.tool !== '瓜盆') return '先拿瓜盆或接瓜盒'
  if (!target || target.tool) return '另一手先拿杯'
  if (s.clean.hands[h] || (pad === '手中' && s.clean.hands[1 - h]))
    return '先洗手'
  if (target.tainted || target.stale || cupExpired(s, target))
    return '这杯得回收'
  if (!item.count && item.catchTray) return '空盒放回砧板右侧'
  if (!item.count) return '空盆点加瓜台装瓜，或点接瓜盒换盆'
  if (warmth(target, s.time)) return '热饮不能加料'
  if (volume(target) + 100 > 500) return '杯子装不下了'
  if (item.dates[0] <= s.time) return '瓜已到期，归盆后清理'
  if (target.fruit || target.lid) return '这杯不用再加瓜'
}
export function tipFruit(s, h, target = s.hands[1 - h], pad = '手中') {
  const block = fruitBlock(s, h, target, pad)
  if (block) return block
  const item = s.hands[h]
  item.count--
  const last = item.tip
  item.tip = { day: s.day, at: s.time, pad }
  target.dropFruit = { ...item.tip, side: h ? 1 : -1 }
  if (
    Number.isInteger(pad) &&
    Number.isInteger(last?.pad) &&
    last.day === s.day &&
    s.time - last.at < 0.36
  ) {
    item.tip.from = last.pad
    item.tip.gap = s.time - last.at
  }
  return fruit(target, takeFruitLot(s,target,item.dates))
}
// A bag on an empty pad releases the last cup, not the priority cup
// selected by Q/E. Show this before a seal is broken.
export function emptyPadHint(s, i) {
  const name = i === 1 ? '阀下空垫' : '空杯垫'
  let actions = ''
  for (let h = 0; h < 2; h++) {
    const item = s.hands[h]
    if (!item) continue
    const key = h ? '右键' : '左键'
    if (!item.tool || item.tool === '五连杯') {
      actions +=
        ' · ' +
        key +
        '放杯' +
        (item.label ? ' #' + item.label.id + '-' + item.label.n : '')
    } else if (item.tool === '打包袋' && item.cups.length) {
      const last = item.cups.at(-1).label
      actions +=
        ' · ' +
        key +
        (item.sealed ? '撕签' : '') +
        '取末杯 #' +
        last.id +
        '-' +
        last.n
    }
  }
  const loose = s.clean.splashes?.[i]?.ice
  if (loose?.length) {
    const frozen = loose.some(p => iceFraction(p, s.time) > 0)
    return name + (frozen ? ' · 散冰' : ' · 融水') + ' · 拿抹布清理' + actions
  }
  return name + actions
}

export function onPad(s, i, h) {
  if (!Number.isInteger(i) || !pads[i] || !padOpen(s, i)) return '超出台面'
  const item = s.hands[h],
    target = s.slots[i]
  if (item?.tool && (target?.tainted || cupExpired(s, target)))
    return '这杯得回收'
  if (target?.stale && item?.tool) return '隔夜饮品，先回收'
  if (item?.tool === '五连杯') {
    if (target) return '这儿有杯子了'
    s.slots[i] = cup()
    if (item.stocked) item.stocked--
    if (!--item.count) s.hands[h] = null
    advanceLoose(s, 0)
    return item.count ? '还剩 ' + item.count + ' 杯' : '排好了'
  }
  if (item?.tool) {
    if (!target) return '先摆杯'
    if (item.tool === '捣棒') {
      if (s.clean.hands[h]) return '先洗手'
      const before = target.hits
      const result = pound(s, target, i, item.edge ? '捶皮' : '暴锤')
      if (target.hits > before)
        item.stroke = {
          id: i,
          time: s.time,
          day: s.day,
          ...(item.edge ? { offset: target.zest === 1 ? -0.033 : 0.033 } : {}),
        }
      return result
    }
    return tipFruit(s, h, target, i)
  }
  if (item && target) return '这儿有杯子了'
  if (target?.meterDose) delete target.meterDose
  if (item?.paste) delete item.paste
  s.hands[h] = target
  s.slots[i] = item
  return item ? '放稳了' : ''
}

// Shift sweep always starts from an empty pad. Stale network input must
// never put melon in a drink another person just set down.
export function refillPad(id) {
  return typeof id === 'string' && /^(?:补位|排签|签瓜)([3-9]|1[0-2])$/.test(id)
    ? Number(id.slice(2))
    : null
}
export function stackHand(s) {
  const h = s.hands.findIndex((c) => c?.tool === '五连杯' && c.count > 0)
  const mate = s.hands[1 - h]
  return h >= 0 && ['瓜盆', '标签'].includes(mate?.tool) && mate.count > 0
    ? h
    : -1
}
export function basinStripHand(s) {
  return s.hands.findIndex((c,h) =>
    c?.tool === '瓜盆' && s.hands[1-h]?.tool === '标签' && s.hands[1-h].count > 0)
}
// A fast sweep can send all five pads before the next snapshot. The
// strip's tail stays stable as the head peels away, even on skipped pads.
export function stripIntent(s, h) {
  const item = s.hands[1 - h]
  if (item?.tool !== '标签' || !['五连杯','瓜盆'].includes(s.hands[h]?.tool)) return
  const l = item.strip.at(-1)
  if (l) return [s.day, l.id, l.n, l.at, !!l.remake].join('/')
}

export function refillPadAction(s, i) {
  const h = stackHand(s)
  if (h < 0 || s.hands[1 - h].tool !== '瓜盆') return '双手分拿五连杯和瓜盆'
  if (s.clean.hands.some(Boolean)) return '先洗净双手'
  if (s.slots[i]) return '等这一格腾空'
  if (s.hands[1 - h].dates[0] <= s.time) return '瓜已到期，归盆后清理'
  onPad(s, i, h)
  return onPad(s, i, 1 - h)
}
