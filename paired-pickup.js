import { schoolParty } from './school-party.js'
import { blank } from './stage-guide.js'
import { locked } from './press.js'
import { bagTarget, checkSeconds, checkAt } from './pickup.js'
import { flagged } from './freshness.js'
import {
  recipe,
  itemFor,
  ingredientError,
  errorFor,
  pearlDeadline,
} from './drinks.js'
import { syrupExpired } from './syrup.js'
import { tipMissing } from './sugar-tip.js'

// Plan from physical cups, not a separate pair reservation. Reserve time for
// the remaining work and the other cups in a four-cup bag.
export function pairedPickup(s, o, bay, stage) {
  if (
    !stage ||
    !bay ||
    !schoolParty(o) ||
    s.partner ||
    s.staff?.bagging ||
    s.open ||
    s.clean.hands.some(Boolean)
  )
    return
  const [a, b] = s.hands,
    mid = s.slots[1],
    bag = s.bays[bay]
  if (
    !a?.label ||
    a.label.id !== o.id ||
    a.label.void ||
    flagged(s, a) ||
    (!bag && !s.opener?.left)
  )
    return
  const line = itemFor(o, a.label.n)
  if (!line || line.done || !['jasmine', 'latte', 'boba'].includes(line.drink))
    return
  const r = recipe(line)
  const full = (c) => Math.abs(c.tea - r.tea) <= r.tolerance + 1e-6
  const valid = (c) => {
    if (!c?.label || c.label.void || c.label.id !== o.id || flagged(s, c))
      return false
    const other = itemFor(o, c.label.n)
    return (
      other &&
      !other.done &&
      other.drink === line.drink &&
      other.ice === line.ice &&
      other.sugar === line.sugar &&
      !!other.extraPearls === !!line.extraPearls
    )
  }
  const ready = (c) => valid(c) && c.lid && !errorFor(c, line, s.time)

  const room = bagTarget(o) - (bag?.cups.length ?? 0)
  if (ready(a) && ready(b) && a.label.n !== b.label.n)
    return [
      bay,
      room < 2
        ? '左键填满最后一格，另一杯换袋'
        : '左键装第一杯，右手端稳第二杯',
    ]
  if (
    room < 2 ||
    !full(a) ||
    !s.auto ||
    s.clean.sensorSmear ||
    locked(s, 1) ||
    s.shaker?.jobs[1]
  )
    return
  const next = stage === 'left' ? 3 : 8
  const pad = s.slots.findIndex(
    (c, i) =>
      i >= next &&
      i < next + 5 &&
      blank(c) &&
      valid(c) &&
      !locked(s, i) &&
      !s.shaker?.jobs[i],
  )
  const second = b ?? mid ?? s.slots[pad]
  if (!valid(second) || second.label.n === a.label.n || (b && mid)) return
  const cups = [a, second]
  const milk = r.milk || 0,
    sugar = line.sugar || 0,
    pearls = r.pearls || 0
  const missing = (key, n) =>
    cups.reduce((v, c) => v + n - (Number(c[key]) || 0), 0)
  const deadline = Math.max(
    checkAt(s, o),
    s.time + 16 + (room - 2) * 20 + checkSeconds,
  )
  if (
    deadline >= o.due ||
    [...cups, ...(bag?.cups ?? [])].some((c) => c.until <= deadline)
  )
    return
  const pot = s.kitchen.pot
  if (
    missing('milk', milk) > 0 &&
    (s.kitchen.milk < missing('milk', milk) || s.kitchen.milkUntil <= deadline)
  )
    return
  if (
    missing('sugar', sugar) > 0 &&
    (tipMissing(s) || syrupExpired(s) || s.syrup.left < missing('sugar', sugar))
  )
    return
  if (
    missing('pearls', pearls) > 0 &&
    (pot.stage !== 'ready' ||
      pot.left < missing('pearls', pearls) ||
      pearlDeadline(pot) <= deadline)
  )
    return
  if (missing('ice', Number(line.ice)) > s.ice.bin) return
  if (!full(second)) {
    if (
      !blank(second) ||
      s.tea < r.tea ||
      s.teaDate <= deadline ||
      a.lid ||
      a.milk ||
      a.sugar ||
      a.ice ||
      a.pearls
    )
      return
    if (mid) return ['茶阀', '点红阀定量接第二杯，左手端稳']
    if (b) return [1, '右键把第二杯放到阀下']
    return [pad, '右键取同款 ' + second.label.n + ' 号，两杯一起走']
  }
  if (mid) return [1, '右键取回第二杯，两杯一起走']
  if (!b) return
  for (const c of cups) {
    if (c.lid && ingredientError(c, line)) return
    if (
      ingredientError(
        {
          ...c,
          milk: c.milk || milk,
          sugar: Math.max(c.sugar || 0, sugar),
          pearls: Math.max(c.pearls || 0, pearls),
          ice: c.ice || line.ice,
        },
        line,
      )
    )
      return
  }
  for (const [field, n, id, hint] of [
    ['milk', milk, '鲜奶', '加 130 ml 鲜奶'],
    ['sugar', sugar, '糖泵', '压糖泵'],
    ['pearls', pearls, '珍珠锅', '舀珍珠'],
    ['ice', Number(line.ice), '加冰', '加冰'],
    ['lid', 1, '封杯', '压紧杯盖'],
  ]) {
    const h = cups.findIndex((c) => Number(c[field] || 0) < n)
    if (h >= 0)
      return [
        id,
        (h ? '右键' : '左键') + hint + ' · ' + cups[h].label.n + ' 号',
      ]
  }
  if (milk) return [null, '按住 Q 和 E，两杯一起摇匀']
}
