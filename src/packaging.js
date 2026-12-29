import { carriedPackaging } from './hands.js'
import {lot} from './stock-value.js'
// Unused cups remain stock even after withdrawal. Loose bags and lids
// remain expensed as charged. A sealed case belongs to stock from payment.
import { caseCost, caseSize, packCost, packSize, unusedCup, unitCost } from './cup-stock.js'
import { caseCost as bagsCost, caseSize as bagsPerCase } from './bag-stock.js'
import { freeFilm, rollPrice, rollSize } from './film.js'
import { money } from './cash.js'

function inventory(s) {
  const held = carriedPackaging(s)
  const count = {
    cups: (s.cupStock || 0) + (s.cupDock?.packs || 0) * packSize,
    bags: (s.bagDock?.left || 0) + (s.opener?.paid || 0),
    film: freeFilm(s, held.film),
  }
  for (const i of [11, 12]) {
    // The clamp reserves one seal before the film counter records its use.
    if (s.shaker?.jobs[i]?.film) count.film++
  }
  count.cups += held.cups + held.opened
  count.bags += held.bags
  // A sticker can be peeled. The cup only leaves stock on first use or loss.
  const spare = c => {
    if (!c?.label) return unusedCup(c)
    const { label, ...rest } = c
    return unusedCup(rest)
  }
  count.refundable = 0
  for (const pair of new Set([s.hands, s.partner?.hands, s.staff?.hands, s.prepper?.hands])) {
    for (const c of pair ?? []) {
      if (c?.tool === '五连杯') count.refundable += c.count - (c.stocked || 0)
      else if (spare(c)) count.cups++
    }
  }
  count.cups += (s.slots ?? []).filter(spare).length
  if (spare(s.blender?.cup)) count.cups++
  return count
}

export function openPackaging(s) {
  const n = inventory(s)
  const last = s.history?.[0]
  const carried = last?.day === s.day - 1 && last.packaging?.cups
  return {
    ...n,
    cents: !n.cups ? 0 : carried?.left === n.cups ? carried.value : null,
  }
}

export function packaging(s) {
  const {
    openingPack: a,
    cupSupply: c,
    bagSupply: b,
    filmRolls = 0,
    filmCups = 0,
    legacy,
  } = s.ledger
  if (!a || !c || !b || legacy) return
  const n = inventory(s)
  // Returnable singles must be handed back before closing. Keep their exact
  // refund outside the weighted pool until released from the stack.
  const pending = n.refundable
  const loose = c.loose - pending
  const cups = lot(
    a.cups,
    a.cents,
    (c.cases * caseSize + c.packs) * packSize + loose,
    c.cases * caseCost + c.packs * packCost + loose * unitCost,
    n.cups,
  )
  if (cups && pending) {
    cups.bought += pending
    cups.left += pending
    cups.value += pending * unitCost
    cups.paid += pending * unitCost
    cups.refundable = pending
  }
  const bags = lot(
    a.bags,
    (a.bags * bagsCost) / bagsPerCase,
    b.bought,
    (b.bought * bagsCost) / bagsPerCase,
    n.bags,
    b.paidUsed,
  )
  const film = lot(
    a.film,
    (a.film * rollPrice * 100) / rollSize,
    filmRolls * rollSize,
    filmRolls * rollPrice * 100,
    n.film,
    filmCups,
  )
  const rows = { cups, bags, film }
  if (!cups || !bags || !film) return { ...rows, partial: true }
  const paid = cups.paid + bags.paid + film.paid
  const expense = cups.expense + bags.expense + film.expense
  return { ...rows, paid, expense, change: paid - expense }
}

export function showPackaging(days, net, add, line) {
  const entries = days.map((d) => d.packaging)
  if (
    entries.some(
      (p, i) => !p || days[i].legacy || (i && days[i].day !== days[0].day - i),
    )
  )
    return
  if (entries.some((p) => p.partial)) {
    add('small', '包装期初成本或数量不全，暂不折算。')
    return
  }
  const sum = (key, kind) =>
    entries.reduce((n, p) => n + (kind ? p[kind][key] : p[key]), 0)
  if (
    !sum('paid') &&
    !sum('expense') &&
    !['cups', 'bags', 'film'].some((k) => entries[0][k].left)
  )
    return
  line('包装 · 已付款', money(sum('paid')), 'dash')
  for (const [k, name] of [
    ['cups', '杯'],
    ['bags', '袋'],
    ['film', '膜'],
  ]) {
    const used = sum('used', k),
      left = entries[0][k].left
    if (used || left)
      line(name + ' · 用 ' + used + ' 余 ' + left, money(sum('expense', k)))
  }
  const pending = entries[0].cups.refundable
  if (pending) line('余杯中可退 ' + pending + ' 只', money(pending * unitCost))
  line('耗用合计', money(sum('expense')))
  line(
    '期末余货',
    money(
      entries[0].cups.value + entries[0].bags.value + entries[0].film.value,
    ),
  )
  line('按耗用计 · 包装调整后', money(net + sum('change')))
  add(
    'small',
    '余量含在途和未用空杯。杯按当班加权均价，可退散杯留原价，预付袋和卷膜按整批单价。仅调整这三项，非利润，不改赌约。',
  )
}
