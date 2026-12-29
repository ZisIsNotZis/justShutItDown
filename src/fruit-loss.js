import { miniLead } from './melon-lots.js'
// Portions, not yuan. A paid large melon, a mini and consigned fruit
// do not have the same cost. Only record material actually discarded.
const names = {
  dock: '后门整箱过期',
  expired: '整瓜过期',
  full: '筐满弃整瓜',
  board: '弃板瓜',
  catch: '接瓜盒到期',
  counter: '加瓜台到期',
  early: '提前撤瓜',
  cup: '杯中倒掉',
  blender: '清缸弃瓜',
  boardLeft: '收班砧板余瓜',
  catchLeft: '收班接瓜盒余瓜',
  counterLeft: '收班加瓜台余瓜',
  closing: '收班余瓜（旧账）',
}
export function loseFruit(ledger, reason, count) {
  if (!count) return
  ledger.wasteFruit = (ledger.wasteFruit || 0) + count
  const loss = (ledger.fruitLoss ??= {})
  loss[reason] = (loss[reason] || 0) + count
}
export function fruitBreakdown(d) {
  const items = { ...d.fruitLoss }
  // Pre-existing totals can overlap the new detail, including on a shift
  // loaded halfway through. Only carry over the unexplained remainder.
  const closing =
    (d.closingFruit || 0) -
    (items.boardLeft || 0) -
    (items.catchLeft || 0) -
    (items.counterLeft || 0)
  if (closing > 0) items.closing = closing
  if (d.earlyFruitWaste) items.early = d.earlyFruitWaste
  return items
}
export function showFruitLoss(d, add, line) {
  if (!d.wasteFruit) return
  const items = fruitBreakdown(d)
  let rest = d.wasteFruit
  for (const [key, label] of Object.entries(names)) {
    if (!items[key]) continue
    line(label, items[key] + ' 份')
    rest -= items[key]
  }
  if (rest > 0) line('未分项弃瓜', rest + ' 份')
  const large = (d.days ?? [d]).filter((day) => day.closingFruit >= 3)
  if (large.length) {
    const when = d.days ? large.length + ' 天收班剩了至少三份瓜。' : ''
    add(
      'small',
      when +
        '大瓜一颗出五份。没存瓜、尾单只差一两份时，可订黄篮小瓜，等货要 ' +
        miniLead +
        ' 秒。',
    )
  } else if (items.catch)
    add('small', '接瓜盒里也会过期。切配机停刀后，先把早切的那批送到加瓜台。')
}
