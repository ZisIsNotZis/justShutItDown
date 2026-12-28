import { flagged } from './freshness.js'
import { allHands, carriedPackaging } from './hands.js'
import { buyEquipment, post } from './day.js'

export const packSize = 10
export const packCost = 240
export const unitCost = 30
export function looseCost(s, count) {
  return Math.max(0, count - (s.cupStock || 0)) * unitCost
}
function buyCups(s, kind, count, price) {
  post(s, '杯材', -count * price)
  // Older mid-shift saves lack a breakdown. Never infer it from lid charges.
  const supply = s.ledger.cupSupply
  if (supply) {
    supply[kind] += count
    supply.cents += count * price
  }
}
export const twinCost = 1200
export function installTwinRack(s) {
  if (s.twinCups) return '已装双列杯架'
  if (s.hands.some(Boolean)) return '先腾出双手装杯架'
  if (s.clean.hands.some(Boolean)) return '先洗手再装杯架'
  if (s.money < twinCost / 100) return '双列杯架需要 ¥12'
  buyEquipment(s, '双列杯架', twinCost)
  s.twinCups = true
  return '装好双列杯架 · 两手各搬一包，空一列就能补'
}
export function canFetchPack(s) {
  return !!s.cupDock?.packs && !s.cupDock.eta && roomForPack(s)
}
export function rackSpace(s) {
  const held = carriedPackaging(s)
  return (s.twinCups ? 2 : 1) * packSize - (s.cupStock || 0) - held.cups - held.opened
}
function roomForPack(s) {
  return rackSpace(s) >= packSize
}
// Fail closed on any extra property, including residue, a sticker or a job.
const blank = { tea: 0, fruit: false, hits: 0, ice: false, lid: false }
export function cup() {
  return { ...blank }
}
export function unusedCup(c) {
  return !!c && Object.keys(c).length === Object.keys(blank).length &&
    Object.keys(blank).every(k => c[k] === blank[k])
}
export function stowCup(s,h) {
  if (!unusedCup(s.hands[h])) return '只收干净无签的新空杯'
  if (s.clean.hands[h]) return '先洗手再碰杯架'
  if (rackSpace(s) < 1) return '架上没有余位，先放空垫'
  returnStack(s, { count: 1, stocked: 1 })
  s.hands[h] = null
  return '空杯归架 · 共 ' + s.cupStock + ' 只，取用不再扣钱'
}
export function columnCount(s, i) {
  const n = s.cupStock || 0
  if (!s.twinCups) return i === 0 ? n : 0
  return i === Number(!!s.cupRight)
    ? n > packSize
      ? n - packSize
      : n
    : n > packSize
      ? packSize
      : 0
}
export function packAction(s, h) {
  const item = s.hands[h]
  if (s.clean.hands[h]) return '先洗手再碰杯架'
  if (item?.tool === '整包杯') {
    if ((s.cupStock || 0) + item.count > (s.twinCups ? 2 : 1) * packSize)
      return '先腾出一列杯架'
    s.cupStock = (s.cupStock || 0) + item.count
    s.hands[h] = null
    return '拆包装架 · 十只杯，取用不再扣钱'
  }
  if (item) return '腾一只手拿整包杯'
  if (!roomForPack(s)) return '还有整包余杯，先用完或归架'
  if (s.cupDock?.packs && !s.cupDock.eta) return '后场收茶台上有整包杯，先去取'
  if (s.money < packCost / 100) return '十只装要 ¥2.40，空手点取杯可散买'
  buyCups(s, 'packs', 1, packCost)
  s.hands[h] = { tool: '整包杯', count: packSize }
  return '十只装 · ¥2.40 · 拿着再点取空杯装架'
}
// Consignment sleeves are billed on withdrawal. A returnable stack
// reserves its slots until placed, even when the other player is pulling.
export function looseLeft(s) {
  return s.looseCups?.left ?? packSize
}
export function availableCups(s) {
  return (s.cupStock || 0) + looseLeft(s)
}
function heldLoose(s) {
  return allHands(s).reduce(
    (sum, c) => sum + (c?.tool === '五连杯' ? c.count - (c.stocked || 0) : 0),
    0,
  )
}
export function migrateLoose(s) {
  if (!s.looseCups && s.hands && heldLoose(s))
    s.looseCups = { left: Math.max(0, packSize - heldLoose(s)) }
}
export function advanceLoose(s, dt) {
  const bin = s.looseCups
  if (!bin) return
  const held = heldLoose(s)
  while (bin.left + held <= 5) {
    bin.eta ??= travel
    if (dt < bin.eta) {
      bin.eta -= dt
      return
    }
    dt -= bin.eta
    bin.left += 5
    delete bin.eta
  }
}
export function shortage(s, n) {
  if (availableCups(s) >= n) return ''
  if (s.partner?.hands.some((c) => c?.tool === '整包杯'))
    return '搭档手里有十只装 · 面对面接过来，点取杯装架'
  if (s.prepper?.hands.some((c) => c?.tool === '整包杯'))
    return '小禾正在送十只装，给杯架让条路'
  const wait = s.looseCups?.eta
  return (
    '只剩 ' +
    availableCups(s) +
    ' 只 · ' +
    (wait
      ? '散杯约 ' + Math.ceil(wait) + ' 秒后补五只'
      : '先放完或退回手中余摞') +
    (!roomForPack(s)
      ? '，等手里的杯子归架'
      : s.cupDock?.packs && !s.cupDock.eta
        ? '，后场有整包'
        : '，可在取杯处 Shift 点击买整包')
  )
}
export function drawCups(s, n) {
  const stocked = Math.min(s.cupStock || 0, n)
  if (stocked) {
    if (s.cupStock > packSize && s.cupStock - stocked <= packSize)
      s.cupRight = !s.cupRight
    s.cupStock -= stocked
  }
  if (n > stocked) {
    s.looseCups ??= { left: packSize }
    s.looseCups.left -= n - stocked
    buyCups(s, 'loose', n - stocked, unitCost)
  }
  return stocked
}
export function returnStack(s, item) {
  // Prepaid cups are dispensed first. Only loose cups can be refunded.
  const stocked = item.stocked || 0
  if (stocked) {
    if (s.cupStock <= packSize && s.cupStock + stocked > packSize)
      s.cupRight = !s.cupRight
    s.cupStock = (s.cupStock || 0) + stocked
  }
  if (item.count > stocked) {
    if (s.looseCups)
      s.looseCups.left = Math.min(
        packSize,
        s.looseCups.left + item.count - stocked,
      )
    buyCups(s, 'loose', stocked - item.count, unitCost)
  }
}
export function rackHint(s) {
  const h = s.hands.findIndex((c) => c?.tool === '整包杯')
  if (h >= 0) return (h ? '右键' : '左键') + '拆包装架 · 十只装'
  const n = s.cupStock || 0
  const one = n ? '取一只新杯 · 架上剩 ' + n + ' 只' : '取一只新杯 · ¥0.30'
  if (s.hands.some(unusedCup))
    return s.hands.map((c, i) => {
      if (c && !unusedCup(c)) return ''
      const key = i ? '右键' : '左键'
      if (s.clean.hands[i]) return key + '先洗手'
      if (!c) return key + (availableCups(s) ? one : shortage(s, 1))
      return key + (rackSpace(s) > 0 ? '空杯归架 · 不退款' : '架位已满或预留，先放空垫')
    }).filter(Boolean).join('\n')
  if (!availableCups(s)) return shortage(s, 1)
  const two =
    s.hands.some(Boolean) || availableCups(s) < 2
      ? ''
      : '　空格双抽' + (n >= 2 ? '' : n ? ' · 补 ¥0.30' : ' · ¥0.60')
  const extra = s.twinCups
    ? '双列 · 左 ' + columnCount(s, 0) + ' 右 ' + columnCount(s, 1)
    : s.hands.some(Boolean)
      ? ''
      : 'Shift 空格装双列 ¥12'
  const buy = !roomForPack(s)
    ? ''
    : s.cupDock?.packs && !s.cupDock.eta
      ? '后场收茶台上有 ' + s.cupDock.packs + ' 包杯'
      : 'Shift 点击买十只装 ¥2.40'
  return [
    one + two,
    '散杯余 ' +
      looseLeft(s) +
      (s.looseCups?.eta
        ? ' · ' + Math.ceil(s.looseCups.eta) + ' 秒补五只'
        : ''),
    [extra, buy].filter(Boolean).join(' · '),
  ]
    .filter(Boolean)
    .join('\n')
}

export const caseSize = 3
export const caseCost = 630
const travel = 18
export function cupDockHint(s) {
  const d = s.cupDock
  if (d?.eta) return '整件杯在途 · 还有 ' + Math.ceil(d.eta) + ' 秒'
  if (d?.packs && !roomForPack(s))
    return '后场余 ' + d.packs + ' 包 · 前台先腾出一列'
  if (d?.packs) return '后场余 ' + d.packs + ' 包 · 空手取一包，带回绿牌装架'
  return 'Shift 点击订三包 · 30 只 ¥6.30 · ' + travel + ' 秒送到'
}
export function receiveCups(s, id, h) {
  if (s.hands[h]) return '空手操作收杯架'
  if (s.clean.hands[h]) return '洗手后再碰杯架'
  const d = s.cupDock
  if (id === '订杯') {
    if (d?.packs) return cupDockHint(s)
    if (s.money < caseCost / 100) return '三包杯要 ¥6.30，前台可按只买'
    buyCups(s, 'cases', 1, caseCost)
    s.cupDock = { packs: caseSize, eta: travel }
    return '三包已订 · 到货放在收茶台上层'
  }
  if (!d?.packs || d.eta) return cupDockHint(s)
  if (!roomForPack(s)) return '前台先腾出一列，手中余杯也占位'
  d.packs--
  s.hands[h] = { tool: '整包杯', count: packSize }
  return '拿好十只装，点取空杯拆包装架'
}

// Only unassigned labels need new cups. A five-stack has already been
// deducted from the dispenser, including any loose cups in that stack.
export function cupGap(s) {
  const hands = allHands(s)
  let gap =
    s.printer.roll.length -
    (s.cupStock || 0) -
    (s.cupDock?.packs || 0) * packSize
  for (const item of [...hands, ...s.slots, ...(s.prepper?.hands ?? [])]) {
    if (!item) continue
    if (item.tool === '标签') gap += item.strip.filter((l) => !l.void).length
    else if (item.tool === '五连杯' || item.tool === '整包杯') gap -= item.count
    else if (
      !item.tool &&
      !item.label &&
      !item.lid &&
      !flagged(s, item) &&
      !item.tea &&
      !item.fruit &&
      !item.lemon &&
      !item.pearls &&
      !item.ice &&
      !item.milk &&
      !item.sugar
    )
      gap--
  }
  return Math.max(0, gap)
}
// A case beats three packs. For the tail compare loose cups with a
// pack, then compare that whole tail with a case. On ties avoid surplus.
export function cupPurchasePlan(n) {
  const size = caseSize * packSize
  let cases = Math.floor(n / size)
  const tail = n % size
  let packs = Math.floor(tail / packSize),
    loose = tail % packSize
  if (loose * unitCost > packCost) {
    packs++
    loose = 0
  }
  if (packs * packCost + loose * unitCost > caseCost) {
    cases++
    packs = loose = 0
  }
  const spare = cases * size + packs * packSize + loose - n
  const cents = cases * caseCost + packs * packCost + loose * unitCost
  return { cases, packs, loose, spare, cents }
}
export function needsCupCase(s) {
  if (s.cupDock?.packs || s.money < caseCost / 100 || !s.book.queue.length)
    return false
  return cupPurchasePlan(cupGap(s)).cases > 0
}
