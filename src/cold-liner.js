import { cubeLife, slushLabel } from './cup-ice.js'
import { bagsLeft } from './bag-stock.js'
import { drawIce, storedAt } from './ice-batches.js'
import { post } from './day.js'

export const linerCost = 50
export function lineBag(s, bag) {
  if (bag.coldUntil != null) return linerStatus(s, bag)
  if (bag.used || bag.cups.length) return '拿一只新空袋装隔层冰袋'
  if (Math.round(s.money * 100) < linerCost) return '隔层冰袋还需 ¥0.50'
  if (s.ice.reserve < 2) return '制冰机还不够两份冰'
  const end = storedAt(s, 'reserve') + cubeLife
  if (end <= s.time) return '旧冰已化，先清理'
  drawIce(s, 'reserve', 2)
  post(s, '隔层冰袋', -linerCost)
  bag.used = true
  bag.coldUntil = end
  return linerStatus(s, bag) + ' · 冰沙融化减慢'
}
export function linerStatus(s, bag) {
  if (bag.coldUntil == null) return ''
  return bag.coldUntil > s.time
    ? '蓝色冰袋余 ' + Math.ceil(bag.coldUntil - s.time) + ' 秒'
    : '冰袋已化'
}
// In the liner one second spends half a second of texture. Project the
// endpoint for the pickup queue. Only elapsed protection survives removal.
export function projectedSlush(bag, c, now) {
  if (!(bag?.coldUntil > now && c.slushUntil > now) || c.chillStart != null)
    return c.slushUntil
  return c.slushUntil + Math.min((bag.coldUntil - now) / 2, c.slushUntil - now)
}
export function chill(bag, c, now) {
  const end = projectedSlush(bag, c, now)
  if (end === c.slushUntil) return
  c.chillStart = now
  c.chillCredit = end - c.slushUntil
  c.slushUntil = end
}
export function unchill(c, now) {
  if (c.chillStart == null) return
  c.slushUntil -= Math.max(0, c.chillCredit - (now - c.chillStart) / 2)
  delete c.chillStart
  delete c.chillCredit
}

// An empty liner can move between bays or hands. Its intended ticket follows
// the physical bag. The first cup takes precedence if a player repurposes it.
export function linerTicket(s, bag) {
  if (
    !bag ||
    bag.cups.length ||
    !(bag.coldUntil > s.time) ||
    bag.forDay !== s.day
  )
    return
  return s.book.queue.find(
    (o) => o.id === bag.forOrder && o.left && o.due > s.time,
  )
}

// Continue a started bag in the caller. Here rank only unused bay space.
// Don't strand a drink if stock runs out or both places are taken.
export function nextBagBay(s, o) {
  const keys = Object.keys(s.bays)
  const empty = keys.filter((key) => s.bays[key] && !s.bays[key].cups.length)
  const free = keys.find((key) => !s.bays[key])
  if (!empty.length) return free
  const cold =
    slushLabel(o) || o.items?.some((line) => !line.done && slushLabel(line))
  const intended = empty.find((key) => linerTicket(s, s.bays[key])?.id === o.id)
  if (intended) return intended
  const spare = empty.filter((key) => !linerTicket(s, s.bays[key]))
  if (cold) {
    const chilled = spare.filter((k) => s.bays[k].coldUntil > s.time)
    if (chilled.length)
      return chilled.sort(
        (a, b) => s.bays[b].coldUntil - s.bays[a].coldUntil,
      )[0]
  } else {
    const plain = spare.find((key) => !(s.bays[key].coldUntil > s.time))
    if (plain) return plain
  }
  if (
    free &&
    (!spare.length ||
      (!cold &&
        s.book.queue.some(
          (other) => other.id !== o.id && slushLabel(other),
        ))) &&
    (bagsLeft(s) ||
      s.opener?.left ||
      [...s.hands, ...(s.staff?.hands ?? [])].some(
        (c) => c?.tool === '打包袋' && !c.cups.length,
      ))
  )
    return free
  return spare[0] ?? empty[0]
}
