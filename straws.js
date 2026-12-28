import { post } from './day.js'
import { flagged } from './freshness.js'
export const strawPack = 10
const cents = 30
export const strawPrice = '¥' + (cents / 100).toFixed(2)
export const refillText = '换 ' + strawPack + ' 支 ' + strawPrice
export function strawStock(s, bay) {
  return s.strawBins?.[bay] ?? strawPack
}
export function emptyMagazine(s, id) {
  if (Object.hasOwn(strawStations, id))
    return !strawStock(s, strawStations[id].bay)
}
export function strawHint(s, bay) {
  const stock = strawStock(s, bay)
  const bag = s.bays[bay]
  const task = strawOrder(s, bag)
  if (!task) {
    const left = bay + '盒余 ' + stock + ' 支 · '
    if (bag?.problem || bag?.cups.some((c) => flagged(s, c)))
      return left + '先查问题杯'
    if (bag?.readings?.some((r) => r.held)) return left + '先查复秤，可点抽单支'
    if (bag?.sealed) return left + '已封袋，等取件'
    const order =
      bag?.cups.length &&
      s.book.queue.find((o) => o.id === bag.cups[0].label?.id)
    if (
      order?.riderAt != null &&
      bag.cups.length === order.left &&
      !missingStraws(order, bag)
    )
      return (
        left + '已配齐' + (order.sealRequired ? '，点上方黄签封袋' : '，等骑手')
      )
    return left + '骑手单装齐后再配管'
  }
  const n = missingStraws(task, bag)
  return (
    bay +
    '缺 ' +
    n +
    ' 支 · ' +
    (stock
      ? '盒余 ' + stock + ' 支 · 点抽一支，按住连配'
      : '空盒 · 空手点' + refillText + '，按住续配')
  )
}
// Bind one gesture to a single placement. On a remote seat, wait for
// confirmation before each repeat. A dry box always needs a new press.
export function beginStraws(s, id, h) {
  const bay = strawStations[id].bay
  const bag = s.bays[bay]
  if (s.hands[h] || s.clean.hands[h] || !strawOrder(s, bag)) return null
  return {
    bay,
    sequence: bag.sequence,
    revision: s.revisions?.[bay],
    stock: strawStock(s, bay),
    count: bag.straws ?? 0,
  }
}
export function nextStraw(s, hold, h) {
  const { bay, sequence, revision, stock, count } = hold
  const bag = s.bays[bay]
  if (
    s.hands[h] ||
    s.clean.hands[h] ||
    !strawOrder(s, bag) ||
    sequence !== bag.sequence ||
    revision !== s.revisions?.[bay]
  )
    return 'stop'
  if (strawStock(s, bay) === stock && (bag.straws ?? 0) === count) return 'wait'
  if (
    strawStock(s, bay) !== (stock ? stock - 1 : strawPack) ||
    !strawStock(s, bay) ||
    (bag.straws ?? 0) !== count + Number(stock > 0)
  )
    return 'stop'
  return 'insert'
}

// Individually wrapped straws slide into the side sleeve of the bag.
// Keep them with the bag even when a cup is removed for a remake.
export const strawStations = {
  甲位吸管: { bay: '甲位', x: 3.47, z: 0.65 },
  乙位吸管: { bay: '乙位', x: 4.04, z: 0.65 },
}
export function missingStraws(order, bag) {
  return Math.max(
    0,
    (order?.riderAt != null ? (order.straws ?? 0) : 0) - (bag?.straws ?? 0),
  )
}
export function strawOrder(s, bag, manual = false) {
  if (
    !bag?.cups.length ||
    bag.problem ||
    bag.sealed ||
    (!manual && bag.readings?.some((r) => r.held)) ||
    bag.cups.some(
      (c) =>
        !c.lid ||
        !c.label ||
        flagged(s, c) ||
        c.label.id !== bag.cups[0].label.id,
    )
  )
    return
  const order = s.book.queue.find((o) => o.id === bag.cups[0].label.id)
  if (
    order?.straws &&
    bag.cups.length === order.left &&
    missingStraws(order, bag)
  )
    return order
}
export function insertStraw(s, bay, h) {
  if (s.hands[h]) return '先腾出一只手'
  if (s.clean.hands[h]) return '先洗手'
  const bag = s.bays[bay]
  const o = strawOrder(s, bag, true)
  if (!o) return strawHint(s, bay)
  const stock = strawStock(s, bay)
  const log = (s.ledger.strawSupply ??= { used: 0, packs: 0 })
  const bins = (s.strawBins ??= {})
  if (!stock) {
    post(s, '独立吸管', -cents)
    log.packs++
    bins[bay] = strawPack
    return bay + '换好 ' + strawPack + ' 支 · 按住继续配管'
  }
  bins[bay] = stock - 1
  log.used++
  bag.straws = (bag.straws || 0) + 1
  bag.placed = s.time
  bag.strawAt = s.time
  return (
    bay +
    ' · 独立包装吸管 ' +
    bag.straws +
    '/' +
    o.straws +
    (missingStraws(o, bag)
      ? stock === 1
        ? ' · 空盒，松开再点' + refillText
        : ' · 按住续配'
      : ' · 配齐了')
  )
}
