// Inclusive deadline in game days. One shipment at a time, two individual
// positions per shelf. A consigned melon becomes paid only on first use.
export const throughDay = (s) => s.day + 3
export function dateStock(s) {
  const b = s.supply
  for (const key of ['stock', 'spare']) {
    const field = key + 'Lots'
    const count = b[key] ?? 0
    if (b[field]?.length === count) continue
    b[field] = Array.from({ length: count }, (_, i) => ({
      through: throughDay(s),
      ...(key === 'stock' && i >= count - b.consigned ? { due: true } : {}),
    }))
  }
  if (b.eta === 0) b.dockThrough ??= throughDay(s)
}
export function putWhole(s, key, item) {
  dateStock(s)
  const b = s.supply
  const lots = b[key + 'Lots']
  lots.push({ ...sizeOf(item), through: item.through ?? throughDay(s) })
  lots.sort(
    (a, b) => a.through - b.through || Number(!!a.due) - Number(!!b.due),
  )
  b[key] = lots.length
}
export function takeWhole(s, key, h) {
  dateStock(s)
  const b = s.supply
  const lot = b[key + 'Lots'].shift()
  b[key]--
  s.hands[h] = {
    tool: '整瓜',
    ...sizeOf(lot),
    washed: false,
    through: lot.through,
  }
  if (lot.due) b.consigned--
  return lot
}
export function oldest(s, key) {
  const b = s.supply
  return b[key] ? (b[key + 'Lots']?.[0]?.through ?? throughDay(s)) : Infinity
}
export function shortForConsignment(s) {
  const b = s.supply
  return (
    s.money < 5 &&
    (b.stockLots?.length === b.stock
      ? !!b.stockLots[0]?.due
      : b.stock > 0 && b.consigned >= b.stock)
  )
}
export function nextShelf(s, usableOnly = false) {
  let a = oldest(s, 'stock'),
    b = oldest(s, 'spare')
  if (usableOnly) {
    if (a < s.day) a = Infinity
    if (b < s.day) b = Infinity
    if (b !== Infinity && shortForConsignment(s)) return '存瓜'
  }
  if (a === Infinity && b === Infinity) return null
  return b < a ? '存瓜' : '取瓜'
}
export function melonDate(day, through) {
  return through < day
    ? '过期 · 送后场厨余桶'
    : through === day
      ? '今天到期'
      : '用至第' + through + '天'
}

export const yieldOf = (item) => (item?.mini ? 2 : 5)
export const boardLeft = (board) =>
  board ? yieldOf(board) - Math.max(0, board.cuts - 2) : 0
export const sizeOf = (item) => (item?.mini ? { mini: true } : {})
export const miniPrice = 250
export const miniLead = 12
export function miniHint(s) {
  const lot = s.supply.mini
  if (!lot) {
    const warning = melonAlert(s)
    return (
      (warning ? warning.text + ' · ' : '') +
      '小瓜一颗出两份 · ¥2.50 · 12 秒到后门'
    )
  }
  if (lot.eta > 0) return '小瓜还有 ' + Math.ceil(lot.eta) + ' 秒到后门'
  return '后门黄篮取小瓜 · 两份 · ' + melonDate(s.day, lot.through)
}

// Only the front item of each sorted shelf can be picked. The yellow
// basket is separate and can still be on its way.
export function preferBasket(s, shelf, need) {
  const mini = s.supply.mini
  if (!mini || mini.through < s.day) return false
  if (!shelf || (shelf === '取瓜' && shortForConsignment(s))) return true
  const date = oldest(s, shelf === '取瓜' ? 'stock' : 'spare')
  if (date === s.day && mini.through !== s.day) return false
  if (mini.through === s.day && date > s.day) return true
  return need <= 2
}

export function melonAlert(s) {
  if (!s.rack) return
  const b = s.supply
  const front = oldest(s, 'stock')
  const back = oldest(s, 'spare')
  const dock = b.eta === 0 ? b.dockThrough : Infinity
  const first = Math.min(front, back, dock ?? Infinity)
  if (first > s.day + 1) return
  const location =
    first === front ? '前筐' : first === back ? '后架' : '后门瓜箱'
  const lot =
    first === front ? b.stockLots[0] : first === back ? b.spareLots[0] : null
  const what = lot ? (lot.mini ? '小瓜' : lot.due ? '寄售瓜' : '大瓜') : ''
  const when = first < s.day ? '已过期' : first === s.day ? '今到期' : '明到期'
  return { text: location + what + when, through: first }
}
