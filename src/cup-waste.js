import { scrapPair } from './scrap-run.js'
import { losePearls } from './pearl-loss.js'
import { rememberLatePour } from './tap-coach.js'
import { loseFruit } from './fruit-loss.js'
import { loseTea } from './tea-loss.js'
import { loseMilk } from './milk-loss.js'
import { volume } from './drinks.js'
import { cupExpired, flagged } from './freshness.js'
import { returnCupLabel } from './labels.js'

// Count only what crosses the disposal opening. A cup may have been
// decanted, overfilled, relabelled or rejected with ingredients missing.
const materials = [
  ['tea', '茶', 'ml', 'wasteTea'],
  ['milk', '奶', 'ml', 'wasteMilk'],
  ['lemon', '柠檬', '份', 'wasteLemon'],
  ['fruit', '瓜', '份', 'wasteFruit'],
  ['ice', '冰', '份', 'wasteIce'],
  ['pearls', '珍珠', '勺', 'wastePearls'],
  ['sugar', '糖', '泵', 'wasteSugar'],
]
export function contents(c) {
  return materials
    .flatMap(([field, name, unit]) => {
      const n = Number(c[field] || 0)
      return n > 0 ? [name + (n < 0.5 ? '不足1' : Math.round(n)) + unit] : []
    })
    .join('、')
}
// A cancelled label alone does not mean the drink itself has spoiled.
export function ruinedBag(s, bag) {
  return (
    bag?.tool === '打包袋' &&
    bag.used &&
    bag.cups.length > 0 &&
    bag.cups.every((c) => c.tainted || c.stale || cupExpired(s, c))
  )
}
export function emptyingGuide(s) {
  if (scrapPair(s)) return ['倒掉', '空格一起回收两杯，再去洗手']
  const held = s.hands.findIndex((b) => ruinedBag(s, b))
  const free = s.hands.findIndex((c, h) => !c && !s.clean.hands[h])
  if (held >= 0) {
    if (free >= 0 && !s.clean.hands[held]) {
      const other = Object.keys(s.bays).find((k) => ruinedBag(s, s.bays[k]))
      if (other)
        return [other, (free ? '右键' : '左键') + '再提一袋，整袋都得回收']
    }
    const both = s.hands.every((b) => ruinedBag(s, b))
    return [
      '倒掉',
      (both ? '按住左右键' : held ? '按住右键' : '按住左键') +
        '逐杯倒完，再收空袋',
    ]
  }
  const empty = s.hands.findIndex(
    (b, h) =>
      b?.tool === '打包袋' && b.used && !b.cups.length && s.clean.hands[h],
  )
  if (empty >= 0)
    return ['倒掉', (empty ? '右键' : '左键') + '回收旧袋，再去洗手']
  if (s.hands.every((c) => !c) && !s.clean.hands.some(Boolean)) {
    const keys = Object.keys(s.bays).filter((k) => ruinedBag(s, s.bays[k]))
    if (keys.length > 1) return [keys[0], '两袋全坏了，左键先提一袋']
  }
}
function stateAtDisposal(s, c) {
  if (c.tainted === '退杯') return '客退'
  if (c.tainted) return '污染'
  if (c.stale) return '隔夜'
  if (cupExpired(s, c)) return '到期'
  if (c.label?.void) return '废签'
  return '自行倒掉'
}
export function discardCup(s, c) {
  if (!c) return '手里没杯子'
  rememberLatePour(s, c)
  returnCupLabel(s, c)
  const ledger = s.ledger
  const waste = (ledger.cupWaste ??= { empty: 0, filled: 0, groups: {} })
  const detail = contents(c)
  if (!detail) {
    waste.empty++
    return '已回收空杯'
  }
  const cancelled = ledger.cancelledGroup
  if (cancelled && c.label?.void && c.label.id === cancelled.id)
    cancelled.discarded++
  const state = stateAtDisposal(s, c)
  const group = (waste.groups[state] ??= { count: 0 })
  waste.filled++
  group.count++
  recordWaste(ledger, c, group)
  return '已回收 · ' + state + ' · ' + detail
}

export function recordWaste(ledger, c, group) {
  for (const [field, , , total] of materials) {
    const amount = Number(c[field] || 0)
    if (amount) {
      if (group) group[field] = (group[field] || 0) + amount
      if (field === 'fruit') loseFruit(ledger, group ? 'cup' : 'blender', amount)
      else if (field === 'pearls') losePearls(ledger, group ? 'cup' : 'blender', amount)
      else if (field === 'milk') loseMilk(ledger, group ? 'cup' : 'blender', amount)
      else if (field === 'tea')
        loseTea(ledger, group ? 'cup' : 'blender', amount)
      else ledger[total] = (ledger[total] || 0) + amount
    }
  }
}

// Show the physical last cup before a click. Q/E instead extracts the
// first visibly bad cup into the other hand if that hand is free.
export function disposalHint(s) {
  const ruined = s.hands.filter((b) => ruinedBag(s, b))
  if (
    ruined.length &&
    s.hands.every(
      (c) =>
        !c ||
        ruinedBag(s, c) ||
        (c.tool === '打包袋' && c.used && !c.cups.length),
    )
  ) {
    return (
      s.hands
        .map((b, h) => {
          if (!b) return ''
          const l = b.cups.at(-1)?.label
          return (
            (h ? '右键' : '左键') +
            (l
              ? '余 ' + b.cups.length + ' 杯 · 末杯 #' + l.id + '-' + l.n
              : '收空袋')
          )
        })
        .filter(Boolean)
        .join('　') + '\n全袋报废 · 按住逐杯倒，松开即停'
    )
  }
  const lines = []
  for (const [h, item] of s.hands.entries()) {
    const bag = item?.tool === '打包袋'
    const c = bag ? item.cups.at(-1) : item
    if (!c || c.tool) continue
    const tag = c.label ? '#' + c.label.id + '-' + c.label.n : '无签杯'
    const key = h ? 'E' : 'Q'
    const state = stateAtDisposal(s, c)
    let hint = (h ? '右键' : '左键') + '倒掉' + (bag ? '末杯 ' : ' ') + tag
    if (state !== '自行倒掉') hint += ' · ' + state
    if (bag) {
      const red = item.cups.find((x) => flagged(s, x))
      if (ruinedBag(s, item)) hint += ' · 全袋报废，按住逐杯倒完并收袋'
      else if (red && red !== c && s.clean.hands.some(Boolean))
        hint += ' · 双手洗净才可挑杯'
      else if (red && red !== c)
        hint +=
          ' · ' +
          (s.hands[1 - h] ? '腾出另一手，' : '') +
          key +
          ' 先取红盖 #' +
          red.label.id +
          '-' +
          red.label.n
    } else if (
      !c.lid &&
      !c.tainted &&
      !s.clean.hands[h] &&
      !c.stale &&
      !cupExpired(s, c) &&
      c.tea &&
      volume(c) === c.tea
    ) {
      hint += ' · 纯茶可对准台面空杯按 ' + key + ' 分茶'
    }
    lines.push(hint)
  }
  if (scrapPair(s)) lines.push('空格一起回收两杯 · 两手都要洗')
  return lines.join('\n')
}
