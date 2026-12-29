import { chill, linerStatus, linerTicket } from './cold-liner.js'
import { earlyHandoff } from './rush-bag.js'
import {
  looseBagCost as price,
  sleeveSize,
  takeBags,
  returnBags,
  bagStockHint,
} from './bag-stock.js'
import { meltedAt } from './cup-ice.js'
import { canSeal } from './bag-seal.js'
import { strawOrder, missingStraws } from './straws.js'
import {
  bagLoad,
  weighAdded,
  weighRemoved,
  weightHold,
  weightHint,
  weightText,
} from './bag-scale.js'
import {
  recipe,
  hotEnough,
  warmSeconds,
  canRefresh,
  foamWindow,
} from './drinks.js'
import {
  bays,
  pocketIndex,
  addPacked,
  removePacked,
  bayIntent,
} from './bag-pocket.js'
export { bays }
import {
  checkSeconds,
  checkAt,
  pickupRisk,
  capacity,
  bulk,
  bagTarget,
  schedule,
} from './pickup.js'
import { buyEquipment, post } from './day.js'
import { flagged } from './freshness.js'
export { flagged } from './freshness.js'
import { discardCup } from './cup-waste.js'
import { pads } from './prep.js'
export { capacity }
export const openerPrice = 18
export { sleeveSize }
export function openerHint(s) {
  if (!s.opener)
    return '撑袋架 ¥' + openerPrice + ' · 甲乙位共用，双手端杯也能开袋'
  const incoming = s.staff?.hands.find((c) => c?.tool === '袋摞')
  const relay = incoming && s.staff.target === '撑袋架' && !s.opener.left
    ? '阿满正送来' + (incoming.paid ? '预付袋' : '散袋') + ' ×' + incoming.count
    : ''
  const h = s.hands.findIndex((c) => c?.tool === '袋摞')
  if (h >= 0) {
    const item = s.hands[h]
    const n = Math.min(item.count, sleeveSize - s.opener.left)
    const kind = item.paid ? '预付袋' : '散袋'
    const back = item.paid ? '后场收袋架' : '出餐口整摞袋架'
    if (!n) return '架已满 · ' + kind + '退回' + back
    const prepaid = !item.paid && s.bagDock?.left && !relay
      ? (s.bagDock.eta ? '预付袋还有 ' + Math.ceil(s.bagDock.eta) + ' 秒到' : '后场有预付袋') +
        ' · 散袋开袋另扣 ¥' + (price / 100).toFixed(2)
      : ''
    const notice = relay || prepaid
    return (notice ? notice + ' · ' : '') + (h ? '右键' : '左键') + '补入 ' + n + ' 只' + kind +
      (n < item.count ? ' · 余 ' + (item.count - n) + ' 只退回' + back : '')
  }
  if (relay) return relay + ' · 右键停派并退袋'
  const peer = s.partner?.hands.find((c) => c?.tool === '袋摞')
  if (!s.opener.left && peer)
    return '搭档拿着' + (peer.paid ? '预付袋' : '散袋') + ' ×' + peer.count + ' · 接过来装架'
  return (
    '撑袋架余 ' +
    s.opener.left +
    '/' +
    sleeveSize +
    (s.opener.paid ? ' · 含预付 ' + s.opener.paid + ' 只' : '') +
    ' · ' +
    (s.opener.left
      ? '封杯放空位直接装袋'
      : '前台取整摞袋，或后场收杯架上订预付袋') +
    (s.opener.restock
      ? s.opener.autoBuy
        ? ' · 右键停订停补'
        : ' · 右键停派补袋，收袋架 Shift 右键托管订袋'
      : ' · 右键派阿满补袋')
  )
}
export function loadBags(s, id, h) {
  const held = s.hands[h]
  if (id === '整摞袋' && held?.tool === '袋摞') {
    if (held.paid) return '预付袋退回后场收袋架'
    returnBags(s, held.count)
    s.hands[h] = null
    return '袋摞已归还'
  }
  if (s.clean.hands[h]) return '先洗手'
  if (id === '整摞袋') {
    if (!s.opener) return '先装取餐台下的撑袋架'
    if (held) return '空手拿袋摞'
    if (!takeBags(s, sleeveSize)) return bagStockHint(s, true)
    s.hands[h] = { tool: '袋摞', count: sleeveSize }
    return '拿到撑袋架装入 · 每开一只扣 ¥0.25，余袋明天接着用'
  }
  if (id !== '撑袋架' && held?.paid) return '预付袋送撑袋架，余袋退回后场收袋架'
  if (id !== '撑袋架') return '拿到撑袋架装入，或放回整摞袋架'
  if (!s.opener) {
    if (held) return '空手安装撑袋架'
    if (s.money < openerPrice) return '撑袋架需要 ¥' + openerPrice
    buyEquipment(s, '撑袋架', 100 * openerPrice)
    s.opener = { left: 0, used: 0 }
  } else if (h === 1 && !held) {
    if (!s.staff && !s.opener.restock) return '先请阿满上工'
    s.opener.restock = !s.opener.restock
    if (!s.opener.restock) delete s.opener.autoBuy
    return s.opener.restock
      ? '阿满：空架我来补，你先忙手里的。'
      : '补袋改回自己来'
  } else if (held?.tool === '袋摞') {
    const n = Math.min(sleeveSize - s.opener.left, held.count)
    if (!n) return '撑袋架已满'
    if (held.paid) s.opener.paid = (s.opener.paid || 0) + n
    s.opener.left += n
    held.count -= n
    if (!held.count) s.hands[h] = null
    return (
      '补入 ' +
      n +
      ' 袋' +
      (held.count
        ? held.paid
          ? ' · 余袋退回后场收袋架'
          : ' · 余袋放回整摞袋架'
        : '')
    )
  }
  return openerHint(s)
}
function looseBag(s, count) {
  post(s, '打包袋', -price * count)
  if (s.ledger.bagSupply) s.ledger.bagSupply.loose += count
}
export function bagRack(s, h) {
  const held = s.hands[h]
  if (!held) {
    if (!takeBags(s, 1)) return bagStockHint(s, false)
    looseBag(s, 1)
    s.hands[h] = { tool: '打包袋', cups: [], used: false }
    return '按住扫过同单封杯 · 点空垫取回末杯'
  }
  if (held.tool !== '打包袋') return '空手取袋'
  if (held.cups.length) return '袋里还有茶，点空垫取回'
  s.hands[h] = null
  if (!held.used) {
    returnBags(s, 1)
    looseBag(s, -1)
  }
  return held.used ? '旧袋已回收' : '空袋退回，已退费'
}
export function pack(s, bag, i) {
  if (!Number.isInteger(i) || !pads[i]) return '超出台面'
  const cup = s.slots[i]
  if (!cup) {
    if (!bag.cups.length) return '袋里还没装茶'
    s.slots[i] = removePacked(bag, -1, s.time)
    return '取回第 ' + s.slots[i].label.n + ' 杯'
  }
  return insert(s, bag, cup, s.slots, i)
}
function markPlaced(s, bag) {
  bag.placed = s.time
  bag.sequence = s.book.placement = (s.book.placement ?? 0) + 1
}
export function insertBlock(s, bag, cup) {
  if (bag.sealed) return '袋已封，取出一杯会撕开封签'
  if (bag.cups.length >= capacity) return '袋满了，先交一袋'
  if (!cup.lid || !cup.label) return '先封杯、贴签'
  if (flagged(s, cup)) return '检查杯签和新鲜度'
  if (bag.cups.some((c) => c.label.id !== cup.label.id))
    return '别把两家的茶装一起'
}
function insert(s, bag, cup, source, i) {
  const block = insertBlock(s, bag, cup)
  if (block) return block
  bag.used = true
  const weighing = s.bagScale && bag.placed != null
  const before = weighing ? bagLoad(bag) : 0
  delete bag.forDay
  delete bag.forOrder
  addPacked(bag, cup)
  const melt = cup.slushUntil
  chill(bag, cup, s.time)
  if (s.ledger.machineLog && cup.slushUntil > melt) {
    if (cup.meteredMelt?.day !== s.day)
      cup.meteredMelt = { day: s.day, at: melt }
    else if (melt > cup.meteredMelt.at) cup.meteredMelt.earned = true
  }
  source[i] = null
  if (bag.placed != null) markPlaced(s, bag)
  if (weighing) {
    const reading = weighAdded(s, bag, cup, before)
    if (reading.held) return '橙灯 · ' + weightText(reading)
  }
  const early = earlyHandoff(s, bag)
  if (early) return early.text
  const order = s.book.queue.find((o) => o.id === cup.label.id)
  if (order?.riderAt != null && bag.cups.length === order.left) {
    const missing = missingStraws(order, bag)
    const next = bag.placed == null
      ? '整袋放甲乙位'
      : missing
        ? '还缺 ' + missing + ' 支吸管'
        : order.sealRequired ? '空手压封签' : '等核单'
    return '骑手单已装齐 · ' + next
  }
  return bag.cups.length === capacity
    ? '满袋 · 可整袋交付'
    : '装入第 ' + cup.label.n + ' 杯'
}
// Once lifted, a bag will have to go through another inspection on the bay.
// Red lids take precedence over a visibly melting drink.
// A placed bag keeps its existing queue position. Lifting it starts a new check.
// Sealed cups cool at the same rate. A later cup can be colder after
// repacking, so the first one that went into the bag need not be at risk.
function coolest(bag) {
  let first
  for (const c of bag.cups) {
    if (!recipe(c?.label)?.hot) continue
    if (!first || (c.coolAt ?? 0) < (first.coolAt ?? 0)) first = c
  }
  return first
}
export function coldRisk(bag, at) {
  const first = coolest(bag)
  if (first && !hotEnough(first, at)) return first
}
export function foamRisk(bag, at) {
  let first
  for (const c of bag.cups) {
    if (!recipe(c.label)?.foam || c.foamUntil > at) continue
    if (!first || (c.foamUntil ?? 0) < (first.foamUntil ?? 0)) first = c
  }
  return first
}
// Preserve physical pockets when a previous extraction left a gap.
// Only visible red lids qualify. Never infer a hidden recipe mismatch.
export function redPocket(s, key) {
  const bag = s.bays[key]
  const index = bag?.cups.findIndex((c) => flagged(s, c)) ?? -1
  if (index < 0) return
  const slot = bag.pockets?.[index] ?? index
  return { slot, number: bag.cups[index].label.n, action: '抽' + key + slot }
}
// A failed check leaves the bag out of the schedule. Only use the
// number returned by the guest; the next extraction cancels the notice.
export function returnedPocket(s, key) {
  const bag = s.bays[key]
  if (!bag?.problem || !bag.rework || weightHold(bag) || redPocket(s, key))
    return
  const { number, kind } = bag.rework
  const index = bag.cups.findIndex((c) => c.label?.n === number)
  if (index < 0) return
  const slot = bag.pockets?.[index] ?? index
  return { slot, number, kind, action: '抽' + key + slot }
}
// The sign can point at the printed number of a cooling cup. Direct
// hits on an individual lid still take priority over this suggestion.
export function reheatPocket(s, key, jobs) {
  const bag = s.bays[key]
  if (
    !bag?.cups.length ||
    bag.problem ||
    weightHold(bag) ||
    !coolest(bag) ||
    bag.cups.some((c) => flagged(s, c)) ||
    earlyHandoff(s, bag)
  )
    return
  const o = s.book.queue.find((o) => o.id === bag.cups[0].label.id)
  if (o?.pickupAt == null && o?.riderAt == null) return
  const at = checkAt(s, o, bag, jobs)
  const c = coldRisk(bag, at)
  if (!c || c.until <= at) return
  const index = bag.cups.indexOf(c)
  const slot = bag.pockets?.[index] ?? index
  return { slot, number: c.label.n, action: '抽' + key + slot }
}
// Select the physical lid only when a new head can last until this
// bag's own turn. A later bag may still be queued behind the first.
export function refreshPocket(s, key, jobs = schedule(s)) {
  const bag = s.bays[key]
  const job = jobs.find((j) => j.key === key)
  if (
    !job ||
    !bag?.cups.length ||
    job.at > s.time + foamWindow - 5 ||
    bag.problem ||
    weightHold(bag) ||
    bag.cups.some(
      (c) => flagged(s, c) || c.until <= job.at || c.slushUntil <= job.at,
    ) ||
    coldRisk(bag, job.at) ||
    earlyHandoff(s, bag)
  )
    return
  const c = foamRisk(bag, job.at)
  if (!c || (c.foamUntil > s.time && !canRefresh(c, s.time))) return
  const index = bag.cups.indexOf(c)
  const slot = bag.pockets?.[index] ?? index
  return { slot, number: bag.cups[index].label.n, action: '抽' + key + slot }
}
// Preview and execution must select the same physical pocket. A checked
// bag is inspected again after lifting, even when the other bay is busy.
function alertPocket(bag) {
  const hold = weightHold(bag)
  const number = hold?.n ?? bag?.rework?.number
  if (number == null) return
  const index = bag.cups.findIndex((c) => c.label?.n === number)
  if (index < 0) return
  if (hold) return { index, kind: 'scale', reason: weightText(hold) }
  const kind = bag.rework.kind
  return { index, kind, reason: kind === 'foam' ? '要重摇' : '要回温' }
}
export function handPick(s, bag, jobs) {
  if (!bag.cups.length) return
  const select = (index, kind, reason) => ({
    kind,
    index,
    slot: bag.pockets?.[index] ?? index,
    cup: bag.cups[index],
    reason,
  })
  const bad = bag.cups.findIndex((c) => flagged(s, c))
  if (bad >= 0) return select(bad, 'red', '红盖')
  const alert = alertPocket(bag)
  if (alert) return select(alert.index, alert.kind, alert.reason)
  const order = s.book.queue.find((o) => o.id === bag.cups[0]?.label?.id)
  const arrival = order?.pickupAt ?? order?.riderAt
  const check = arrival == null ? s.time : checkAt(s, order, bag, jobs)
  // Earliest irreversible loss first. A tie keeps packing order.
  let end = Infinity
  let loss
  for (const [index, c] of bag.cups.entries()) {
    const deadline = Math.min(c.slushUntil ?? Infinity, arrival == null ? Infinity : c.until ?? Infinity)
    if (deadline > check || deadline >= end) continue
    end = deadline
    loss = deadline === c.slushUntil
      ? select(index, 'slush', deadline <= s.time ? '冰沙已化' : '冰沙会化')
      : select(index, 'expiry', '核单前到期')
  }
  if (loss && !earlyHandoff(s, bag)) return loss
  const cold = coldRisk(bag, check)
  if (cold) return select(bag.cups.indexOf(cold), 'heat', '要回温')
  const flat = foamRisk(bag, check)
  if (flat) return select(bag.cups.indexOf(flat), 'foam', '要重摇')
  return select(bag.cups.length - 1)
}
export function replacePocket(s, key, jobs) {
  const bag = s.bays[key]
  if (!bag?.cups.length || bag.problem || weightHold(bag)) return
  const pick = handPick(s, bag, jobs)
  if (pick?.kind !== 'expiry' && pick?.kind !== 'slush') return
  const { cup, slot, reason } = pick
  const o = s.book.queue.find((o) => o.id === cup.label.id)
  const at = o && checkAt(s, o, bag, jobs)
  const warning = pickupRisk(s, cup, cup.until, at) || reason
  return { slot, number: cup.label.n, action: '抽' + key + slot, reason, warning }
}
// Direct hits on a lid override this fallback in the first-person view.
export function signPocket(s, key) {
  const red = redPocket(s, key)
  if (red) return red
  const bag = s.bays[key]
  const alert = alertPocket(bag)
  if (alert?.kind === 'scale') {
    const slot = bag.pockets?.[alert.index] ?? alert.index
    return { slot, number: bag.cups[alert.index].label.n, action: '抽' + key + slot }
  }
  return returnedPocket(s, key) ??
    replacePocket(s, key) ?? reheatPocket(s, key) ?? refreshPocket(s, key)
}
export function sealHint(s, key) {
  const replace = replacePocket(s, key)
  const cold = !replace && reheatPocket(s, key)
  if (cold) return '先别封 · 第 ' + cold.number + ' 杯核单前会凉，抽出回温'
  return replace
    ? '先别封 · ' + replace.warning + ' · 对准取餐牌按 Q / E 抽杯'
    : '空手压封签 · 抽杯撕开，补封 ¥0.05'
}
export function problemCup(s, bag) {
  const pick = handPick(s, bag)
  return pick?.kind ? pick.index : -1
}
export function handPickText(s, bag) {
  const pick = handPick(s, bag)
  if (!pick) return ''
  return (
    '取第 ' +
    pick.cup.label.n +
    ' 杯' +
    (pick.reason ? '（' + pick.reason + '）' : '') +
    (bag.sealed ? ' · 会撕封签' : '')
  )
}
// At a handoff or the waste opening the held object leaves the player.
// Keep the stamp compact for four cups and independent of ticking timers.
function outgoingCup(c) {
  return [
    c.label?.id,
    c.label?.n,
    !!c.label?.void,
    !!c.lid,
    !!c.tainted,
    !!c.stale,
    c.tea,
    c.milk,
    c.ice,
    c.fruit,
    c.lemon,
    c.pearls,
    c.sugar,
  ]
}
function outgoingIntent(item) {
  if (!item) return '空手'
  if (item.tool !== '打包袋')
    return item.tool || JSON.stringify(outgoingCup(item))
  return JSON.stringify([
    item.sequence,
    !!item.sealed,
    item.straws || 0,
    item.cups.map(outgoingCup),
  ])
}
// A second Q/E packet can arrive before the first result is displayed.
// Bind both the direction and the target, including in-bag priority changes.
// The same rack click can load, withdraw, purchase or toggle staff duties.
// A handoff between aiming and receipt must not change its meaning.
const parcelStations = new Set([
  '取杯', '整包杯', '收杯', '订杯', '收袋', '订袋', '整摞袋', '撑袋架',
])
export function parcelStation(id) {
  return parcelStations.has(id)
}
export function packingIntent(s, id, h) {
  if (id === '双杯回收') return JSON.stringify(s.hands.map(outgoingIntent))
  if (parcelStation(id)) {
    const item = s.hands[h]
    return JSON.stringify([item?.tool ?? (item ? '杯' : null), item?.count, !!item?.paid])
  }
  if (
    // Empty pads unpack. Occupied pads must still accept a rapid sweep
    // across several finished drinks as the bag fills between messages.
    (Number.isInteger(id) && !s.slots[id] && s.hands[h]?.tool === '打包袋') ||
    id === '倒掉' ||
    id === '窗口' ||
    id === '出餐' ||
    (typeof id === 'string' && id.startsWith('清废袋'))
  )
    return outgoingIntent(s.hands[h])
  if (id !== '袋内取放') return bayIntent(s, id, h)
  const bag = s.hands[h],
    other = s.hands[1 - h]
  if (bag?.tool !== '打包袋') return '无袋'
  const pick = !other && handPick(s, bag)
  return JSON.stringify([
    other ? '装' : '取',
    other?.tool,
    other?.label?.id,
    other?.label?.n,
    !!other?.lid,
    bag.sequence,
    !!bag.sealed,
    pick?.slot,
    pick?.kind,
    bag.cups.map((c, i) => [bag.pockets?.[i] ?? i, c.label.id, c.label.n]),
  ])
}
export function handPack(s, h) {
  const bag = s.hands[h],
    other = 1 - h,
    cup = s.hands[other]
  if (s.clean.hands.some(Boolean)) return '双手都要洗净'
  if (cup) {
    if (cup.tool) return '另一手拿封杯或空出来'
    return insert(s, bag, cup, s.hands, other)
  }
  if (!bag.cups.length) return '袋里还没装茶'
  const taken = removePacked(bag, handPick(s, bag).index, s.time)
  s.hands[other] = taken
  return (
    '取出第 ' + taken.label.n + ' 杯' + (flagged(s, taken) ? ' · 查红盖' : '')
  )
}
export function bagStatus(s, bag) {
  const ticket = linerTicket(s, bag)
  const cold =
    (ticket ? '预留 #' + ticket.id + ' · ' : '') + linerStatus(s, bag)
  return (cold ? cold + ' · ' : '') + contentsStatus(s, bag) +
    (bag.slip?.length ? ' · 袋签 ' + bag.slip.join('、') + '号' : '')
}
function contentsStatus(s, bag) {
  const cups = bag.cups
  if (!cups.length) return '空袋 · 扫过同单封杯'
  const bad = cups.find((c) => flagged(s, c))
  const hot = coolest(bag)
  const heat = hot
    ? ' · 第' +
      hot.label.n +
      '杯' +
      (hotEnough(hot, s.time)
        ? '余温 ' + Math.ceil(warmSeconds(hot, s.time) - 1e-8) + ' 秒'
        : '已凉')
    : ''
  const first = cups
    .filter((c) => c.slushUntil)
    .sort((a, b) => a.slushUntil - b.slushUntil)[0]
  const ice = first
    ? ' · 第' +
      first.label.n +
      '杯冰沙' +
      (first.slushUntil > s.time
        ? '余 ' + Math.ceil(first.slushUntil - s.time) + ' 秒'
        : '已化')
    : ''
  return (
    '#' +
    cups[0].label.id +
    (bag.sealed ? ' 已封袋 ' : ' 袋 ') +
    cups.length +
    '/' +
    capacity +
    ' · 杯序 ' +
    cups.map((c) => c.label.n).join('、') +
    ice +
    heat +
    (bag.straws ? ' · 吸管 ×' + bag.straws : '') +
    (bad ? ' · 查第 ' + bad.label.n + ' 杯' : '')
  )
}
export function discardLast(s, bag, h) {
  if (!bag.cups.length) return bagRack(s, h)
  const result = discardCup(s, removePacked(bag, -1, s.time))
  s.clean.hands[h] = true
  return '倒掉末杯 · 袋里还剩 ' + bag.cups.length + ' 杯 · ' + result
}

function interruptCheck(s, id) {
  const job = schedule(s).find((j) => j.key === id)
  if (job && bulk(job.order) && job.start <= s.time)
    job.order.checkedAt = s.time
}
export function pullCup(s, { bay, slot }, h) {
  if (s.hands[h]) return '先腾出这只手'
  if (s.clean.hands[h]) return '先洗手再碰取餐台'
  const bag = s.bays[bay]
  const index = pocketIndex(bag, slot)
  if (index < 0) return '这格已经空了'
  interruptCheck(s, bay)
  const torn = bag.sealed
  const before = s.bagScale ? bagLoad(bag) : 0
  const cup = removePacked(bag, index, s.time)
  const reading = s.bagScale ? weighRemoved(s, bag, cup.label, before) : null
  s.hands[h] = cup
  markPlaced(s, bag)
  return (
    bay +
    (torn ? '撕开封签，抽出第 ' : '抽出第 ') +
    cup.label.n +
    ' 杯 · ' +
    (bag.cups.length ? '袋中还剩 ' + bag.cups.length + ' 杯' : '空袋留在台上') +
    (reading ? ' · 复秤' + reading : '')
  )
}
export function bayAction(s, id, h) {
  const held = s.hands[h],
    bag = s.bays[id]
  if (s.clean.hands[h]) return '先洗手再碰取餐台'
  if (!held) {
    if (!bag) return '取餐台空着 · 拿袋放下'
    interruptCheck(s, id)
    s.hands[h] = bag
    s.bays[id] = null
    // Print only numbers actually measured. The slip never carries grams.
    if (s.rushPrinter && s.bagScale && bag.readings?.length)
      bag.slip = [...new Set([...(bag.slip ?? []), ...bag.readings.map(r => r.n)])]
    // Keep unresolved orange caps, never synthesize measurements on landing.
    if (weightHold(bag)) bag.readings = bag.readings.filter((r) => r.held)
    else delete bag.readings
    delete bag.removed
    delete bag.sequence
    delete bag.placed
    if (!bag.rework) delete bag.problem
    return bagStatus(s, bag)
  }
  if (held.tool === '打包袋') {
    if (bag) return '这里有袋了'
    s.bays[id] = held
    markPlaced(s, held)
    s.hands[h] = null
    const alert = alertPocket(held)
    if (alert) return id + ' · 待查 ' + (held.problem || alert.reason)
    return '放稳了 · 拿封杯可继续装'
  }
  if (!bag && !held.tool && s.opener?.left) {
    const next = { tool: '打包袋', cups: [], used: false }
    next.placed = s.time
    const msg = insert(s, next, held, s.hands, h)
    if (!next.used) return msg
    next.openedAt = s.time
    s.bays[id] = next
    s.opener.left--
    s.opener.used++
    if (s.opener.paid) {
      s.opener.paid--
      if (s.ledger.bagSupply) s.ledger.bagSupply.paidUsed++
    } else {
      looseBag(s, 1)
    }
    return '撑袋 · ' + msg + ' · 余 ' + s.opener.left + ' 袋'
  }
  if (!bag || held.tool) return '先在这放一只袋'
  return insert(s, bag, held, s.hands, h)
}
export function bayHint(s, id, picked) {
  const bag = s.bays[id]
  if (!bag)
    return (
      id +
      (s.opener?.left
        ? ' · 放封杯开袋 · 余 ' + s.opener.left + ' 袋'
        : s.opener
          ? ' · 缺袋，手动放袋或补架'
          : ' · 放袋')
    )
  const order = s.book.queue.find((o) => o.id === bag.cups[0]?.label.id)
  const hold = weightHold(bag)
  const red = redPocket(s, id)
  if (red)
    return (
      (bag.problem || id + ' · 查红盖') +
      ' · 对准取餐牌按 Q / E 抽第 ' +
      red.number +
      ' 杯，袋留台上'
    )
  if (hold) {
    const selected = bag.readings.find((r) => r.held && r.n === picked)
    return weightHint(selected ?? hold, picked)
  }
  const returned = returnedPocket(s, id)
  if (returned)
    return (
      '核单退回第 ' +
      returned.number +
      ' 杯 · ' +
      (picked === returned.number ? '' : '对准取餐牌按 Q / E 抽杯，') +
      (returned.kind === 'heat' ? '揭盖回温' : '按住原键重摇') +
      (bag.sealed ? ' · 会撕封签' : '')
    )
  const replace = replacePocket(s, id)
  if (replace)
    return replace.warning + ' · ' +
      (picked != null && picked !== replace.number ? '移到取餐牌' : '取餐牌') +
      ' Q / E 抽第 ' + replace.number + ' 杯' + (bag.sealed ? ' · 会撕封签' : '')
  if (order?.riderAt != null && !bag.sealed) {
    const cold = reheatPocket(s, id)
    if (cold) return '先别封 · 取餐牌 Q / E 抽第 ' + cold.number + ' 杯，揭盖回温'
  }
  if (strawOrder(s, bag))
    return id + ' · 空手点下方吸管盒，还缺 ' + missingStraws(order, bag) + ' 支'
  const early = earlyHandoff(s, bag)
  if (early) return id + ' · ' + early.text
  if (!bag.problem) {
    const jobs = schedule(s)
    const job = jobs.find((j) => j.key === id)
    const check = order ? checkAt(s, order, bag, jobs) : s.time + checkSeconds
    const pocket = reheatPocket(s, id, jobs)
    if (pocket)
      return '取餐牌 Q / E 抽第 ' + pocket.number + ' 杯 · 核单前会凉，揭盖回温'
    const cold = coldRisk(bag, check)
    if (cold) return '第 ' + cold.label.n + ' 杯 · 取件前会凉，提袋取出揭盖回温'
    const refresh = refreshPocket(s, id, jobs)
    if (refresh && picked != null)
      return picked === refresh.number
        ? '核单前会消泡 · 抽出后按住原键重摇'
        : '要重摇的是 ' + refresh.number + ' 号 · 瞄取餐牌选回它'
    if (refresh)
      return (
        '取餐牌 Q / E 抽第 ' + refresh.number + ' 杯 · 核单前消泡，取出重摇'
      )
    const flat = foamRisk(bag, check)
    if (flat)
      return (
        '第 ' +
        flat.label.n +
        ' 杯 · 取件前泡沫会落，' +
        (flat.foamUntil > s.time && !canRefresh(flat, s.time)
          ? '等薄了再重摇'
          : check > s.time + foamWindow - 5
            ? '临近核单再重摇'
            : '取出重摇')
      )
    if (!canSeal(s, bag)) {
      const warm = bag.cups.find(
        (c) => c.label?.ice && meltedAt(c) <= (job?.at ?? s.time),
      )
      if (warm)
        return (
          '第 ' +
          warm.label.n +
          ' 杯 · ' +
          (meltedAt(warm) <= s.time ? '冰已化完' : '核单结束时冰会化完') +
          '，会影响评价'
        )
    }
  }
  if (canSeal(s, bag))
    return id + ' · 空手点袋前封签' + (bag.torn ? ' · 补签 ¥0.05' : '')
  if (order && !bag.problem && order.left <= capacity) {
    const otherId = id === '甲位' ? '乙位' : '甲位'
    const other = s.bays[otherId]
    if (
      other?.cups[0]?.label.id === order.id &&
      !other.problem &&
      other.cups.length + bag.cups.length === order.left &&
      ![...bag.cups, ...other.cups].some((c) => flagged(s, c))
    ) {
      const from = bag.cups.length <= other.cups.length ? id : otherId
      return (
        '#' +
        order.id +
        ' 分了两袋 · 对准' +
        from +
        '杯盖按 Q / E 单取，或提起' +
        from +
        '再抽杯，点另一袋并单'
      )
    }
  }
  if (bulk(order) && !bag.problem) {
    const job = schedule(s).find((j) => j.key === id)
    return (
      bagStatus(s, bag) +
      (job
        ? ' · ' +
          order.guest +
          (order.pickupAt > s.time
            ? ' 在路上'
            : job.start > s.time
              ? ' 等上一袋'
              : ' 核单中') +
          ' · ' +
          Math.ceil(job.at - s.time) +
          ' 秒后取'
        : ' · 再装 ' + (bagTarget(order) - bag.cups.length) + ' 杯可取')
    )
  }
  const arrival = order?.riderAt ?? order?.pickupAt
  if (arrival != null && !bag.problem) {
    const n = order.left - bag.cups.length
    const at = Math.max(arrival, bag.placed) + 3
    return (
      bagStatus(s, bag) +
      (n
        ? ' · 还需同单 ' + n + ' 杯'
        : ' · ' +
          (order.pickupAt != null ? order.guest : '骑手') +
          '约 ' +
          Math.max(0, Math.ceil(at - s.time)) +
          ' 秒后取')
    )
  }
  return (bag.problem || bagStatus(s, bag)) + ' · 空手提走 / 拿杯续装'
}
