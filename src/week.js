import { items } from './ingredient-value.js'
import { stockChange } from './stock-value.js'
import { fruitBreakdown } from './fruit-loss.js'
import { teaBreakdown } from './tea-loss.js'
import { milkBreakdown } from './milk-loss.js'
// Receipts are newest first. Never infer a missing day's sales or waste.
const quantities = [
  'cups',
  'net',
  'errors',
  'missed',
  'wasteTea',
  'spilled',
  'closingTea',
  'wasteMilk',
  'halfLeft',
  'wasteFruit',
  'wasteIce',
  'returnWaste',
  'bankIce',
  'wastePearls',
  'wasteSugar',
]
function period(history, index) {
  const days = history.slice(index, index + 7)
  if (!days.length) return
  const result = { days, flows: {}, complete: days.length === 7 }
  for (const key of quantities) result[key] = 0
  for (const [i, d] of days.entries()) {
    if (d.legacy || d.day !== days[0].day - i) result.complete = false
    for (const key of quantities) result[key] += d[key] ?? 0
    if (d.wasteTea) {
      result.teaLoss ??= {}
      for (const [key, ml] of Object.entries(teaBreakdown(d)))
        result.teaLoss[key] = (result.teaLoss[key] || 0) + ml
    }
    if (d.wasteFruit) {
      result.fruitLoss ??= {}
      for (const [key, n] of Object.entries(fruitBreakdown(d)))
        result.fruitLoss[key] = (result.fruitLoss[key] || 0) + n
    }
    if (d.wasteMilk) {
      result.milkLoss ??= {}
      for (const [key, ml] of Object.entries(milkBreakdown(d)))
        result.milkLoss[key] = (result.milkLoss[key] || 0) + ml
    }
    for (const [key, value] of Object.entries(d.flows))
      result.flows[key] = (result.flows[key] ?? 0) + value
  }
  if (days.every((d) => !d.legacy && d.milkLots && !d.milkLots.partial)) {
    result.milkLots = {}
    for (const d of days)
      for (const [key, n] of Object.entries(d.milkLots))
        result.milkLots[key] = (result.milkLots[key] ?? 0) + n
  }
  return result
}
export function week(history, index = 0) {
  const current = period(history, index)
  if (!current) return
  const previous = period(history, index + 7)
  const changes = []
  if (
    current.complete &&
    previous?.complete &&
    current.days[6].day === previous.days[0].day + 1
  ) {
    for (const name of new Set([
      ...Object.keys(current.flows),
      ...Object.keys(previous.flows),
    ])) {
      if (name === '设备' || name === '赌约奖金') continue
      const delta = (current.flows[name] ?? 0) - (previous.flows[name] ?? 0)
      if (delta) changes.push({ name, delta })
    }
    changes.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    return { current, previous, changes }
  }
  return { current, changes }
}

// Compare like periods. A delivery increases cash spent today, but the
// unconsumed portion still belongs to the shop. Don't charge it twice.
export function stockComparison(current, previous) {
  if (!current?.complete || !previous?.complete) return
  const days = [...current.days, ...previous.days]
  if (stockChange(days) == null) return
  const delta = current.net - previous.net
  const effects = []
  for (const [key, name] of Object.entries({
    ...items,
    cups: '空杯',
    bags: '包装袋',
    film: '封膜',
  })) {
    let cents = 0,
      last
    for (const d of days) {
      const r = Object.hasOwn(items, key)
        ? d.ingredients.rows?.[key]
        : d.packaging[key]
      if (
        !r ||
        ![r.start, r.left, r.paid, r.expense, r.value].every(
          Number.isSafeInteger,
        )
      )
        return
      if (
        last &&
        (last.start !== r.left ||
          last.value - last.paid + last.expense !== r.value)
      )
        return
      last = r
      cents +=
        (d.day >= current.days.at(-1).day ? 1 : -1) * (r.paid - r.expense)
    }
    if (cents) effects.push({ name, cents })
  }
  const change = stockChange(current.days) - stockChange(previous.days)
  if (effects.reduce((n, item) => n + item.cents, 0) !== change) return
  effects.sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))
  return { delta, change, adjusted: delta + change, effects }
}
