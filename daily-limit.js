import { menu, doublePages, recipe } from './drinks.js'

// Every milk recipe uses one measured 130 ml serving. This is the
// operator's allowance for new orders, never a reading of the fridge.
export function remainingFor(book, key, extraPearls = false) {
  const single = book.remaining?.[key]
  const r = extraPearls ? recipe({ drink: key, extraPearls }) : menu[key]
  let available = single ?? Infinity
  if (r?.milk && book.milkLimit != null)
    available = Math.min(available, book.milkLimit)
  if (r?.pearls && book.pearlLimit != null)
    available = Math.min(available, Math.floor(book.pearlLimit / r.pearls))
  return available === Infinity ? undefined : available
}

export function cyclePearls(s, key, h) {
  if (s.hands[h]) return '空手操作菜单'
  if (s.phase !== 'service') return '开门接完预订后再限售'
  if (
    !menu[key]?.pearls ||
    s.book.off?.[key] ||
    (menu[key].blended && !s.blender)
  )
    return '请选在售珍珠款'
  const n = (s.book.pearlLimit ?? 0) + 1
  if (n > 6) {
    delete s.book.pearlLimit
    return '取消珍珠共限 · 其他限额保留'
  }
  s.book.pearlLimit = n
  return '所有珍珠款共用 ' + n + ' 勺 · 双份扣两勺'
}
export function pearlLimitHint(book) {
  const n = book.pearlLimit
  return (
    (n == null ? '' : '珠余 ' + n + ' 勺 · ') +
    (n === 6 ? '右键取消珍珠共限' : '右键珍珠共限 ' + ((n ?? 0) + 1) + ' 勺')
  )
}
export function milkLimitHint(book) {
  const n = book.milkLimit
  return (
    (n == null ? '' : '共余 ' + n + ' 杯 · ') +
    'Shift 右键' +
    (n === 6 ? '取消鲜奶共限' : '鲜奶款共接 ' + ((n ?? 0) + 1) + ' 杯')
  )
}
export function cycleMilk(s, key, h) {
  if (s.hands[h]) return '空手操作菜单'
  if (s.phase !== 'service') return '开门接完预订后再限售'
  if (
    !menu[key]?.milk ||
    s.book.off?.[key] ||
    (menu[key].blended && !s.blender)
  )
    return '请选在售鲜奶款'
  const next = (s.book.milkLimit ?? 0) + 1
  if (next > 6) {
    delete s.book.milkLimit
    return '取消鲜奶共限 · 单款限售保留'
  }
  s.book.milkLimit = next
  return '所有鲜奶款合计再接 ' + next + ' 杯 · 单款限售仍有效'
}
function needed(order, field) {
  function units(line) {
    const r = recipe(line)
    return field === 'milk' ? Number(!!r?.milk) : (r?.pearls ?? 0)
  }
  return order.items
    ? order.items.reduce((n, line) => n + units(line), 0)
    : units(order) * order.qty
}

// Set against future tickets only. A cancellation doesn't prove that any
// ingredients are recoverable, so only the operator can add capacity back.
export function cycleDaily(s, key, h) {
  if (s.hands[h]) return '空手操作菜单'
  if (s.phase !== 'service') return '开门接完预订后再限售'
  if (
    !Object.hasOwn(menu, key) ||
    s.book.off?.[key] ||
    (menu[key].blended && !s.blender)
  )
    return '请选在售饮品'
  for (const o of s.book.queue) if (o.drink === key) delete o.heldTeaLimit
  const stock = (s.book.remaining ??= {})
  const next = (stock[key] ?? 0) + 1
  if (next > 4) delete stock[key]
  else stock[key] = next
  return (
    menu[key].name +
    (next > 4 ? ' · 取消限售' : ' · 今日再接 ' + next + ' 杯') +
    (Object.hasOwn(doublePages, key) ? ' · 双份珍珠仍算一杯' : ' · 已接单照做')
  )
}
export function dailyStatus(book) {
  const lines = Object.entries(book.remaining ?? {}).map(
    ([key, n]) =>
      menu[key].name +
      (n
        ? ((book.milkLimit != null && menu[key].milk) ||
          (book.pearlLimit != null && menu[key].pearls)
            ? ' 单款上限 '
            : ' ') +
          n +
          ' 杯'
        : ' 售罄'),
  )
  if (book.milkLimit != null)
    lines.unshift(
      book.milkLimit ? '鲜奶款合计 ' + book.milkLimit + ' 杯' : '鲜奶款售罄',
    )
  if (book.pearlLimit != null)
    lines.unshift(
      book.pearlLimit ? '珍珠合计 ' + book.pearlLimit + ' 勺' : '珍珠售罄',
    )
  return lines.length ? '今日还接 · ' + lines.join('、') : ''
}
function counts(order) {
  if (!order.items) return { [order.drink]: order.qty }
  const result = {}
  for (const { drink } of order.items) result[drink] = (result[drink] ?? 0) + 1
  return result
}
export function overDaily(s, order) {
  const remaining = s.book.remaining
  if (s.book.milkLimit != null && needed(order, 'milk') > s.book.milkLimit) {
    s.ledger.milkLimited = (s.ledger.milkLimited || 0) + order.qty
    return true
  }
  if (
    s.book.pearlLimit != null &&
    needed(order, 'pearls') > s.book.pearlLimit
  ) {
    s.ledger.pearlLimited = (s.ledger.pearlLimited || 0) + order.qty
    return true
  }
  if (!remaining) return false
  for (const [key, n] of Object.entries(counts(order))) {
    if (remaining[key] == null || remaining[key] >= n) continue
    const loss = (s.ledger.limited ??= {})
    loss[key] = (loss[key] ?? 0) + order.qty
    return true
  }
  return false
}
export function reserveDaily(book, o) {
  if (book.milkLimit != null)
    book.milkLimit = Math.max(0, book.milkLimit - needed(o, 'milk'))
  if (book.pearlLimit != null)
    book.pearlLimit = Math.max(0, book.pearlLimit - needed(o, 'pearls'))
  if (!book.remaining) return
  for (const [key, n] of Object.entries(counts(o)))
    if (book.remaining[key] != null) book.remaining[key] -= n
}

// Only diagnose a completely blocked menu. One sellable drink still
// doesn't guarantee a particular guest or a mixed order will fit.
export function menuBlock(s) {
  let sold
  for (const key in menu) {
    if (s.book.off?.[key] || (menu[key].blended && !s.blender)) continue
    if (remainingFor(s.book, key) !== 0) return
    sold ??= key
  }
  if (sold) {
    const steps = []
    const r = menu[sold]
    if (r.pearls && s.book.pearlLimit < r.pearls)
      steps.push('右键补 ' + (r.pearls - s.book.pearlLimit) + ' 勺珍珠')
    if (r.milk && s.book.milkLimit === 0) steps.push('Shift 右键补一杯奶额')
    if (s.book.remaining?.[sold] === 0) steps.push('Shift 左键放开单款')
    return {
      status: '在售款全售罄',
      target: '下架' + sold,
      action: '空手' + steps.join('，再') + ' · 点后场紫牌 ' + r.name,
    }
  }
  return {
    status: '菜单全下架',
    target: '上架jasmine',
    action: '空手点后场红牌，上架茉莉纯茶',
  }
}
