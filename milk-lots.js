export const cartonMl = 780,
  milkPrice = 10,
  smallMilkPrice = 6
// Compressed game clocks. A portion keeps the cabinet deadline on the cup.
// An open measuring jug has a second, shorter limit for its own contents.
export const exposureLimit = 90
export const cartonWarning = 15
// Preserve usable stock before making a trip to the waste station.
// On equal deadlines keep the hand order stable.
export function nextMilkHand(hands) {
  let best = -1,
    deadline = Infinity
  for (let h = 0; h < hands.length; h++) {
    if (hands[h]?.tool !== '奶盒') continue
    const left = exposureLeft(hands[h]) || Infinity
    if (best < 0 || left < deadline) {
      best = h
      deadline = left
    }
  }
  return best
}
export const openedWindow = 420
export function exposureLeft(pack) {
  return Math.max(0, exposureLimit - (pack.exposed ?? 0))
}
export function openedLife(pack) {
  return openedWindow * (exposureLeft(pack) / exposureLimit)
}
export function jugDeadline(s) {
  const k = s.kitchen
  return Math.min(
    k.milkUntil,
    s.time + exposureLeft({ exposed: k.milkExposed }),
  )
}
// Date takes precedence over cumulative time outside the cabinet.
// Break exact ties with ownership, then retain insertion order.
export function rotateMilk(boxes) {
  boxes.sort(
    (a, b) =>
      a.through - b.through ||
      (b.exposed ?? 0) - (a.exposed ?? 0) ||
      Number(!!a.consigned) - Number(!!b.consigned),
  )
}
export function milkEntry(s, event, count = 1) {
  if (!count) return
  const log = (s.ledger.milkLots ??= {})
  log[event] = (log[event] ?? 0) + count
}
export function milkLines(log) {
  if (!log) return []
  const rows = [
    [
      '开盒',
      [
        ['paid', '已付'],
        ['consigned', '寄售'],
      ],
    ],
    [
      '撤货',
      [
        ['returned', '寄售退回'],
        ['expired', '过期报废'],
        ['warm', '离柜报废'],
      ],
    ],
  ].flatMap(([label, keys]) => {
    const parts = keys
      .filter(([k]) => log[k])
      .map(([k, name]) => name + ' ' + log[k] + ' 盒')
    return parts.length ? [[label, parts.join(' · ')]] : []
  })
  if (log.chosen) rows.push(['按夹开盒', log.chosen + ' 盒 · 已计入开盒总数'])
  if (log.smallOrders)
    rows.push(['小盒进货', log.smallOrders + ' 批 · 每批两盒'])
  if (log.smallOpened)
    rows.push(['小盒开封', log.smallOpened + ' 盒 · 已计入开盒总数'])
  return rows
}
// The short date on a closed carton is inclusive. Charging or recording
// disposal here would double count the later physical removal.
export function milkTonight(s) {
  const due = []
  for (const [key, name] of [
    ['shelf', '奶架'],
    ['dock', '收奶柜'],
  ]) {
    const count = s.dairy[key].filter((p) => p.through === s.day).length
    if (count) due.push(name + count + '盒')
  }
  return due.length ? ' · 今到期，明撤 ' + due.join('、') : ''
}

// A clip belongs to the printed carton, not its shelf coordinate.
// Earlier dates always take precedence, including after a new delivery.
export const milkSlots = ['夹奶0', '夹奶1', '夹奶2']
export function nextCarton(shelf) {
  return shelf.find((c) => c.clip && c.through === shelf[0].through) ?? shelf[0]
}
