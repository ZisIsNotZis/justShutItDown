import { doseDistanceHint, outletZ } from './counter-dose.js'
import { milkSugarBlock } from './paired-dose.js'
import { fruitHint } from './lot-plan.js'
import { idleWipe, wipeTargets, wipeTicks } from './wipe-targets.js'
import { morningMilk } from './opening-milk.js'
import { prepDemand } from './prep-screen.js'
import { selectPearls } from './pearl-source.js'
import { keepInShop } from './stance.js'
import { cellIndex } from './motion-grid.js'
import { potJob, potCall } from './staff-pot.js'
import { dryJob } from './staff-dry.js'
import { scrapPad, spoiled } from './scrap-run.js'
import { coolingTrip, deliverBucket, reviewCooling } from './staff-cooling.js'
import { filmSeconds } from './film.js'
import { feedName, feedBlock, pressSeconds } from './lid-feed.js'
import { mopCapacity, puddleX } from './runoff.js'
import { iceStop } from './counter-ice.js'
import { earlyHandoff, handoffOrder, handoffDeadline, urgentDelivery } from './rush-bag.js'
import {
  caseCost as bagCost,
  shouldOrderBags,
  readyBags,
  looseBagCost,
  bagsLeft,
  sleeveSize,
} from './bag-stock.js'
import { linerCost, linerTicket, nextBagBay } from './cold-liner.js'
import { storedAt } from './ice-batches.js'
import { slushLabel, cubeLife } from './cup-ice.js'
import { caseBalance } from './case-budget.js'
import { caseCost as cupCost, canFetchPack, needsCupCase } from './cup-stock.js'
import { sliceX } from './citrus-prep.js'
import { dockPoint, binPoint } from './citrus-stock.js'
import { canSeal, packControls } from './bag-seal.js'
import { strawStock, strawOrder, strawStations } from './straws.js'
import { confirmPickup } from './station-walk.js'
import { milkSlots, nextCarton, openedLife } from './milk-lots.js'
import { canDrainMilk, milkWaitHint, milkRun, cartonVolume } from './milk-stock.js'
import { openingBlock, openingLitres, openingJob } from './opening-tea.js'
import { redJob, redAlert } from './staff-red.js'
import { teaJob, teaStops, teaAlert } from './staff-tea.js'
import { pocketActions, occupant } from './bag-pocket.js'
import { blackStage } from './black-pot-state.js'
import { weightText, scaleMilk } from './bag-scale.js'
import { solidFraction } from './cup-ice.js'
import {
  reachClearance,
  doseLane,
  carryPose,
  carryClearance,
  supplyReach,
} from './staff-space.js'
import { standPoint } from './blender.js'
import { syrupExpired } from './syrup.js'
import { tipMissing, checkTipDuty } from './sugar-tip.js'
import { scaleError } from './jug-meter.js'
import { rackFull, rackLimit, bundleSize } from './cardboard.js'
import { transferTime } from './receiver-motion.js'
import { crates } from './supply.js'
import { bottleSlot, rackX } from './bottle-motion.js'
import { fruitWaste, fill, binLimit, rindWarning, lastLiner, resumeCleanup } from './waste.js'
import {
  citrusJob,
  basketJob,
  prepJob,
  melonPurchase,
  carryFruit,
  needsPeelRun,
} from './staff-fruit.js'
import { storedPortions, cutBlocked, trayOut } from './melon.js'
import { allHands, toolOut } from './hands.js'
import { bucketHeld, binSize } from './ice.js'
import { bays, flagged, replacePocket, reheatPocket } from './packing.js'
import {
  iceDelay,
  bagTarget,
  foldsNeeded,
  bulk,
  pickupRisk,
  cartonRisk,
  milkRisk,
  checkSeconds,
  checkAt,
  schedule,
  coolsBeforeCheck,
} from './pickup.js'
import {
  carryStep,
  standby,
  sidestep,
  waypoint,
  yieldStep,
  workerFootprint,
  receivingClear,
} from './aisle.js'
import { locked } from './press.js'
import { shakerPads, feedStation } from './shaker.js'
import { post } from './day.js'
import { pads } from './prep.js'
import { miniOrderPoint, stationPoint, unavailable, finishPoint, spareBench, fruitDocked } from './layout.js'
import { cupExpired, teaExpired, lastCall, scoopExpired, fruitExpired } from './freshness.js'
import {
  recipe,
  rear,
  restTime,
  itemFor,
  ingredientError,
  errorFor,
  warmth,
  warmSeconds,
  hotEnough,
  atTemperature,
  heating,
  wings,
  iceNeeded,
  stratified,
  volume,
  foamLeft,
} from './drinks.js'

export const wage = 24
const strideLength = 0.155
import {
  warmPortion,
  portionPlan,
  learnedPortion,
  missingPortion,
  portionBlock,
} from './staff-pearls.js'
const row = [8, 9, 10, 11, 12]
const left = [3, 4, 5, 6, 7]
import {
  assignments,
  recordOutput,
  previousJob,
  rehireHint,
  dutyText,
  relayAssignment,
} from './roster.js'
export { assignments }
const leftNear = [...left, 2]
const rightNear = [2, ...row]
function leftRow(w) {
  return w.assignment === 1 || w.assignment === 2
}
const relay = [...left, ...shakerPads]
const relayNear = [2, ...relay]
const bridges = (w) => w.assignment === relayAssignment
function pickupRow(s, w) {
  const regular = assignedRow(w)
  const extra = w.benchDuty && spareBench(s)
  return extra ? regular.concat(extra) : regular
}
function assignedRow(w) {
  if (bridges(w)) return w.nearTap ? relayNear : relay
  if (leftRow(w)) return w.nearTap ? leftNear : left
  return w.nearTap ? rightNear : row
}
export function assign(s, stand = false) {
  const w = s.staff
  if (!w) return '先请店员'
  if (stand && s.blender?.stand) {
    w.collectStand = !w.collectStand
    return w.collectStand
      ? '阿满：接杯架亮绿灯我就去，原来那排也归我。'
      : '阿满：架上的你拿，我接原来那排。'
  }
  w.assignment = ((w.assignment ?? 0) + 1) % assignments.length
  if (bridges(w)) {
    if (s.shaker?.feed)
      return w.nearTap
        ? '阿满：绿垫落单我手扣，凑成对就送双头。左排照接。'
        : '阿满：左排我接，压盖机两边我来收。右排前三格留给你。'
    w.assignment = 0
  }
  if (w.assignment === 3 && w.collectStand)
    return '阿满：右排双手。另一杯搁封杯机旁边，我从架子过来顺手拿。'
  return '阿满：下趟接' + assignments[w.assignment] + '。'
}
export function hire(s, repeat = false, selected) {
  const prior = repeat && previousJob(s, 'staff', selected)
  if (repeat && selected !== undefined && !prior) return '这张班单已不在，重新选分工'
  if (prior && s.staff) return '阿满已经在班上了'
  if (s.staff) {
    s.staff.active = !s.staff.active
    return s.staff.active
      ? '阿满：' + assignments[s.staff.assignment ?? 0] + '交给我。'
      : '阿满：手里的做完我就停。'
  }
  if (s.money < wage) return '一班 ¥' + wage + '，现金不够'
  post(s, '工资', -wage * 100)
  s.staff = employee(s, 3.87)
  if (prior) {
    Object.assign(s.staff, prior.plan, { hiredFrom: prior.day, ...(prior.ticket ? {fromOutput:true} : {}) })
    return '阿满：照第 ' + prior.day + ' 天，' + dutyText('staff', prior.plan) + '。'
  }
  return '阿满：配好底料贴好签，放右排。我来收尾。'
}
function employee(s, x) {
  return {
    x,
    z: 2.26,
    back: false,
    hands: [null, null],
    dirty: [false, false],
    active: true,
    served: 0,
    walked: 0,
    task: '候单',
    progress: 0,
    next: s.time + 0.1,
  }
}
export function hirePrepper(s, repeat = false, selected) {
  const prior = repeat && previousJob(s, 'prepper', selected)
  if (repeat && selected !== undefined && !prior) return '这张班单已不在，重新选分工'
  if (prior && s.prepper) return '小禾已经在班上了'
  if (s.prepper) {
    s.prepper.active = !s.prepper.active
    if (!s.prepper.active) delete s.prepper.redOrder
    return s.prepper.active ? '小禾：我回瓜台了。' : '小禾：手上的放好就停。'
  }
  if (s.money < wage) return '备料员一班 ¥' + wage + '，现金不够'
  post(s, '工资', -wage * 100)
  s.prepper = {
    ...employee(s, -3.93),
    fruitPrep: true,
    fruitRunner: !!s.staff?.fruitRunner,
  }
  if (s.staff) {
    s.staff.fruitPrep = false
    s.staff.fruitRunner = false
  }
  if (prior) {
    s.prepper.fruitPrep = false
    Object.assign(s.prepper, prior.plan, { hiredFrom: prior.day, ...(prior.ticket ? {fromOutput:true} : {}) })
    return '小禾：照第 ' + prior.day + ' 天，' + dutyText('prepper', s.prepper) + '。'
  }
  return '小禾：瓜台归我。送不送瓜，看接瓜盒下面的牌子。'
}
export function staffHint(s, selected) {
  const w = s.staff
  if (!w)
    return (
      '雇阿满 ¥' +
      wage +
      ' / 当班 · 左键右排接杯，加冰封杯出餐' +
      rehireHint(s, 'staff', selected)
    )
  return (
    '阿满 · ' +
    assignments[w.assignment ?? 0] +
    (w.collectStand ? '兼接杯架' : '') +
    (w.nearTap ? (bridges(w) ? ' · 绿垫单杯手扣' : '兼接阀右垫') : '') +
    (w.benchDuty ? '兼接空台' : '') +
    ' · ' +
    (w.redTap ? '接红茶 · ' : '') +
    (w.portionDuty ? '补珍珠 · ' : '') +
    (w.openCartons ? '开奶换糖 · ' : w.dairy ? '奶糖我加 · ' : '') +
    (w.clearCups ? '收废杯 · ' : '') +
    (w.coldDuty ? '备冰袋 · ' : '') +
    (w.rushDuty ? '临期先递 · ' : '') +
    (w.fixIce && w.bagging && w.dairy && s.milkLesson ? '查漏奶 · ' : '') +
    (w.fixIce && w.bagging ? (w.portionDuty ? '查冰和珍珠 · ' : '查漏冰 · ') : '') +
    w.task +
    ' · 直交 ' +
    w.served +
    ' 杯 · 装袋 ' +
    (w.packed ?? 0) +
    ' 杯 · ' +
    (w.fruitPrep || w.fruitLoaded
      ? '上板 ' + (w.fruitLoaded ?? 0) + ' 颗 · '
      : '') +
    (w.fruitRunner || w.fruitMoved
      ? '补瓜 ' + (w.fruitMoved ?? 0) + ' 份 · '
      : '') +
    (w.filmLoads ? '换膜 ' + w.filmLoads + ' 卷 · ' : '') +
    (w.sleeves ? '补袋 ' + w.sleeves + ' 摞 · ' : '') +
    (w.refills ? '补冰 ' + w.iceMoved + ' 份 · ' : '') +
    (w.active ? '点击暂停接杯' : '点击恢复')
  )
}
export function toggleDairy(s, auto = false) {
  const w = s.staff
  if (!w) return '先请店员'
  w.dairy = !w.dairy || auto !== !!w.openCartons
  w.openCartons = w.dairy && auto
  if (w.openCartons) return '阿满：开奶换糖我来。备料屏上有糖单，开早我装嘴。加急你叫，到货我拿白瓶换。'
  return w.dairy
    ? '阿满：奶和糖我来，你记得开奶、换糖瓶。'
    : '阿满：手里这杯做完，下趟你加奶糖。'
}
export function togglePacking(s, early = false) {
  const w = s.staff
  if (!w) return '先请店员'
  w.bagging = !w.bagging || !!w.earlyBag !== early
  w.earlyBag = w.bagging && early
  if (w.earlyBag) return '阿满：左排双手接西瓜团单，我先在窗口放好袋。'
  return w.bagging ? '阿满：外卖、预订和团单我来装。' : '阿满：下趟不装袋。'
}
export function toggleRefill(s, forecast = false) {
  const w = s.staff
  if (!w) return '先请店员'
  w.refill = !w.refill || !!w.forecastIce !== forecast
  w.forecastIce = w.refill && forecast
  if (w.forecastIce) return '阿满：我看签提冰。台上设了定量，我扣掉再提。'
  return w.refill
    ? '阿满：冰盒空了，三杯起我顺路提桶。'
    : '阿满：冰盒空了我去后门逐杯加。'
}
export function toggleFruit(s) {
  const w = s.prepper ?? s.staff
  if (!w) return '先请店员'
  w.fruitRunner = !w.fruitRunner
  if (s.prepper)
    return w.fruitRunner ? '小禾：切完我来送。' : '小禾：下一盒你自己端。'
  return w.fruitRunner
    ? '阿满：先接杯，空下来我送瓜。'
    : '阿满：这趟跑完，接瓜盒归你。'
}
function needsIce(s, c) {
  if (!c || c.ice || c.lid) return false
  const o = orderFor(s, c)
  return !!o && itemFor(o, c.label.n).ice
}
// Count portions on visible tickets and cups. Recount before each step
// so a handoff or a filled cup can cancel the trip before the scoop.
function stockIce(s, w, carrying = false, cup) {
  // A running continuous maker covers the queue. A finite run promises
  // only its remaining drops; completed runs can still need a final trip.
  const planned = s.maker?.on && !iceStop(s) ? (s.maker.left ?? Infinity) : 0
  const coordinated = planned > 0 || s.maker?.left === 0
  if (
    !w.refill ||
    !w.forecastIce ||
    w.dirty[0] ||
    (coordinated ? binSize - s.ice.bin - planned < 4 : s.ice.bin > 2) ||
    s.ice.wash ||
    unavailable(s, '加冰') ||
    (!carrying && (s.ice.reserve < 4 || bucketHeld(s)))
  )
    return
  let heldIce = 0
  for (const c of allHands(s)) {
    if (c?.tool !== '冰斗') continue
    heldIce += c.iceAt
      ? c.iceAt.filter((at, i) => at != null && solidFraction(c, i, s.time) > 0)
          .length
      : c.count
  }
  const tickets = new Set()
  let demand = 0
  function count(l, loaded = 0) {
    if (!l?.ice || l.void) return
    const key = l.id + '/' + l.n
    if (tickets.has(key)) return
    const o = s.book.queue.find((o) => o.id === l.id && o.due > s.time)
    const line = o && itemFor(o, l.n)
    if (!line?.ice || line.done) return
    tickets.add(key)
    demand += Math.max(0, iceNeeded(line) - loaded)
  }
  if (cup) count(cup.label, Number(cup.ice || 0))
  // A cup already on a pad is stronger evidence than a duplicate ticket.
  // A partially iced slush still needs the missing portions.
  for (const c of s.slots)
    if (c?.label && !c.lid && !flagged(s, c)) count(c.label, Number(c.ice || 0))
  let printing = false
  for (const l of s.printer.roll) {
    if (l.at <= s.time) count(l)
    else if (!l.void) printing = true
    if (demand - heldIce - planned >= binSize) break
  }
  const remaining = demand - heldIce - planned
  if (remaining >= binSize) return '制冰机'
  if (!printing && remaining - s.ice.bin >= 4) return '四份冰'
}
function fetchBucket(s, w, c) {
  if (
    !w.active ||
    !w.refill ||
    unavailable(s, '加冰') ||
    s.ice.bin ||
    s.ice.wash ||
    s.ice.reserve < 3 ||
    bucketHeld(s) ||
    !needsIce(s, c)
  )
    return false
  // On a metered run the cup in hand is part of remaining demand.
  // Use the same small scoop as the empty-handed runner near the end.
  if (w.forecastIce && s.maker?.left != null &&
      (s.maker.left === 0 || (s.maker.on && !iceStop(s))))
    return stockIce(s, w, false, c)
  if (w.forecastIce && s.ice.reserve >= 4) {
    const o = orderFor(s, c)
    if (o?.admin && o.drink === 'melon' && !o.items && o.ice) {
      let needed = 1
      for (const label of s.printer.roll)
        if (
          label.id === o.id &&
          label.ice &&
          !label.void &&
          ++needed >= binSize
        )
          return '制冰机'
    }
  }
  let ready = 1
  for (const i of pickupRow(s, w)) {
    if (
      !locked(s, i) &&
      !s.shaker?.jobs[i] &&
      needsIce(s, s.slots[i]) &&
      ++ready >= 3
    )
      return '制冰机'
  }
  return false
}
function packing(w, o) {
  return (
    w.packingOrder === o.id ||
    (w.bagging && (o.riderAt != null || o.pickupAt != null || bulk(o)))
  )
}
// Only start a parallel bag when enough loose cups remain to fill it.
// Full bags still awaiting collection are included in order.left.
function awaitingBag(s, o) {
  const held = allHands(s).filter((c) => c?.cups?.[0]?.label.id === o.id)
  if (!held.length) return false
  if (!bulk(o)) return true
  const target = bagTarget(o)
  if (!held.some((b) => b.cups.length < target)) return false
  let loose = o.left
  for (const bag of [...held, ...Object.values(s.bays)]) {
    if (bag?.cups[0]?.label.id !== o.id) continue
    if (!held.includes(bag) && bag.cups.length < target) return false
    loose -= bag.cups.length
  }
  return loose < target
}
function returnBag(o) {
  return '#' + o.id + ' 那袋放回取餐台，我接着装！'
}
function destination(s, o, player) {
  if (awaitingBag(s, o)) return
  for (const key of Object.keys(bays)) {
    const bag = s.bays[key]
    if (bag?.cups[0]?.label.id === o.id) {
      if (
        !bag.problem &&
        bag.cups.length < bagTarget(o) &&
        !bag.cups.some((c) => flagged(s, c))
      )
        return key
      if (!bulk(o)) return
    }
  }
  const preferred = nextBagBay(s, o)
  if (!player || !preferred || counterRoute(s.staff, preferred, player).step)
    return preferred
  const alternate = preferred === '甲位' ? '乙位' : '甲位'
  if (
    !s.bays[alternate]?.cups.length &&
    !linerTicket(s, s.bays[alternate]) &&
    !linerTicket(s, s.bays[preferred]) &&
    counterRoute(s.staff, alternate, player).step
  )
    return alternate
  return preferred
}
// Project only operations the employee can actually perform. Never
// correct an overpour, an already sealed drink or a broken tea layer.
function additions(c, line) {
  const r = recipe(line)
  return {
    milk: c.milk ? 0 : (r.milk ?? 0),
    sugar: Math.max(0, (line.sugar || 0) - (c.sugar || 0)),
  }
}
const openTask = '开鲜奶'
const bottleTask = '取整糖瓶'
const supplyStations = new Map([
  [openTask, '鲜奶'],
  ...milkSlots.map((id, i) => ['夹第' + (i + 1) + '盒奶', id]),
  [bottleTask, '糖瓶架'],
  ['取白糖瓶', '白糖瓶'],
])
// Only take untouched tea bases. A partial pour belongs to its maker.
// Withdrawal stops new pickups while preserving work already in hand.
function redDose(s, c) {
  if (!c?.label || c.tea || c.mixedTea || c.lid || c.dose) return 0
  const r = recipe(c.label)
  if (!r?.black || r.hot || !(s.staff?.redTap || s.staff?.hands.includes(c))) return 0
  return r.tea
}
function shortage(s, c, o) {
  const ml = redDose(s, c)
  if (ml) {
    const stage = blackStage(s)
    if (stage !== '可接茶') return '红壶' + stage + '，等红茶！'
    if (s.blackPot.ml < ml) return '壶余' + s.blackPot.ml + '，这杯要' + ml + '毫升！'
    if (pickupRisk(s, c, s.blackPot.until, checkAt(s, o))) return '红茶撑不到取件，换壶！'
  }
  const line = itemFor(o, c.label.n)
  const problem = portionBlock(s, c, line)
  if (problem) return problem
  const need = additions(c, line)
  if (need.sugar && tipMissing(s)) return '帮我装回糖嘴！'
  const dry = need.sugar && (!s.syrup.left || syrupExpired(s))
  if (dry && s.staff.openCartons && !s.syrup.full) {
    if (s.syrup.empty && s.syrup.delivery?.at <= s.time) return '取白糖瓶'
    return allHands(s).some((c) => c?.tool === '糖瓶' && c.count)
      ? '帮我装上糖瓶！'
      : '糖瓶架空了，帮我补货！'
  }
  if (need.milk && (!s.kitchen.milk || s.time >= s.kitchen.milkUntil)) {
    if (!s.dairy.shelf.length) return '奶架空了，帮我补奶！'
    if (s.dairy.shelf[0].through < s.day) return '奶架有过期盒，先撤货！'
    const swap = cartonRisk(s, c, packing(s.staff, o))
    if (swap) {
      if (!swap.slot) return swap.message
      if (!s.staff.openCartons || swap.pinned) return '帮我' + swap.message
      return '夹第' + (milkSlots.indexOf(swap.slot) + 1) + '盒奶'
    }
    if (!s.staff.openCartons) return '帮我开盒奶！'
    return dry ? bottleTask : openTask
  }
  if (need.milk && milkRisk(s, c, s.kitchen.milkUntil, packing(s.staff, o)))
    return canDrainMilk(s)
      ? '奶撑不到取件，帮我撤余奶！'
      : '奶撑不到取件，' + milkWaitHint(s)
  if (dry) return s.staff.openCartons ? bottleTask : '帮我换糖瓶！'
}
// A loose cup going into a bag still has a full check ahead of it.
// A reservation handed directly to the customer can skip that check.
function bagRisk(s, c, o) {
  const at = o?.pickupAt != null ? checkAt(s, o) : undefined
  return pickupRisk(s, c, c.until, at)
}
// Load alone cannot distinguish a missing portion from an underpour.
// Validate the whole correction against the drink and the unpaid line.
function repairMilkBlock(s, c) {
  const { milk, milkUntil } = s.kitchen
  if (milk < 130 || !(milkUntil > s.time)) return '先开盒鲜奶再抽杯！'
  return milkRisk(s, { ...c, lid: false }, milkUntil, true)
}
function repairSugarBlock(s, pumps) {
  if (tipMissing(s)) return '帮我装回糖嘴！'
  if (syrupExpired(s) || !s.syrup.left) return '先换糖浆再补糖'
  if (s.syrup.left < pumps) return '糖浆只剩 ' + s.syrup.left + ' 泵，手动分两瓶补'
}
function repairNeeds(c) {
  return {
    sugar: Math.max(0, (c.label.sugar || 0) - (c.sugar || 0)),
    ice: !c.ice && iceNeeded(c.label) === 1,
    milk: !c.milk && scaleMilk(c.label),
    pearls: (c.pearls || 0) < (recipe(c.label).pearls || 0),
  }
}
function inspectPocket(s, id) {
  const w = s.staff
  const target = pocketActions.get(id)
  if (!target || !s.bagScale || !w?.active || !w.fixIce || !w.bagging ||
      w.dirty.some(Boolean) || unavailable(s, '封杯')) return
  const bag = s.bays[target.bay]
  const c = occupant(s, target)
  if (!c?.lid || c.blended || flagged(s, c) || bag.problem) return
  const reading = bag.readings?.find(row => row.held && row.n === c.label.n)
  if (!reading) return
  const r = recipe(c.label)
  if (r.layered || r.blended || r.hot) return
  const projected = { ...c }
  const { ice, milk, pearls, sugar } = repairNeeds(c)
  if (!ice && !milk && !pearls && !sugar) return
  if (sugar) {
    if (!w.dairy || !s.syrup.reader || reading.sugarDelta !== -sugar) return
    projected.sugar = c.label.sugar
  } else if (reading.sugarDelta) return
  if (ice) {
    if (!s.ice.reserve && (!s.ice.bin || unavailable(s, '加冰'))) return
    projected.ice = true
  }
  if (milk) {
    if (!s.milkLesson || !w.dairy) return
    projected.milk = 130
  }
  if (pearls) {
    if (!w.portionDuty || learnedPortion(s, c.label) !== r.pearls) return
    if (c.pearls && c.pearlCatch?.day !== s.day) return
    projected.pearls = r.pearls
  }
  const task = '抽杯补' + [pearls && '珠', milk && '奶', ice && '冰', sugar && '糖'].filter(Boolean).join('、')
  const delta = volume(projected) - volume(c)
  if (Math.abs(reading.target - reading.grams - delta) > r.tolerance) return
  const o = orderFor(s, projected)
  if (!o || !packing(w, o)) return
  if (sugar) {
    const problem = repairSugarBlock(s, sugar)
    if (problem) return { problem }
  }
  if (milk) {
    const problem = repairMilkBlock(s, c)
    if (problem) return { problem }
  }
  if (pearls) {
    const plan = portionPlan(s, { ...c, lid: false }, c.label)
    if (!plan.source) return { problem: plan.problem }
  }
  return { task, cup: c }
}
export function repairPlan(s, id) {
  const plan = inspectPocket(s, id)
  if (plan?.task) return plan
}
export function iceRepair(s, id) {
  const plan = repairPlan(s, id)
  if (plan?.task === '抽杯补冰') return plan.cup
}
function onHeater(s, c) {
  return s.wings && wings.some((i) => s.slots[i] === c) && heating(c, s.time)
}
function heatDelay(s, o, c) {
  if ((o?.pickupAt == null && o?.riderAt == null) || !onHeater(s, c)) return 0
  // Budget the open cup's cooling window through bag check. Sealing
  // then provides headroom for the walk and a busy packing station.
  const ready = checkAt(s, o)
  return Math.max(0, Math.floor(ready - s.time - warmSeconds(c, s.time)) + 1)
}
function orderFor(s, c, staging = false) {
  if (recipe(c?.label)?.hot) {
    if (!hotEnough(c, s.time)) return
    // A handoff away from the heater is intentional. On a wing leave
    // the cup charging until green so the walk doesn't use up its heat.
    if (onHeater(s, c) && !atTemperature(c, s.time)) return
  } else if (warmth(c, s.time) > 0) return
  if (!c?.label || c.label.void || c.stale || c.tainted || cupExpired(s, c))
    return
  const o = s.book.queue.find((o) => o.id === c.label.id)
  if (!o) return
  if (packing(s.staff, o)) {
    if (bagRisk(s, c, o) || (!staging && heatDelay(s, o, c))) return
    if (!onHeater(s, c) && coolsBeforeCheck(s, c, o, true)) return
  } else if (o.riderAt != null || o.pickupAt > s.time) return
  const line = itemFor(o, c.label.n)
  if (!line || line.done) return
  if (
    !staging &&
    recipe(line).foam &&
    o.pickupAt > s.time + 12 &&
    !s.staff.hands.includes(c)
  )
    return
  if (!staging && !s.staff.hands.includes(c) && iceDelay(s, o, c)) return
  // A blue pad is still an active fill, even inside the guest's tolerance.
  // Once lifted, the pad no longer measures the drink.
  if (s.jug?.scales && !c.lid && !scaleError(s, s.slots.indexOf(c))) return
  const projected = { ...c }
  if (
    s.staff.repairBay &&
    c === s.staff.hands[1] &&
    c.lid &&
    !c.ice &&
    line.ice && (s.staff.repairIce || (!s.staff.repairPearls && !s.staff.repairMilk && !s.staff.repairSugar))
  )
    projected.ice = true
  if (s.staff.repairSugar && c === s.staff.hands[1] && c.lid) projected.sugar = line.sugar
  if (s.staff.repairMilk && c === s.staff.hands[1] && c.lid && !c.milk && scaleMilk(line))
    projected.milk = 130
  if (s.staff.repairPearls && c === s.staff.hands[1] && c.lid)
    projected.pearls = recipe(line).pearls
  if (!c.lid) {
    const red = redDose(s, c)
    if (red) {
      projected.black = true
      projected.tea = red
    }
    if (missingPortion(s, c, line)) projected.pearls = recipe(line).pearls
    if (line.ice && !projected.ice) projected.ice = true
    if (!recipe(line).layered && (s.staff.dairy || s.staff.hands.includes(c))) {
      const need = additions(c, line)
      if (need.milk) projected.milk = recipe(line).milk
      if (need.sugar) projected.sugar = line.sugar
    }
  }
  if (c.slushUntil != null && c.slushUntil <= s.time) return
  if (volume(projected) > 500 || ingredientError(projected, line)) return
  if (recipe(line).layered && !stratified(c)) return
  return o
}
// Only trained pearl portions can be completed after the jar empties.
function standProblem(s, c, line) {
  const n = missingPortion(s, c, line)
  if (!n) return ingredientError(c, line)
  const full = { ...c, pearls: recipe(line).pearls }
  return ingredientError(full, line) ||
    (volume(full) > 500 ? '珍珠加不下！' : portionBlock(s, c, line))
}
export function standOrder(s, player) {
  const w = s.staff,
    c = s.blender?.cup
  if (
    !w?.active ||
    !w.collectStand ||
    w.dirty[1] ||
    !c?.blended ||
    s.blender.flow
  )
    return
  const o = orderFor(s, c)
  if (!o || standProblem(s, c, itemFor(o, c.label.n))) return
  if (packing(w, o) && !destination(s, o, player)) return
  return o
}
// Opening a carton takes a free hand. If both cups can share the next
// carton and the same bag, open it before picking up either one.
function openForPair(s, w, pad, excluded, player) {
  if (
    w.assignment !== 3 ||
    !w.openCartons ||
    w.collection ||
    w.dirty.some(Boolean) ||
    unavailable(s, '鲜奶')
  )
    return false
  const c = s.slots[pad]
  const o = orderFor(s, c)
  if (
    !o ||
    !bulk(o) ||
    !packing(w, o) ||
    recipe(c.label).hot ||
    missingPortion(s, c, itemFor(o, c.label.n)) ||
    shortage(s, c, o) !== openTask
  )
    return false
  const key = destination(s, o, player)
  if (!key || !s.bays[key] || s.bays[key].cups.length + 2 > bagTarget(o))
    return false
  const pack = nextCarton(s.dairy.shelf)
  const until = s.time + openedLife(pack)
  const need = additions(c, itemFor(o, c.label.n))
  return pickupRow(s, w).some((i) => {
    if (i === pad || excluded.has(i) || locked(s, i) || s.shaker?.jobs[i])
      return false
    const other = s.slots[i]
    if (
      orderFor(s, other) !== o ||
      recipe(other.label).hot ||
      missingPortion(s, other, itemFor(o, other.label.n)) ||
      shortage(s, other, o) !== openTask
    )
      return false
    const next = additions(other, itemFor(o, other.label.n))
    return (
      need.sugar + next.sugar <= s.syrup.left &&
      need.milk + next.milk <= cartonVolume(pack) &&
      Math.min(until, pickupDeadline(s, c, o), pickupDeadline(s, other, o)) >
        Math.max(s.time + 16, checkAt(s, o))
    )
  })
}
// A scheduled handoff is a prediction, never a free bag. Check both bags
// again each step, including remakes and inspections that can hold a bay.
function pendingRelease(s, o) {
  if (!bulk(o) || awaitingBag(s, o) || (!s.opener?.left && !bagsLeft(s))) return
  const jobs = schedule(s).filter((job) => job.order === o)
  if (jobs.length !== Object.keys(bays).length) return
  for (const { key, at } of jobs) {
    if (
      at >= o.due ||
      !s.bays[key].cups.every((item) => {
        const ticket = itemFor(o, item.label?.n)
        return (
          item.label?.id === o.id &&
          ticket &&
          !ticket.done &&
          item.lid &&
          !flagged(s, item) &&
          item.until > at &&
          !errorFor(item, ticket, at)
        )
      })
    )
      return
  }
  return jobs
}
// Only spend otherwise idle time on an open cup. These are look-ahead
// windows in shop seconds, not timers that change the actual gestures.
function canStartBeforePickup(s, c, o, jobs) {
  if (c.lid) return false
  const line = itemFor(o, c.label.n)
  const r = recipe(line)
  if (r.hot || r.layered || r.blended || r.foam || r.icePortions) return false
  if (!jobs) return false
  const need = additions(c, line)
  const budget =
    checkSeconds +
    (need.milk ? 3 : 0) +
    (need.sugar ? 1 : 0) +
    (line.ice && !c.ice ? 1 : 0)
  if (jobs[0].at > s.time + budget) return false
  const safeUntil = checkAt(s, o, null, jobs) + budget
  if (pickupDeadline(s, c, o) <= safeUntil) return false
  if (!need.milk) return true
  if (!s.kitchen.milk && !s.dairy.shelf.length) return false
  const milkUntil = s.kitchen.milk
    ? s.kitchen.milkUntil
    : s.time + openedLife(nextCarton(s.dairy.shelf))
  return milkUntil > safeUntil
}
function finish(s, w, cup, player) {
  const o = orderFor(s, cup)
  if (!o) {
    const pad = row.find((i) => !s.slots[i])
    return pad == null ? ['右排腾一格！', null] : ['退回废杯', pad]
  }
  const line = itemFor(o, cup.label.n)
  // The other player may have taken the last scoop during the walk.
  // Check again before wasting a lid. Reuse the normal shortage handoff.
  const deficit = w.repairPearls && cup.lid
    ? recipe(line).pearls - (cup.pearls || 0)
    : 0
  const needsSugar = w.repairSugar && cup.lid && repairNeeds(cup).sugar
  const needsMilk = w.repairMilk && cup.lid && !cup.milk
  const needsIce = w.repairBay && cup.lid && line.ice && !cup.ice
  const missing =
    (needsSugar && repairSugarBlock(s, needsSugar)) ||
    (needsMilk && repairMilkBlock(s, cup)) ||
    (deficit > 0 && selectPearls(s, cup, deficit, true).problem) ||
    (needsIce && !s.ice.reserve && (!s.ice.bin || unavailable(s, '加冰')) && '没冰了！') ||
    shortage(s, cup, o)
  if (!missing && w.repairBay && cup.lid && (needsSugar || needsMilk || deficit > 0 || needsIce))
    return ['揭盖', '封杯']
  if (missing) {
    const station = supplyStations.get(missing)
    const empty = w.hands.indexOf(null)
    if (station && empty >= 0) return [missing, station, empty]
    const free = pickupRow(s, w).find((i) => !s.slots[i] && !locked(s, i))
    if (!station) return [missing, free ?? null]
    const work = milkSlots.includes(station) ? '夹奶' : missing === openTask ? '开奶' : '换糖'
    return [free == null ? '腾一格' + work + '！' : '腾手' + work, free ?? null]
  }
  if (redDose(s, cup)) return ['接红茶', '接红茶']
  if (missingPortion(s, cup, line))
    return ['舀珍珠', portionPlan(s, cup, line).source]
  const need = additions(cup, line)
  if (need.milk) return ['加奶', '鲜奶']
  if (need.sugar)
    return s.syrup.reader ? ['读签补糖', '读签头'] : ['压糖', '糖泵']
  if (line.ice && !cup.ice)
    return s.ice.bin && !unavailable(s, '加冰')
      ? ['加冰', '加冰']
      : s.ice.reserve
        ? ['去后门加冰', '制冰机']
        : s.ice.bin
          ? ['加冰', '加冰']
          : ['没冰了！', null]
  if (!cup.lid) {
    // A lone green-pad handoff can be capped on the way to pickup.
    // Once a second cup is actually in hand, use the two heads together.
    const solo =
      bridges(w) &&
      w.nearTap &&
      w.tapSolo != null &&
      w.hands[w.tapSolo] === cup &&
      !w.hands[1 - w.tapSolo]?.label
    let station = solo ? null : feedStation(s, cup)
    const feed = s.shaker?.feed
    if (
      bridges(w) &&
      station === 11 &&
      feed.film?.[11] &&
      feed.film[12] &&
      feed[12] > feed[11] &&
      !s.slots[12]
    )
      station = 12
    if (
      station != null &&
      !w.repairBay &&
      w.active &&
      !leftRow(w) &&
      (bridges(w)
        ? !recipe(line).hot && pickupDeadline(s, cup, o) > s.time + 6
        : !w.packingOrder &&
          row.some((i) => !s.shaker.jobs[i] && orderFor(s, s.slots[i])))
    )
      return ['上压盖机', station]
    return ['封杯', '封杯']
  }
  if (
    recipe(line).foam
      ? !foamLeft(cup, s.time)
      : cup.milk &&
        !recipe(line).hot &&
        !recipe(line).layered &&
        !(cup.shakes >= 4)
  ) {
    // Only unload beside the clamp when there is another cup to collect.
    // Crossing the shop with a single cup would cost more than hand mixing.
    if (
      s.shaker &&
      !w.repairBay &&
      !leftRow(w) &&
      w.active &&
      row.some((i) => !s.shaker.jobs[i] && orderFor(s, s.slots[i]))
    ) {
      const free = shakerPads.find(
        (i) => !s.slots[i] && Math.hypot(w.x - pads[i][0], w.z - 1.12) < 0.35,
      )
      if (free != null) return ['上摇茶机', free]
    }
    return ['摇茶', '摇匀']
  }
  if (w.packingOrder === o.id) {
    if (!w.repairBay && urgentDelivery(s, cup)) return ['出餐', '出餐']
    const original = s.bays[w.repairBay]
    const key =
      original &&
      (!original.cups.length || original.cups[0].label.id === o.id) &&
      !original.problem &&
      original.cups.length < bagTarget(o) &&
      !original.cups.some((c) => flagged(s, c))
        ? w.repairBay
        : destination(s, o, player)
    if (!key) {
      // Finish the walk to the bag rack if inspection ends within a stroke.
      // No stock is taken until a real destination becomes available.
      const jobs = pendingRelease(s, o)
      if (jobs && jobs[0].at <= s.time + 0.3 && !s.opener?.left &&
          w.hands.includes(null) && pickupDeadline(s,cup,o) > checkAt(s,o,null,jobs))
        return ['等核袋', '打包袋']
      const pad = pickupRow(s, w).find((i) => !s.slots[i] && !locked(s, i))
      if (pad != null) return ['退回待装杯', pad]
      return [awaitingBag(s, o) ? returnBag(o) : '接杯排腾一格！', null]
    }
    if (s.bays[key] || s.opener?.left) return ['装袋', key]
    return bagsLeft(s) ? ['取袋', '打包袋'] : ['等补袋', null]
  }
  return ['出餐', '出餐']
}
// Group matching operations so the two hands share the walk, but each
// pickup, serving of ice, lid and handoff still takes its own action.
function rank(s, [task, id]) {
  if (unavailable(s, id)) return 4
  if (task === '接红茶') return -3
  if (task === '加奶') return -2
  if (task === '上压盖机' && bridges(s.staff)) return 0.5
  if (id === '糖泵' || id === '读签头') return -1
  if (id === null) return 5
  if (task === '退回废杯') return 3
  if (id === '出餐' || task === '装袋') return 2
  if (task === '封杯') return 1
  return 0
}
function pickupDeadline(s, c, o) {
  return Math.min(
    o.due,
    onHeater(s, c) ? (c.until ?? Infinity) : handoffDeadline(s, c),
    c.slushUntil ?? Infinity,
  )
}
function byFreshness(s, pads) {
  return [...pads].sort((i, j) => {
    const a = s.slots[i],
      b = s.slots[j]
    return (
      (a?.until ?? Infinity) - (b?.until ?? Infinity) ||
      (a?.label?.n ?? Infinity) - (b?.label?.n ?? Infinity)
    )
  })
}
// Estimate a two-cup trip in the same 10 Hz steps as staffStep. An open
// cup cools twice as fast as a sealed one. Re-evaluate while walking so a
// delay on the way to the second pad can still trigger a direct handoff.
function warmPairFits(s, w, held, candidate, pad, bay) {
  const cups = [held, candidate]
  if (!cups.some((c) => recipe(c.label).hot)) return true
  let { x, z } = w
  let ticks = 0
  function visit(nx, nz, actions = 1) {
    ticks += Math.ceil(Math.hypot(nx - x, nz - z) / strideLength) + actions * 3
    x = nx
    z = nz
  }
  visit(pads[pad][0], pads[pad][1] > 2 ? 2.24 : 1.12)
  if (w.task === '再接一杯' && w.target === pad) ticks -= w.progress
  const lift = ticks
  if (cups.some((c) => !c.ice && c.label.ice)) {
    if (!s.ice.bin || unavailable(s, '加冰')) return false
    const [ix, iz] = goal(s, w, '加冰')
    visit(ix, iz)
  }
  if (unavailable(s, '封杯')) return false
  const seal = finishPoint(s, '封杯')
  visit(seal.x, seal.back ? 2.24 : 1.12, candidate.lid ? 1 : 2)
  const sealed = ticks
  if (bay) visit(bays[bay], 1.12, 2)
  else visit(finishPoint(s, '出餐').x, 1.12, 2)
  for (const c of cups) {
    if (!recipe(c.label).hot) continue
    const heated = c === candidate && onHeater(s, c) ? lift : 0
    const open = c.lid ? 0 : sealed - heated
    const remaining = warmSeconds(c, s.time) * (c.lid ? 1 : 2)
    if (remaining <= (ticks - heated + open) / 10 + (bay ? checkSeconds : 0))
      return false
  }
  return true
}
// After leaving the right counter, finish the batch before taking new work.
// Otherwise a shortage can cause the worker to set down and reclaim a cup forever.
function secondPickup(s, w, b, excluded, player, preview = false) {
  if (w.collection) return
  const right = w.assignment === 3 || bridges(w)
  if (right) {
    if (
      !preview &&
      w.task !== '接杯' &&
      w.task !== '再接一杯' &&
      w.task !== '等联动泵'
    )
      return
  } else if (w.assignment !== 2 || w.x >= 0 || !b.fruit) return
  // Don't hold a finished cup waiting for a second one. For a clear
  // counter direct delivery lets the next pair start sooner.
  if (
    b.lid &&
    (!right ||
      !b.label ||
      recipe(b.label)?.hot ||
      errorFor(b, b.label, s.time) ||
      (!w.packingOrder && !row.slice(0, 3).some((i) => s.slots[i])))
  )
    return
  const o = orderFor(s, b)
  if (!o || shortage(s, b, o) || missingPortion(s, b, itemFor(o, b.label.n)))
    return
  const needsBag = preview ? packing(w, o) : w.packingOrder != null
  const key = needsBag ? destination(s, o, player) : null
  if (needsBag) {
    if (!key) return
    // An open pair can free a hand at the press before either cup needs
    // a bag. Re-check both the press and the bag when the worker arrives.
    const canStagePair =
      bridges(w) &&
      !b.lid &&
      !recipe(b.label).hot &&
      pickupDeadline(s, b, o) > s.time + 6 &&
      feedStation(s, { ...b, ice: iceNeeded(b.label) }) != null
    if (!s.bays[key] && !s.opener?.left && !canStagePair) return
    if (
      right &&
      (s.bays[key]?.cups.length ?? 0) + 2 > bagTarget(o) &&
      !(canStagePair && bulk(o) && o.left > 4)
    )
      return
  }
  const need = additions(b, itemFor(o, b.label.n))
  let other,
    due = Infinity
  for (const i of byFreshness(s, pickupRow(s, w))) {
    if (excluded.has(i) || locked(s, i)) continue
    const c = s.slots[i]
    const clamp = s.shaker?.jobs[i]
    // Walk toward a finishing clamp. The reach cannot start before release.
    const nearRelease =
      bridges(w) &&
      b.lid &&
      clamp?.press &&
      clamp.start + (clamp.film ? filmSeconds : pressSeconds) - s.time < 0.45
    if (clamp && !nearRelease) continue
    if (!c || (!right && !c.fruit)) continue
    if (
      bridges(w) &&
      (shakerPads.includes(i) !== (w.tapSolo == null && w.x > 0) ||
        c.label?.id !== o.id)
    )
      continue
    if (
      b.lid &&
      ((!c.lid && !nearRelease) ||
        c.label?.id !== o.id ||
        recipe(c.label)?.hot ||
        errorFor(c, c.label, s.time) ||
        pickupDeadline(s, b, o) - s.time < 6 ||
        pickupDeadline(s, c, o) - s.time < 6)
    )
      continue
    const order = orderFor(s, c)
    if (
      !order ||
      shortage(s, c, order) ||
      redDose(s, b) + redDose(s, c) > (s.blackPot?.ml || 0) ||
      missingPortion(s, c, itemFor(order, c.label.n))
    )
      continue
    if (right) {
      const next = additions(c, itemFor(order, c.label.n))
      if (!!(need.milk || need.sugar) !== !!(next.milk || next.sugar)) continue
      if (
        need.milk + next.milk > s.kitchen.milk ||
        need.sugar + next.sugar > s.syrup.left
      )
        continue
    }
    if (!warmPairFits(s, w, b, c, i, key)) continue
    if (order === o) return i
    if (
      right &&
      !needsBag &&
      !packing(w, order) &&
      pickupDeadline(s, c, order) < due
    ) {
      other = i
      due = pickupDeadline(s, c, order)
    }
  }
  if (
    other == null &&
    !preview &&
    (bridges(w) || w.assignment === 2) &&
    w.x < 0 &&
    !b.lid &&
    b.label.drink === 'melon' &&
    pickupDeadline(s, b, o) > s.time + 8 &&
    ['lift', 'dose'].includes(s.press?.stage) &&
    !excluded.has(s.press.index) &&
    s.slots[s.press.index]?.label?.id === o.id
  )
    return pendingMelon(s, w, player)
  return other
}
// Pausing orders frees the prepper for a pass along the counter.
// Resolve the next spot again after every stroke, including after reload.
function canCleanShop(s, w) {
  return (
    w.active &&
    w.autoClean &&
    s.phase === 'service' &&
    !s.book.accepting &&
    !s.book.queue.length &&
    !s.open
  )
}
function floorJob(s, w, player) {
  const mop = w.hands[0]?.tool === '拖把' && w.hands[0]
  const back = mop ? ['洗拖把', '拖把', 0] : undefined
  if (!canCleanShop(s, w) || !s.clean.floorTea || mop?.ml >= mopCapacity)
    return back
  const sweep = ['拖地', '地面积茶', 0]
  if (mop) return sweep
  if (
    !w.hands.some(Boolean) &&
    !w.dirty.some(Boolean) &&
    !allHands(s).some((c) => c?.tool === '拖把') &&
    approach(s, w, player, sweep).step
  )
    return ['拿拖把', '拖把', 0]
}
function counterWipe(s, w, player) {
  const carrying = w.hands[0]?.tool === '抹布'
  const putBack = carrying ? ['还抹布', '抹布', 0] : undefined
  if (!canCleanShop(s, w) && !idleWipe(s, w)) return putBack
  if (
    !carrying &&
    (w.hands.some(Boolean) ||
      w.dirty.some(Boolean) ||
      allHands(s).some((c) => c?.tool === '抹布'))
  )
    return
  const a = s.clean
  const spots = wipeTargets(s)
  let best,
    distance = Infinity
  for (const id of spots) {
    if (typeof id === 'number' && (!pads[id] || s.slots[id])) continue
    const job = ['擦台', id, 0]
    const { step, target } = approach(s, w, player, job)
    if (!step) continue
    const d = Math.hypot(target.x - w.x, target.z - w.z)
    if (d < distance) {
      distance = d
      best = job
    }
  }
  if (!best) return putBack
  if (!carrying) return ['拿抹布', '抹布', 0]
  return a.cloth >= 12 ? ['换抹布', '清洗站', 0] : best
}
function cleanup(s, w, player) {
  const paper = w.active && w.recycle
  const take = ['取纸板', '旧纸板', 1]
  if (w.hands[1]?.tool === '纸板捆') return ['送纸板', '收货', 1]
  if (w.hands[0]?.tool === '厨余袋') {
    // One detour per bag. Don't keep a sealed bag waiting for a busy rack.
    if (
      paper &&
      w.target !== '厨余桶' &&
      !w.dirty[1] &&
      s.supply.flats >= bundleSize &&
      approach(s, w, player, take).step
    )
      return take
    return ['送厨余', '厨余桶', 0]
  }
  if (w.hands.some(Boolean)) return
  if (w.dirty.every(Boolean)) return ['洗双手', '清洗站', 0]
  if (w.dirty[1]) return ['洗右手', '清洗站', 1]
  const p = s.prep
  const busy =
    p.board &&
    p.board.cuts >= 2 &&
    w.fruitPrep &&
    !p.cutter?.on &&
    !cutBlocked(s, s.time)
  if (w.active && w.collection) {
    if (w.dirty[0] && !w.collection.bin) return ['洗手', '清洗站', 0]
    if (w.collection.rinds && fill(s.bin) + p.rinds * 2 <= binLimit) {
      if (!busy) return ['清皮', '清果皮', 0]
    } else return ['扎袋', '扎袋', 0]
  }
  if (w.active && w.autoClean && !s.staff?.collection) {
    if (fruitWaste(s.bin) && s.time - s.bin.rindAt >= rindWarning)
      return ['扎袋', '扎袋', 0]
    if (
      (p.rinds >= 4 || (p.rinds && s.time - p.rindAt >= rindWarning)) &&
      !busy &&
      !w.dirty[0]
    )
      return fill(s.bin) + p.rinds * 2 > binLimit
        ? ['扎袋', '扎袋', 0]
        : ['清皮', '清果皮', 0]
    // A dirty hand can also mean the previous liner was just delivered.
    // Don't chase a lone tea packet dropped into its replacement.
    if (fill(s.bin) >= binLimit || (w.dirty[0] && fruitWaste(s.bin)))
      return ['扎袋', '扎袋', 0]
  }
  if (w.dirty[0]) return ['洗手', '清洗站', 0]
  if (
    paper &&
    (rackFull(s) || (!s.book.queue.length && s.supply.flats >= rackLimit - 2))
  )
    return take
}
// One voluntary trip per reservation. Recheck other hands, space and stock
// on the walk out. Once charged, finish bringing the real liner back.
function coldTurn(s, o) {
  // Multiple people can start separate tickets concurrently. For a solo
  // queue, don't start the second liner's melt clock during the first run.
  const earlier = s.book.queue.some(
    (other) =>
      other.pickupAt < o.pickupAt &&
      other.pickupAt != null &&
      slushLabel(other) &&
      other.left,
  )
  if (!earlier) return true
  return [
    ...s.slots,
    ...allHands(s),
    ...s.staff.hands,
    s.blender?.mix,
    s.blender?.cup,
  ].some((c) => c?.label?.id === o.id && !flagged(s, c))
}
function coldOrder(s, w, bag) {
  if (
    !w.active ||
    !w.coldDuty ||
    w.dirty.some(Boolean) ||
    s.ice.reserve < 2 ||
    caseBalance(s) < linerCost + (bag ? 0 : looseBagCost) ||
    allHands(s).some((c) => c?.tool === '打包袋' && !c.cups.length) ||
    !Object.values(s.bays).some((b) => !b) ||
    Object.values(s.bays).some((b) => b && !b.cups.length && !linerTicket(s, b))
  )
    return
  const end = storedAt(s, 'reserve') + cubeLife
  return s.book.queue.find(
    (o) =>
      o.pickupAt != null &&
      Math.max(s.time + 8, o.pickupAt) + checkSeconds < end &&
      o.pickupAt - s.time <= 90 &&
      o.left >= 2 &&
      !o.items &&
      slushLabel(o) &&
      !o.linerBought &&
      coldTurn(s, o) &&
      o.due > s.time + 8 &&
      !Object.values(s.bays).some((b) => b?.cups[0]?.label.id === o.id) &&
      !awaitingBag(s, o),
  )
}
// Set out a real empty bag before crossing to the left row. Recheck the
// pads and window every step, including while carrying the folded bag.
function earlyBay(s, w, player) {
  if (
    !w.earlyBag ||
    !w.bagging ||
    !w.active ||
    (w.assignment !== 2 && !bridges(w)) ||
    w.x < 0 ||
    s.opener?.left ||
    w.dirty.some(Boolean)
  )
    return
  if (allHands(s).some((c) => c?.tool === '打包袋' && !c.cups.length)) return
  for (const o of s.book.queue) {
    if (
      !o.admin ||
      (o.items && !o.noIce) ||
      o.drink !== 'melon' ||
      !bulk(o) ||
      o.left < 2
    )
      continue
    const key = destination(s, o, player)
    if (!key || s.bays[key] || !counterRoute(w, key, player).step) continue
    let n = 0
    for (const i of left) {
      const c = s.slots[i]
      if (c?.label?.id !== o.id || !c.fruit || flagged(s, c)) continue
      if (orderFor(s, c) !== o) {
        const press = s.press
        if (
          !press?.linked ||
          press.stop ||
          press.stage === 'home' ||
          press.index > i ||
          c.lid ||
          c.tea > recipe(o).tea ||
          (c.hits < 4 && c.tea)
        )
          continue
        const line = itemFor(o, c.label.n)
        if (
          !line ||
          ingredientError(
            { ...c, hits: 4, tea: recipe(line).tea, ice: line.ice },
            line,
          )
        )
          continue
      }
      if (++n === 2) return key
    }
  }
}
// A full bag waiting for collection still counts in order.left.
function bagShortfall(s, w) {
  if (!w.active || !s.opener?.restock || w.dirty.some(Boolean)) return 0
  const hands = allHands(s)
  let spare = s.opener.left
  // Reserve only the folds players are actually bringing to the rack.
  for (const item of hands) if (item?.tool === '袋摞') spare += item.count
  return Math.max(0, foldsNeeded(s, w.bagging) - spare)
}
// Keep the operator's choice of consumable on each head. Only use a paid
// spare while cold drinks are outstanding, never buy one on the owner's tab.
function filmRefill(s, w) {
  const feed = s.shaker?.feed
  if (
    !feed?.film ||
    feed.paused ||
    !w.active ||
    leftRow(w) ||
    w.dirty.some(Boolean)
  )
    return
  const head = shakerPads.find((i) => {
    if (!feed.film[i] || feed[i] || s.shaker.jobs[i] || locked(s, i))
      return false
    const c = s.slots[i]
    if (!c) return true
    return (
      c.tea &&
      !c.lid &&
      !recipe(c.label)?.hot &&
      !feedBlock(s, c) &&
      orderFor(s, c)
    )
  })
  if (head == null) return
  const cold = (line) => !line.done && !recipe(line)?.hot
  if (
    s.book.queue.some((o) => o.left && (o.items ? o.items.some(cold) : cold(o)))
  )
    return feedName(head)
}
function nextScrap(s, w, player, h) {
  if (!w.active || !w.clearCups || w.dirty.some(Boolean)) return
  const candidates = s.slots.flatMap((c, i) => (scrapPad(s, i) ? [i] : []))
  const distance = (i) => Math.hypot(w.x - pads[i][0], w.z - pads[i][1])
  candidates.sort((a, b) => distance(a) - distance(b))
  for (const i of candidates) {
    const action = ['取废杯', i, h]
    if (approach(s, w, player, action).step) return { action }
  }
  // With a cup in hand finish this trip. Empty hands can ask for space
  // after checking the other duties instead of silently idling forever.
  if (candidates.length && !w.hands.some(Boolean))
    return { blocked: candidates[0] }
}
function job(s, w, excluded, player) {
  const [a, b] = w.hands
  if (w === s.prepper && a?.portionRun) return portionTrip(s, w, player, a)
  if (a?.tool === '糖嘴') {
    if (!a.washed) return ['送洗糖嘴', '洗糖嘴', 0]
    return w.active && !a.returnTip && (w.openCartons || w.tipJob === '回装') && !w.dirty[0]
      ? ['装净糖嘴', '糖泵', 0]
      : ['退糖嘴', '洗糖嘴', 0]
  }
  if (
    w === s.staff &&
    (w.scrapTrip || w.clearCups) &&
    (a || b) &&
    w.hands.every((c) => !c || spoiled(s, c))
  ) {
    const extra = (!a || !b) && nextScrap(s, w, player, a ? 1 : 0)
    return extra?.action ?? ['倒废杯', '倒掉', a ? 0 : 1]
  }
  if (b?.tool === '卷膜') {
    const target = filmRefill(s, w)
    return target ? ['换卷膜', target, 1] : ['退卷膜', '压盖开关', 1]
  }
  if (
    w === s.staff &&
    (w.collection || a?.tool === '厨余袋' || w.dirty.some(Boolean))
  ) {
    const action = cleanup(s, w, player)
    if (action) return action
  }
  if (a?.tool === '袋摞')
    return !s.opener?.left && bagShortfall(s, w)
      ? ['补袋入架', '撑袋架', 0]
      : ['退袋摞', a.paid ? '收袋' : '整摞袋', 0]
  if (a?.tool === '瓜箱')
    return s.supply.stock || rackFull(s)
      ? ['退瓜箱', '收货', 0]
      : ['瓜箱入筐', '入筐', 0]
  if (w === s.prepper) {
    if (a?.tool === '瓜勺') return ['送洗瓜勺', '清洗站', 0]
    if (a?.tool === '拖把') return floorJob(s, w, player)
    if (a?.tool === '抹布') return counterWipe(s, w, player)
    if (a?.tool === '干珠盒') return dryJob(s, w)
    const red = redJob(s, w)
    if (red) return red
    if (w.liftRefill && !s.brew) {
      const lift = teaJob(s, w)
      if (lift?.[0] === '续桶提篮') return lift
    }
    const opening = (w.startTea || w.liftOpening) && openingJob(s, w)
    if (opening && opening[0] !== '等首桶') return opening
    const cooking = potJob(s, w)
    if (cooking) return cooking
    if (opening) return opening
    const dairy = milkRun(s, w)
    if (dairy) return dairy
    if (w.active && w.morningMilk && w.milkDuty &&
        !w.hands.some(Boolean) && !w.dirty.some(Boolean)) {
      const plan = morningMilk(s, null, w.morningMilk)
      if (plan?.price && !s.dairy.dock.length)
        return [plan.id === '订奶' ? '订大盒奶' : '订小盒奶', plan.id, 0]
      if (!plan || !plan.gap) delete w.morningMilk
      if (plan?.id === '缺款') w.caseHeld = '鲜奶'
    }
    if (a?.tool === '整包杯') {
      // Only collect the second pack while still at receiving. Unload
      // the right hand first so a single remaining pack always stays left.
      if (b?.tool === '整包杯') return ['补空杯', '取杯', 1]
      if (
        w.target === '收杯' &&
        w.active &&
        w.cupDuty &&
        !b &&
        !w.dirty[1] &&
        !unavailable(s, '取杯') &&
        canFetchPack(s)
      )
        return ['搬空杯', '收杯', 1]
      return ['补空杯', '取杯', 0]
    }
    const dry = dryJob(s, w)
    if (dry) return dry
    const basket = basketJob(s, w)
    if (basket) return basket
    // Start delivery before walking to the tea rack if no fruit can
    // reach the first customer. Keep occupied hands and active cuts intact.
    if (!a && !b && !w.dirty[0] && w.melonOrders && !s.supply.stock &&
        !s.supply.spare && !s.melon && !s.prep.board && !s.prep.sink) {
      const order = melonPurchase(s)
      if (order) {
        const trip = ['代订西瓜', order, 0]
        if (approach(s, w, player, trip).step) return trip
      }
    }
    const carryingTea =
      a?.tool === '湿茶包' || a?.tool === '茶包' || a?.tool === '茶盒'
    const action = carryingTea
      ? teaJob(s, w)
      : (cleanup(s, w, player) ?? teaJob(s, w))
    // A full basket can wait for the first pair of melon cups. Once the
    // knife is moving, finish the fruit before walking to the tea station.
    if (
      (action?.[1] === '取茶渣' || action?.[1] === '备桶取渣') &&
      w.active &&
      (w.fruitPrep || w.fruitRunner) &&
      (s.melon < 2 || s.prep.board?.cuts) &&
      s.tea >= 2 * recipe().tea &&
      !teaExpired(s)
    ) {
      const fruit = fruitJob(s, w, player)
      if (fruit?.[1] && approach(s, w, player, fruit).step) return fruit
    }
    if (action) return action
    // Never discard a batch or detach someone else's cup. Replan before
    // each press so a new load cancels the trip, even at the button.
    const jar = s.blender
    if (
      jar?.contact &&
      canCleanShop(s, w) &&
      !a &&
      !b &&
      !w.dirty.some(Boolean) &&
      !jar.cup &&
      !jar.mix &&
      !jar.flow &&
      !jar.sanitizing
    ) {
      const press = [
        jar.until ? '等冲洗' : jar.dirty ? '冲洗空缸' : '启动消毒',
        '冲洗搅拌机',
        0,
      ]
      if (approach(s, w, player, press).step) return press
    }
    const wipe = counterWipe(s, w, player)
    if (jar?.sanitizing && wipe) return wipe
    // Empty-hand contact discards expired fruit. Never do that on an owner's behalf.
    // During service never take a still-usable ladle out from under a rush.
    const dueScoop = w.active && s.phase === 'service' &&
      (w.autoClean || w.fruitPrep) && scoopExpired(s)
    if ((canCleanShop(s, w) || dueScoop) && !a && !b && !w.dirty.some(Boolean) &&
        s.clean.scoop === 'dirty' && !fruitExpired(s) && !unavailable(s, '加瓜')) {
      const lift = ['取瓜勺', '加瓜', 0]
      if (approach(s, w, player, lift).step) return lift
    }
    const wipeJob = wipe ?? floorJob(s, w, player)
    if (wipeJob) return wipeJob
    if (w.active && w.cupDuty && !a && !b && !w.dirty.some(Boolean)) {
      if (w.cupOrders && needsCupCase(s)) {
        if (caseBalance(s) >= cupCost) return ['订空杯', '订杯', 0]
        w.caseHeld = '杯'
      }
      if (!unavailable(s, '取杯') && canFetchPack(s))
        return ['搬空杯', '收杯', 0]
    }
  }
  const bottleHand = w.hands.findIndex((c) => c?.tool === '糖瓶')
  if (bottleHand >= 0) {
    const bottle = w.hands[bottleHand]
    const cup = w.hands[1 - bottleHand]
    const order = orderFor(s, cup)
    if (
      bottle.count &&
      (!s.syrup.left || syrupExpired(s)) &&
      w.openCartons &&
      order &&
      additions(cup, itemFor(order, cup.label.n)).sugar
    )
      return ['换糖瓶', '糖泵', bottleHand]
    if (!bottle.count && !bottle.expired && w.openCartons &&
        s.syrup.delivery?.at <= s.time && !s.syrup.full &&
        (!s.syrup.left || syrupExpired(s)) && order &&
        additions(cup, itemFor(order, cup.label.n)).sugar)
      return ['白瓶换糖', '糖浆交接', bottleHand]
    return [bottle.count ? '退整糖瓶' : '归还空糖瓶', '糖瓶架', bottleHand]
  }
  if (a?.tool === '整瓜') return carryFruit(s, a)
  if (a?.catchTray) {
    if (!a.count || a.dates[0] <= s.time) return ['归还接瓜盒', '接瓜盒', 0]
    return ['补瓜', '加瓜', 0]
  }
  if (a?.tool === '冰桶') {
    // Printed drinks can claim a bucket already on its way to the fruit bin.
    // Keep the cooling request open and retry only after the counter is fed.
    if (a.forFruit && w.active && stockIce(s, w, true))
      return ['补冰', '加冰', 0]
    return deliverBucket(s, w, a)
  }
  const source = !a && b && fetchBucket(s, w, b)
  if (source && approach(s, w, player, ['补冰', '加冰', 0]).step)
    return ['提冰桶', source, 0]
  const bagHand = w.hands.findIndex((c) => c?.tool === '打包袋')
  if (bagHand >= 0) {
    const bag = w.hands[bagHand]
    if (bag.cups.length) {
      // Finish a lift already in progress even if duty is switched off.
      if (handoffOrder(s, bag)) return ['递临期袋', '出餐', bagHand]
      const bay = [w.rushBay, ...Object.keys(bays)].find((k) => k && !s.bays[k])
      return bay ? ['放回问题袋', bay, bagHand] : ['腾个袋位！', null]
    }
    if (bag.coldUntil != null) {
      if (bag.coldUntil <= s.time) return ['回收旧冰袋', '打包袋', bagHand]
      const bay = Object.keys(bays).find(
        (key) => !s.bays[key] && counterRoute(w, key, player).step,
      )
      return bay ? ['放冰袋', bay, bagHand] : ['腾个袋位！', null]
    }
    if (!w.hands[1 - bagHand] && !bag.used && coldOrder(s, w, bag))
      return ['装隔层冰袋', '制冰机', bagHand]
    const o = orderFor(s, w.hands[1 - bagHand])
    const key = o
      ? destination(s, o, player)
      : !w.hands[1 - bagHand] && earlyBay(s, w, player)
    return key && !s.bays[key]
      ? ['放袋', key, bagHand]
      : ['退袋', '打包袋', bagHand]
  }
  if (w.warmPrep && b?.label && !a) {
    const plan = warmPortion(s, b)
    if (plan?.source) return ['舀珍珠', plan.source, 1]
    if (!s.slots[2] && !locked(s, 2)) return ['送回热垫', 2, 1]
    return ['帮我腾阀右热垫！', null]
  }
  if (a || b) {
    if (!a && w.active && !w.repairBay) {
      const i = secondPickup(s, w, b, excluded, player)
      if (i != null) return [locked(s, i) ? '等联动泵' : '再接一杯', i, 0]
    }
    if (!a || !b) {
      const action = finish(s, w, a || b, player)
      const hand = a ? 0 : 1
      if (supplyStations.has(action[0])) return action
      return [...action, action[1] === '打包袋' ? 1 - hand : hand]
    }
    const first = finish(s, w, b, player),
      second = finish(s, w, a, player)
    // A teammate can lift the waiting bag while both hands are full.
    // Set down one real cup before reaching for another bag.
    if (first[0] === '取袋' || second[0] === '取袋') {
      const pad = pickupRow(s, w).find((i) => !s.slots[i] && !locked(s, i))
      return pad == null ? ['腾一格放杯！', null] : ['腾手放杯', pad, 0]
    }
    // Shaking the cold drink is independent of handing off the hot one.
    // Don't spend the hot cup's remaining window on the other hand.
    if (first[0] === '摇茶' && recipe(a.label).hot && rank(s, second) <= 2)
      return [...second, 0]
    if (second[0] === '摇茶' && recipe(b.label).hot && rank(s, first) <= 2)
      return [...first, 1]
    return rank(s, first) <= rank(s, second) ? [...first, 1] : [...second, 0]
  }
  delete w.supplyPad
  if (!w.active) return ['休息', null]
  if (w === s.staff && !a && !b && !w.dirty.some(Boolean)) {
    if (w.tipJob === '拆洗') return ['拆糖嘴', '糖泵', 0]
    if (s.clean.tip === 'ready' &&
        (w.tipJob === '回装' ||
          (w.openCartons && s.phase === 'prep' && s.prepPage && prepDemand(s).sugar)))
      return ['取净糖嘴', '洗糖嘴', 0]
  }
  if (w === s.prepper) {
    const fruit = fruitJob(s, w, player)
    if (fruit) return fruit
    // Don't walk back across the shop during a 1.8 s strain. Approach
    // the basket just in time and yield the spot to a player already there.
    const p = s.kitchen.pot
    if (
      w.potDuty &&
      w.active &&
      !w.hands.some(Boolean) &&
      !w.dirty.some(Boolean) &&
      ((p.stage === 'straining' && !s.stirrer) ||
        (p.stage === 'rest' &&
          !s.pearlLift &&
          p.stirs >= 3 &&
          (w.task === '等焖好' ||
            p.end + restTime - s.time <=
              0.25 +
                Math.hypot(w.x - rear.珍珠锅 + 0.17, w.z - 2.4) /
                  (strideLength * 10))))
    ) {
      const hold = [p.stage === 'rest' ? '等焖好' : '等沥干', '珍珠锅', 0]
      if (approach(s, w, player, hold).step) return hold
    }
    // Use spare time only. Once the peels move, cleanup follows the
    // dirty hand through bagging, delivery and washing.
    if (
      w.autoClean && !s.staff?.collection && !w.collection &&
      !w.hands.some(Boolean) && !w.dirty.some(Boolean) &&
      !s.prep.board && lastLiner(s)
    ) return ['清皮', '清果皮', 0]
    return ['等备料', null]
  }
  if (w.rushDuty && !w.dirty.some(Boolean)) {
    let pick,
      first = Infinity
    for (const [id, bag] of Object.entries(s.bays)) {
      const rush = earlyHandoff(s, bag)
      if (!rush) continue
      const limit = rush.deadline
      // The roll can already show a refill while the previous cup is
      // still on its way to this bag. Give the person time to finish it.
      if (
        limit - s.time > lastCall &&
        [...allHands(s), ...s.slots].some(
          (c) =>
            c?.label?.id === bag.cups[0].label.id &&
            !flagged(s, c) &&
            (c.tea || c.fruit || c.milk),
        )
      )
        continue
      // Even without detours there is a reach, a lift and a handoff.
      const exit = finishPoint(s, '出餐')
      const travel =
        (Math.hypot(w.x - bays[id], w.z - 1.12) +
          Math.hypot(exit.x - bays[id], exit.z - 1.12)) /
        (strideLength * 10)
      if (limit - s.time <= travel + 0.8 || unavailable(s, '出餐')) continue
      if (limit < first && approach(s, w, player, ['提临期袋', id]).step) {
        first = limit
        pick = id
      }
    }
    if (pick) return ['提临期袋', pick]
  }
  if (w.fixIce && w.bagging)
    for (const id of pocketActions.keys()) {
      if (excluded.has(id)) continue
      const plan = repairPlan(s, id)
      if (plan) return [plan.task, id]
    }
  if (w.bagging)
    for (const [id, { bay }] of Object.entries(strawStations)) {
      if (!excluded.has(id) && strawOrder(s, s.bays[bay]))
        return [strawStock(s, bay) ? '配吸管' : '换管盒', id, 0]
      if (
        !excluded.has(bay + '封袋') &&
        canSeal(s, s.bays[bay]) &&
        !replacePocket(s, bay) &&
        !reheatPocket(s, bay)
      )
        return ['压封签', bay + '封袋', 0]
    }
  if (bagsLeft(s) && coldOrder(s, w)) return ['取保冷用袋', '打包袋', 0]
  if (bagsLeft(s) && earlyBay(s, w, player)) return ['取袋', '打包袋', 0]
  let idle = '候单'
  let early = null, checkedOrder, releases
  let best = null,
    due = Infinity
  for (const i of byFreshness(s, pickupRow(s, w))) {
    if (excluded.has(i) || locked(s, i) || s.shaker?.jobs[i]) continue
    const o = orderFor(s, s.slots[i])
    if (!o && idle === '候单' && w.bagging) {
      const cup = s.slots[i]
      if (
        cup?.label &&
        !flagged(s, cup) &&
        !onHeater(s, cup) &&
        hotEnough(cup, s.time) &&
        coolsBeforeCheck(
          s,
          cup,
          s.book.queue.find((q) => q.id === cup.label.id),
          true,
        )
      )
        idle = '第' + cup.label.n + '杯撑不到核单，帮我回温！'
      const staged = orderFor(s, cup, true)
      const delay = heatDelay(s, staged, cup)
      if (delay) idle = '预订先保温 · ' + delay + ' 秒后接杯'
      const wait = iceDelay(s, staged, cup)
      if (wait) idle = '预订先留杯 · ' + wait + ' 秒后加冰'
    }
    const missing = o && shortage(s, s.slots[i], o)
    // Leave one hand free to open the carton at the cabinet.
    if (missing && !supplyStations.has(missing)) {
      w.supplyPad ??= i
      idle = missing
      continue
    }
    if (o && packing(w, o) && !destination(s, o, player)) {
      if (checkedOrder !== o) {
        releases = pendingRelease(s, o)
        checkedOrder = o
      }
      if (early == null && canStartBeforePickup(s, s.slots[i], o, releases)) early = i
      idle = releases ? '等满袋核完' : awaitingBag(s, o) ? returnBag(o) : '查同单袋或腾取餐位！'
      continue
    }
    if (o && pickupDeadline(s, s.slots[i], o) < due) {
      best = i
      due = pickupDeadline(s, s.slots[i], o)
    }
  }
  // Free a finished head before starting another open drink from the
  // same order. Bound overtaking by freshness, never defer a hot cup.
  if (
    best != null &&
    (s.shaker?.feed?.film || bridges(w)) &&
    !leftRow(w) &&
    due - s.time > 10 &&
    !recipe(s.slots[best].label).hot &&
    !s.slots[best].lid
  ) {
    for (const i of byFreshness(s, shakerPads)) {
      if (excluded.has(i) || locked(s, i) || s.shaker.jobs[i]) continue
      const c = s.slots[i]
      if (
        !c?.lid ||
        (!c.film && !bridges(w)) ||
        c.label?.id !== s.slots[best].label.id
      )
        continue
      const o = orderFor(s, c)
      if (
        !o ||
        (packing(w, o) && (!bridges(w) || !destination(s, o, player))) ||
        pickupDeadline(s, c, o) > due + (bridges(w) ? 18 : 6)
      )
        continue
      best = i
      break
    }
  }
  const stand = !excluded.has('接杯架') && standOrder(s, player)
  // From the rear aisle a two-handed worker can collect the stand first
  // and take the matching counter cup on the way to the sealer.
  const pair =
    stand &&
    best != null &&
    w.assignment === 3 &&
    !w.dirty[0] &&
    s.slots[best].label.id === stand.id &&
    Math.hypot(w.x - standPoint.x - 0.19, w.z - 2.24) < 1 &&
    secondPickup(s, w, s.blender.cup, excluded, player, true) === best
  if (
    stand &&
    (pair || best == null || pickupDeadline(s, s.blender.cup, stand) <= due)
  )
    return ['接杯', '接杯架']
  const refill =
    s.shaker?.feed?.film?.spare && !toolOut(s, '卷膜') && filmRefill(s, w)
  // A cup we just moved onto the other head is not evidence of two
  // incoming lines. In a single-file rush keep moving each lone cup to
  // the stocked side instead of tying up the only pad the player uses.
  const parallel =
    refill &&
    (best == null ||
      pickupRow(s, w).some(
        (i) =>
          i !== best &&
          s.slots[i]?.label &&
          !s.slots[i].lid &&
          !s.shaker.jobs[i]?.staffLoad,
      ))
  if (
    parallel &&
    (best == null ||
      (due - s.time > 8 &&
        !s.slots[best].lid &&
        !recipe(s.slots[best].label)?.hot)) &&
    approach(s, w, player, ['取备用膜', '压盖开关', 1]).step &&
    approach(s, w, player, ['换卷膜', refill, 1]).step
  )
    return ['取备用膜', '压盖开关', 1]
  if (bridges(w) && w.x > 0 && due - s.time > 8 && !shakerPads.includes(best)) {
    // Stay near the first head to release, without claiming either cup.
    const pending = shakerPads.filter((i) => {
      const job = s.shaker?.jobs[i]
      return job?.press && job.staffLoad && counterRoute(w, i, player).step
    })
    if (pending.length) {
      const release = (i) => {
        const job = s.shaker.jobs[i]
        return job.start + (job.film ? filmSeconds : pressSeconds)
      }
      return ['等压盖松夹', pending.sort((a, b) => release(a) - release(b))[0]]
    }
  }
  if (best != null) {
    if (openForPair(s, w, best, excluded, player)) return [openTask, '鲜奶', 0]
    return ['接杯', best]
  }
  if (early != null) return ['接杯', early]
  if (s.wings && w.nearTap && w.portionDuty && !excluded.has(2) &&
      !w.dirty.some(Boolean) && !locked(s, 2) && !s.shaker?.jobs[2]) {
    const plan = warmPortion(s, s.slots[2])
    if (plan?.source) return ['接杯', 2]
    if (plan?.problem) idle = plan.problem
  }
  const short = bagShortfall(s, w)
  // Thirteen loose bags cost more than one prepaid case.
  if (shouldOrderBags(s, short)) {
    if (caseBalance(s) >= bagCost) return ['订打包袋', '订袋', 0]
    w.caseHeld = '袋'
  }
  if (short && !s.opener.left && !(s.opener.autoBuy && s.bagDock?.eta)) {
    if (readyBags(s)) return ['搬袋摞', '收袋', 0]
    if (bagsLeft(s) >= sleeveSize) return ['搬袋摞', '整摞袋', 0]
  }
  const iceSource = stockIce(s, w)
  if (iceSource && approach(s, w, player, ['补冰', '加冰', 0]).step)
    return ['提冰桶', iceSource, 0]
  if (
    !iceSource &&
    coolingTrip(s, w) &&
    approach(s, w, player, ['瓜台铺冰', '加瓜', 0]).step
  )
    return ['提保冷冰', '保冷冰', 0]
  const disposal = nextScrap(s, w, player, 0)
  if (disposal?.action) return disposal.action
  const prep = fruitJob(s, w, player)
  if (prep) return prep
  // Only walk. A normal pickup has to win a fresh decision after release.
  if (idle === '候单' && (leftRow(w) || bridges(w)) && !excluded.size) {
    const pad = pendingMelon(s, w, player)
    if (pad != null) return ['等联动泵', pad]
  }
  if (idle === '候单' && disposal?.blocked != null)
    return ['取废杯', disposal.blocked, 0]
  if (w.bagging && (idle === '候单' || idle === '查同单袋或腾取餐位！')) {
    for (const [bay, bag] of Object.entries(s.bays)) {
      const bad = bag?.cups.find((c) => c.label && !c.label.void && cupExpired(s, c))
      if (bad) return [bay + '第' + bad.label.n + '杯过期，抽出来补做！', null]
    }
  }
  return [idle, null]
}
function pendingMelon(s, w, player) {
  const p = s.press
  if (
    !p?.linked ||
    p.stop ||
    !['travel', 'strike', 'lift', 'dose'].includes(p.stage)
  )
    return
  const i = p.index,
    c = s.slots[i],
    jug = s.jug?.dock
  if (
    !c?.fruit ||
    c.label?.drink !== 'melon' ||
    c.lid ||
    !jug ||
    jug.until <= s.time
  )
    return
  const tea = recipe(c.label).tea
  if (
    c.tea > tea ||
    c.tea + jug.tea < tea - 1e-7 ||
    (p.stage === 'dose' && p.dose.initial + p.dose.amount < tea - 1e-7)
  )
    return
  const o = orderFor(s, { ...c, hits: 4, tea })
  if (!o || (packing(w, o) && !destination(s, o, player))) return
  if (counterRoute(w, i, player).step) return i
}
function fruitTarget(s, w, player, lots) {
  if (!w.active || w.dirty[0] || !(lots[0] > s.time)) return
  const targets = []
  for (let i = 3; i <= 12; i++) {
    if (!(i < 8 ? w.fruitLeft : w.fruitRight)) continue
    const c = s.slots[i]
    const l = c?.label
    if (!l || l.void || c.lid || c.fruit || c.tainted || c.stale || c.dose ||
        volume(c) || cupExpired(s, c) || locked(s, i) || s.shaker?.jobs[i]) continue
    const o = s.book.queue.find((o) => o.id === l.id)
    const line = o && itemFor(o, l.n)
    if (!line || o.due <= s.time || line.done || line.drink !== l.drink || !recipe(line)?.fruit ||
        fruitHint(s, c, lots) == null) continue
    targets.push({ i, due: o.due, distance: Math.abs(pads[i][0] - w.x) })
  }
  targets.sort((a, b) => a.due - b.due || a.distance - b.distance)
  return (targets.find(({ i }) => counterRoute(w, i, player).step) ?? targets[0])?.i
}

function portionTrip(s, w, player, basin) {
  if (basin.count) {
    const i = fruitTarget(s, w, player, basin.dates)
    if (i != null) return ['按签分瓜', i, 0]
  } else if (basin.loadFruit && !fruitDocked(s) && s.melon &&
      fruitTarget(s, w, player, s.fruitDates.slice(0, 5)) != null) {
    return ['装盆', '加瓜', 0]
  }
  if (basin.catchTray) return ['归还接瓜盒', '接瓜盒', 0]
  if (basin.count && !fruitDocked(s)) return ['退余瓜', '加瓜', 0]
  return ['还瓜盆', '瓜盆', 0]
}

function fruitJob(s, w, player) {
  if (
    w === s.prepper &&
    s.staff?.hands.some((c) => c?.catchTray || c?.tool === '整瓜')
  )
    return
  const dates = s.prep.catchDates
  if (w === s.prepper && (w.fruitLeft || w.fruitRight) && !w.hands.some(Boolean)) {
    if (!trayOut(s) && (dates.length === 5 || !s.prep.board || storedPortions(s) >= 10) &&
        fruitTarget(s, w, player, dates) != null)
      return ['取盒分瓜', '接瓜盒', 0]
    if (s.melon && !toolOut(s, '瓜盆') && !unavailable(s, '加瓜') &&
        fruitTarget(s, w, player, s.fruitDates.slice(0, 5)) != null)
      return ['取盆分瓜', '瓜盆', 0]
  }
  // Don't remove a partially filled tray from a running cutter.
  if (
    w.fruitRunner &&
    !w.dirty[0] &&
    dates[0] > s.time &&
    (dates.length === 5 || !s.prep.board || storedPortions(s) >= 10) &&
    !unavailable(s, '加瓜') &&
    approach(s, w, player, ['补瓜', '加瓜', 0]).step
  )
    return ['端瓜', '接瓜盒', 0]
  const citrus = citrusJob(s, w)
  // Free the shared sink first. Don't interrupt an active slicing stroke.
  if (citrus?.[0] === '取净果筐' || citrus?.[1] === '续切柠檬') return citrus
  const melon = prepJob(s, w)
  if (melon?.[1] && melon[0] !== '等冲洗') return melon
  if (citrus?.[1]) return citrus
  return melon ?? citrus
}
export function staffAlert(s, w = s.staff, seat) {
  const text = workAlert(s, w)
  if (w?.task !== '借过一下！' || w.yieldSeat == null) return text
  const who = !s.positions || seat === w.yieldSeat ? '你这边' : w.yieldSeat + 1 + ' 号位'
  const key = who === '你这边' && w.yieldKey ? '按 ' + w.yieldKey + ' ' : ''
  const shift = key && w.yieldDistance && (seat ? s.partner : s)?.hands.some(Boolean)
    ? '端稳杯子，' + key + '挪 ' + Math.round(w.yieldDistance * 100) + ' 厘米，'
    : key + '让一步，'
  return who + shift + (text || '我过不去！')
}
function workAlert(s, w) {
  if (!w) return ''
  if (w.hands[0]?.tool === '糖嘴' && !w.hands[0].washed)
    return '糖嘴我送洗，架子前留条路。'
  if (w.task === '借过一下！' && w.target === '洗糖嘴') return '净架前让一下，我来拿糖嘴！'
  if (w.hands[0]?.tool === '糖嘴') return w.task === '退糖嘴' ? '我把糖嘴放回净架。' : '净糖嘴在我手上，给糖泵留个位。'
  if (w.task === '借过一下！' && w.target === '接红茶')
    return '我去接红茶，别堵在壶嘴等空垫！'
  const red = redAlert(s, w)
  if (red) return red
  if (
    w.task === '借过一下！' &&
    Number.isInteger(w.target) &&
    w.clearCups &&
    scrapPad(s, w.target)
  )
    return (pads[w.target][1] > 2 ? '后排' : '前排') + '有坏杯，我来收！'
  if (w.scrapTrip && w.task === '借过一下！')
    return '回收口给我留个位置，手上是坏杯！'
  const potMessage = potCall(s, w)
  if (potMessage) return potMessage
  if (w.caseHeld && s.protectCases)
    return '预留后不够整件订' + w.caseHeld + '，要垫钱请自己点。'
  if (
    w.task === '借过一下！' &&
    w.target === '制冰机' &&
    w.hands.some((c) => c?.tool === '打包袋')
  )
    return '我拿着空袋，给我留条路到制冰机！'
  if (w.task === '借过一下！' && w.target === '打包袋')
    return '袋架前面留半步，我来取袋！'
  if (w.active && w === s.staff && w.bagging && !w.rushDuty && !w.task.includes('！')) {
    for (const [bay, bag] of Object.entries(s.bays)) {
      if (!bag?.cups.length) continue
      const rush = earlyHandoff(s, bag)
      if (rush) return bay + '余 ' + rush.seconds + ' 秒，先递袋！也能派我临期先递。'
    }
  }
  if (w.task === '装隔层冰袋') return '我去后场装冰袋，你先做茶底！'
  if (w.task === '放冰袋') return '冰袋送到' + w.target + '，先别放普通袋！'
  if (
    w.task === '腾个袋位！' &&
    w.hands.some((c) => c?.coldUntil != null && !c.cups.length)
  )
    return '手里有冰袋，给我腾个取餐位！'
  if (w.task === '腾个袋位！') return '我手里这袋要查，腾个取餐位！'
  if (w.rushBay && w.task === '借过一下！') return '手里有袋，给我让条路！'
  if (w.task === '放回问题袋')
    return '这袋交不了，放回' + w.target + '，帮忙查一下！'
  if (w.task === '递临期袋' && w.hands[w.hand]?.cups)
    return '我送这 ' + w.hands[w.hand].cups.length + ' 杯，你接着做！'
  if (w.task === '提临期袋' && !w.rushBay)
    return w.target + '快到期，我去提袋！'
  if (
    w.task === '借过一下！' &&
    ['清果皮', '扎袋', '厨余桶', '清洗站'].includes(w.target)
  )
    return (
      { 清果皮: '皮桶', 扎袋: '扎袋处', 厨余桶: '后场绿桶', 清洗站: '洗手池' }[
        w.target
      ] + '前面让一下！'
    )
  if (w.task === '借过一下！' && w.target === '取杯')
    return '给空杯架让个位置！'
  if (w.task === '借过一下！' && ['收杯', '订杯', '收茶'].includes(w.target))
    return '收茶台前让一下！'
  if (
    w.task === '借过一下！' &&
    ['订干珠', '干珠架', '收干珠'].includes(w.target)
  )
    return w.target === '收干珠'
      ? '收干珠的架子前让一下！'
      : '珍珠锅底下让一下，我补干珠！'
  if (w.caseHeld === '小瓜') return '小瓜两块五，钱还不够。'
  if (w.caseHeld === '瓜') return '订瓜还差钱，空筐赊瓜得你来。'
  if (w.caseHeld === '鲜奶') return '订小盒奶还差钱，赊不赊你来定。'
  if (w.caseHeld === '干珠' && !s.protectCases)
    return '干珠不够，钱不够订整盒。赊不赊你来定。'
  if (
    w === s.prepper &&
    w.task === '借过一下！' &&
    Object.hasOwn(teaStops, w.target)
  )
    return '茶桶前让一下！'
  if (
    w === s.prepper &&
    w.active && w.startTea
  ) {
    const call = openingBlock(s, w)
    if (call) return call
  }
  if (
    w === s.prepper &&
    w.active &&
    s.book.queue.length &&
    ((w.teaDuty && (s.loader || w.handBrew || teaExpired(s))) || (w.teaReserve && s.autoFeed))
  ) {
    const call = teaAlert(s, w)
    if (call) return call
  }
  if (w.task === '借过一下！' && pocketActions.has(w.target))
    return pocketActions.get(w.target).bay + '让一下，我取橙盖杯！'
  if (w === s.staff && w.active && w.fixIce && w.bagging) {
    for (const [id, target] of pocketActions) {
      const c = occupant(s, target)
      if (!c || flagged(s, c)) continue
      const reading = s.bays[target.bay].readings?.find(
        (r) => r.held && r.n === c.label.n,
      )
      if (!reading) continue
      const plan = inspectPocket(s, id)
      if (!plan?.task)
        return target.bay + weightText(reading) + '，' + (plan?.problem ?? '你来查一下！')
    }
  }
  if (w.task === '借过一下！' && w.target === '接杯架')
    return '接杯架前让一下，我来拿！'
  if (w.collectStand && w.active && s.blender?.cup?.blended) {
    const c = s.blender.cup
    if (flagged(s, c) || c.slushUntil <= s.time) return '架上这杯得检查！'
    if (!c.label) return '接杯架那杯没签！'
    const issue = standProblem(s, c, c.label)
    if (issue) return missingPortion(s, c, c.label) ? issue : '接杯架那杯跟签对不上！'
    const order = s.book.queue.find((o) => o.id === c.label.id)
    const risk = order && packing(w, order) && bagRisk(s, c, order)
    if (risk) return risk
  }
  if (w.task === '借过一下！' && w.target === '旧纸板')
    return '左墙让一下，纸板快满了！'
  if (w.task === '借过一下！' && w.hands[1]?.tool === '纸板捆')
    return '后门让一下，纸板送不出去！'
  if (w.task === '借过一下！' && ['收货', '入筐'].includes(w.target))
    return '后门到瓜筐，给箱子留条路！'
  if (
    w.task === '借过一下！' &&
    ['收柠檬', '柠檬架', '切柠檬', '续切柠檬'].includes(w.target)
  )
    return '让一下，我在备柠檬！'
  if (w.task === '借过一下！' && ['取瓜', '切瓜', '洗瓜'].includes(w.target))
    return (
      { 取瓜: '瓜筐', 切瓜: '砧板', 洗瓜: '洗瓜池' }[w.target] +
      '前面让一下，我来备瓜！'
    )
  if (w.task === '借过一下！' && w.hands[0]?.portionRun && Number.isInteger(w.target))
    return (w.target < 8 ? '左排' : '右排') + '让一下，我给签杯分瓜！'
  if (w.task === '借过一下！' && w.target === '接瓜盒')
    return (
      '砧板右边让一下，我要' + (w.hands[0]?.catchTray ? '还盒！' : '端瓜！')
    )
  if (w.task === '借过一下！' && w.target === '撑袋架')
    return '我得把' + (w.hands[0]?.paid ? '预付袋' : '散袋') + '送到撑袋架！'
  if (w.task === '借过一下！' && w.target === '封杯')
    return '封杯台让一下，我够不着盖！'
  if (w.task === '借过一下！' && w.target === '出餐')
    return '出餐口让一下，杯子递不出去！'
  if (w.task === '借过一下！' && w.target === '加瓜')
    return w.hands[0]?.forFruit
      ? '给隔层留个口，冰到了！'
      : '加瓜台让一下，瓜送来了！'
  if (w.fruitRunner && s.prep.catchDates[0] <= s.time)
    return '接瓜盒里的瓜过期了，来清一下！'
  if (w.task === '借过一下！' && w.target === 2)
    return '茶阀右边让一下，我来接杯！'
  if (w.task === '借过一下！' && Number.isInteger(w.target))
    return (w.target < 8 ? '左排' : '右排') + '让个身位，我从旁边接杯！'
  if (w.task === '借过一下！' && Object.hasOwn(bays, w.target))
    return '取餐' + w.target + '让一下，我要装袋！'
  if (w.task === '借过一下！' && w.target === '加冰') {
    if (w.hands[0]?.tool === '冰桶') return '我提着桶呢，加冰台让一下！'
    return s.ice.reserve
      ? '加冰台、后门，给我让一头！'
      : '加冰台让一下，后门没冰了！'
  }
  if (
    w === s.prepper &&
    (w.task === '等备料' || w.task === '皮桶满了，帮忙清一下！') &&
    needsPeelRun(s)
  )
    return (
      (s.melon ? '台上还剩 ' + s.melon + ' 份瓜，' : '') +
      '皮桶满了，按 G 我去倒！'
    )
  if (w.task === '等满袋核完') {
    const next = schedule(s)[0]
    if (next) return '两袋都满了，先别提。' + next.key + '约 ' +
      Math.ceil(next.at - s.time) + ' 秒核完'
  }
  if (w.task.includes('！')) return w.task
  if (w === s.staff && w.task === '换卷膜')
    return '我换' + w.target[0] + '边的膜，稍等。'

  if (w.active && w.supplyPad != null && pickupRow(s, w).includes(w.supplyPad)) {
    const c = s.slots[w.supplyPad]
    const order = orderFor(s, c)
    if (order) return shortage(s, c, order) || ''
  }
  const feed = s.shaker?.feed
  if (
    w === s.staff &&
    w.active &&
    !leftRow(w) &&
    feed?.film &&
    !feed.paused &&
    !feed.film.spare &&
    !w.hands.some((c) => c?.tool === '卷膜') &&
    !allHands(s).some((c) => c?.tool === '卷膜')
  ) {
    const low = shakerPads.find(
      (i) => feed.film[i] && feed[i] > 0 && feed[i] <= 3,
    )
    if (
      low &&
      s.book.queue.some((o) => o.left > 6 && !o.items && !recipe(o).hot)
    )
      return (
        feedName(low)[0] +
        '边只剩 ' +
        feed[low] +
        ' 张膜。要我续，先在开关处右键取卷再放回。'
      )
  }
  return ''
}
function goal(s, w, id) {
  if (id === '冲洗搅拌机') return [standPoint.x, 2.24, true]
  if (id === '订奶' || id === '订小奶') return [0.205, 2.24, true]
  if (id === '收奶') return [-1.52, 2.24, true]
  if (milkSlots.includes(id)) return [0.701 + milkSlots.indexOf(id) * 0.159, 2.24, true]
  if (id === '奶架') return [0.86, 2.24, true]
  if (id === '倒掉') return [-3.97, 1.12, false]
  if (id === '收柠檬') return [dockPoint[0] - 0.18, 2.43, true]
  if (id === '柠檬架') return [binPoint[0] + 0.2, 0.97, false]
  if (id === '切柠檬' || id === '续切柠檬') return [sliceX + 0.21, 0.97, false]
  if (
    id === '订袋' ||
    id === '收袋' ||
    id === '收茶' ||
    id === '收杯' ||
    id === '订杯'
  )
    return [-1.71, 2.27, true]
  if (
    ['珍珠份量', '珍珠拌糖', '清锅'].includes(id) ||
    (w === s.prepper && id === '珍珠锅')
  )
    return [rear.珍珠锅 - 0.17, 2.4, true]
  if (id === '接红茶') return [-1.93, 2.24, true]
  if (id === '泡红茶' || id === '红茶包' || id === '洗红壶') return [-2.235, 2.38, true]
  if (id === '收干珠') return [-2.235, 2.38, true]
  if (id === '干珠架' || id === '订干珠') return [2.07, 2.25, true]
  if (w === s.prepper && Object.hasOwn(teaStops, id))
    return [teaStops[id][0] + 0.19, 0.97, false]
  if (id === '接杯架') return [standPoint.x + 0.19, 2.24, true]
  if (id === '清果皮') return [-3.29, 1.12, false]
  if (id === '扎袋') return [-3.94, 1.12, false]
  if (id === '厨余桶') return [3.25, 2.24, true]
  if (id === '暴锤') return [-1.1, 1.12, false]
  if (id === '茶阀' || id === '杯签感应' || id === '壶座')
    return [0, 1.12, false]
  if (id === '洗糖嘴' || id === '拖把' || id === '抹布' || id === '清洗站')
    return [2.94, 1.12, false]
  if (id === null && w === s.prepper) {
    if (
      w.active &&
      (w.teaDuty || w.teaSupply || w.teaReserve) &&
      !w.fruitPrep &&
      !w.fruitRunner
    )
      // Leave the milk station and its approach clear for the finisher.
      return [s.staff ? -0.96 : 0.96, 2.26, false]
    // Keep the rear turn clear while the owner unloads a crate.
    if (
      !w.receive && w.fruitPrep &&
      ((s.supply.eta ?? Infinity) < 3 || allHands(s).some((c) => c?.tool === '瓜箱'))
    )
      return [-1.94, 2.26, false]
    return [-3.93, 2.26, false]
  }
  if (id === null) return [3.82, 2.22, false]
  if (id === '摇匀') return [w.x, w.z, w.back]
  if (id === '珍珠盒') return [2.25, 2.24, true]
  if (id === '珍珠锅') return [rear.珍珠锅, 2.24, true]
  if (id === '糖浆交接') return [0.21, 2.24, true]
  if (id === '糖瓶架' || id === '白糖瓶') return [rackX, 2.24, true]
  if (id === '鲜奶' || id === '糖泵' || id === '读签头')
    return [rear[id === '读签头' ? '糖泵' : id], 2.24, true]
  if (id === '取小瓜') return [-3.08, 2.24, true]
  if (id === '存瓜') return [-3.82, 2.24, true]
  if (id === '旧纸板') return [-3.66, 1.54, false]
  if (id === '收货') return [-3.89, 2.24, true]
  if (id === '入筐') return [-3.89, 1.12, false]
  if (id === '取瓜') return [-4.03, 1.12, false]
  if (id === '订小瓜') return [miniOrderPoint[0], 0.91, false]
  if (id === '订瓜' || id === '订三箱') return [-3.64, 0.77, false]
  if (id === '洗瓜') return [-3.53, 1.12, false]
  if (id === '切瓜') return [-3, 1.12, false]
  if (id === '瓜盆') return [-1.54, 1.12, false]
  if (id === '接瓜盒') return [-2.4, 1.12, false]
  if (id === '撑袋架') return [3.65, 1.12, false]
  if (id === '整摞袋') return [2.39, 1.12, false]
  const [x, z] = stationPoint(s, id)
  return [x, z > 2 ? 2.24 + (z - 3.21) : 1.12 + z, z > 2]
}
function reachBlocked(people, target, dx, dz, clearance = reachClearance) {
  return people.some((p) => {
    const u = p.x - target.x, v = p.z - target.z
    const t = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(u - t * dx, v - t * dz) < clearance - 1e-8
  })
}

// Full counter duty. Commit the second reach only with a clear arm path
// and an available sugar nozzle. Otherwise keep the separate milk action.
function canSlide(s, w, h, player) {
  if (!w.openCartons || !s.syrup.reader || s.outlets?.sugar > s.time ||
      doseDistanceHint(w.hands[h], '单杯奶糖', w) || milkSugarBlock(s, h)) return false
  const people = !player ? [] : Array.isArray(player) ? player : [player]
  return !reachBlocked(people, w, rear.糖泵 - w.x, outletZ - w.z)
}

// The bag is 48 cm wide. Approach its near corner when the centre
// is occupied, keeping the forearm and cup clear of people and trays.
function counterRoute(w, id, player, finish = null) {
  const pad = typeof id === 'number' ? pads[id] : null
  const x = finish?.x ?? pad?.[0] ?? bays[id]
  const back = finish?.back ?? false
  const floor = id === '地面积茶'
  const z =
    finish?.stance ?? (floor ? 1.64 : finish?.bay ? 0.91 : back ? 2.24 : 1.12)
  const people = !player ? [] : Array.isArray(player) ? player : [player]
  const sidestep = finish?.edge ? 0.65 : floor ? 0.59 : 0.39
  const blocked = { target: { x, z }, step: null, back }
  // Keep the centre clear for the person already working there.
  if (pad && people.some((p) => Math.hypot(p.x - x, p.z - z) < sidestep))
    return blocked
  // A player leaving the centre must not make the worker abandon an
  // unobstructed reach. Recheck both arm and walking path on every tick.
  const near = finish && w.x > x ? 1 : -1
  const sideZ = finish?.edge
    ? z + (back ? 0.09 : -0.09)
    : floor
      ? 1.45
      : back
        ? 2.33
        : 1.03
  const committed =
    finish &&
    w.target === id &&
    w.finishSide === near &&
    Math.hypot(w.x - x - near * sidestep, w.z - sideZ) <= strideLength
  for (const side of committed ? [near, 0, -near] : [0, near, -near]) {
    if (side && finish?.centerOnly) continue
    const target = {
      x: x + side * sidestep,
      z: side ? sideZ : z,
    }
    if (
      target.x > 4.08 ||
      target.x < -4.08 ||
      target.z < 0.88 ||
      target.z > 2.52
    )
      continue
    const dx =
        x + side * (finish?.edge ?? (pad || finish ? 0 : 0.15)) - target.x,
      dz = (finish?.z ?? pad?.[1] ?? 0.31) - target.z
    const obstructed = reachBlocked(people, target, dx, dz, finish?.clearance)
    if (obstructed) continue
    const step = waypoint(w, target, player)
    if (step) return { target, step, back, finishSide: finish && side }
  }
  return blocked
}
function approach(s, w, player, [task, id, h = 1]) {
  if (unavailable(s, id))
    return {
      task: '先放下' + id + '台！',
      id: null,
      h,
      back: w.back,
      target: w,
      step: w,
    }
  if (['接红茶', '糖泵', '鲜奶', '糖瓶架', '白糖瓶', '糖浆交接', '订奶', '订小奶'].includes(id)) {
    const [x] = goal(s, w, id)
    return {
      task,
      id,
      h,
      ...counterRoute(w, id, player, {
        x,
        z: id === '订奶' || id === '订小奶' || id === '糖浆交接' ? 2.77 : 3.21,
        back: true,
        clearance: carryClearance(w.hands[h]),
      }),
    }
  }
  const supply = supplyReach(s, id)
  if (supply)
    return {
      task,
      id,
      h,
      ...counterRoute(w, id, player, {
        ...supply,
        // Side reaches need a free second hand. Cups and buckets align with the outlet.
        centerOnly:
          !!w.hands[1 - h] ||
          (id !== '打包袋' && w.hands[h]?.tool !== '打包袋'),
        clearance: carryClearance(w.hands[h]),
      }),
    }
  const finish =
    id === '封杯' || id === '出餐' || id === '取杯'
      ? finishPoint(s, id)
      : (pocketActions.get(id) ??
        (Object.hasOwn(packControls, id) ? packControls[id] : null))
  if (id === '清洗站' || id === '抹布' || id === '拖把')
    return { task, id, h, ...counterRoute(w, id, player, {
      x: 2.94, z: id === '清洗站' ? .256 : .65,
    }) }
  if (task === '拖地')
    return {
      task,
      id,
      h,
      ...counterRoute(w, id, player, { x: puddleX(s.clean), z: 1.02 }),
    }
  if (
    typeof id === 'number' &&
    pads[id][1] > 2
  )
    return {
      task,
      id,
      h,
      ...counterRoute(w, id, player, { x: pads[id][0], back: true }),
    }
  if (finish || Object.hasOwn(bays, id) || typeof id === 'number')
    return { task, id, h, ...counterRoute(w, id, player, finish) }
  const [x, z, back] = goal(s, w, id)
  const home = { x, z }
  const target =
    ((w === s.prepper && id === null && !w.receive && w.fruitPrep && s.supply.eta != null) ||
      task === '等备料' || task === '候单' || task === '休息') &&
    !w.hands.some(Boolean)
      ? standby(
          w,
          home,
          player,
          (w === s.staff ? s.prepper : s.staff)?.destination,
        )
      : home
  if (target !== home)
    return {
      task,
      id,
      h,
      back,
      target,
      step: waypoint(w, target, player),
      waiting: target,
    }
  if (w.hands[0]?.tool === '瓜箱')
    return {
      task,
      id,
      h,
      back,
      target,
      step: receivingClear(w, target, player) ? target : null,
    }
  if (task === '搬瓜箱' && !receivingClear(target, target, player))
    return { task, id, h, back, target, step: null }
  return { task, id, h, back, target, step: waypoint(w, target, player) }
}
// A blocked station need not stall the other drink. Only try independent
// cup operations here. Bag and bucket work can require both hands.
function detour(s, w, player, action) {
  const { h, task } = action
  if (!w.hands[h]?.label) return
  const other = w.hands[1 - h]
  if (other?.label) {
    const [next, id] = finish(s, w, other, player)
    if (
      id != null &&
      typeof id === 'string' &&
      id !== '打包袋' &&
      !unavailable(s, id) &&
      id !== action.id
    ) {
      const alternate = approach(s, w, player, [next, id, 1 - h])
      if (alternate.step) return alternate
    }
  }
  if (task === '加冰' && s.ice.reserve) {
    const rear = approach(s, w, player, ['去后门加冰', '制冰机', h])
    if (rear.step) return { ...rear, iceDetour: true }
  }
}
// An occupied pickup pad need not block a whole row. If no other cup
// is reachable, finish the one already in hand or wait for the first pad.
function plan(s, w, player) {
  const excluded = new Set()
  let blocked
  for (;;) {
    const [task, id, h = 1] = job(s, w, excluded, player)
    if (blocked && task === '候单') return blocked
    const action = approach(s, w, player, [task, id, h])
    if (action.step) return action
    if (task !== '接杯' && task !== '再接一杯' && !pocketActions.has(id))
      return detour(s, w, player, action) ?? action
    blocked ??= action
    excluded.add(id)
  }
}
// Suggest one short walk only when both the player and the next staff
// step would be clear. Directions are relative to the addressed camera.
function passingKey(s, w, p, seat, others, job, last) {
  const actor = seat ? s.partner : s
  if (!Number.isFinite(p.yaw) || s.moving || actor?.hands.some(
    c => c && (!c.label || c.tool || c.dose || c.drop || c.atBlender || c.dropFruit)
  )) return
  const x = Math.cos(p.yaw), z = Math.sin(p.yaw)
  const directions = { A: [-x, z], D: [x, -z], S: [z, x], W: [-z, -x] }
  const keys = Object.keys(directions)
  if (last) keys.unshift(...keys.splice(keys.indexOf(last), 1))
  const walls = [...others, ...workerFootprint(w)]
  for (const distance of [0.6, 0.9]) {
    for (const key of keys) {
      const [dx, dz] = directions[key]
      const to = { x: p.x + distance * dx, z: p.z + distance * dz }
      const legal = keepInShop({ ...to })
      if (legal.x !== to.x || legal.z !== to.z) continue
      if (carryStep(p, to, false, null, walls) !== to) continue
      if (approach(s, w, [...others, to], job).step) return { key, distance }
    }
  }
}
export function staffStep(s, act, player, w = s.staff, body) {
  if (w === s.prepper && w.autoClean) resumeCleanup(s)
  checkTipDuty(s, w)
  if (w.morningMilk && (s.phase !== 'prep' || s.dairy.eta !== null || !w.milkDuty))
    delete w.morningMilk
  if (w.startTea && !openingLitres(s)) delete w.startTea
  const solo = body ?? (!Array.isArray(player) ? player : null)
  const other = w === s.staff ? s.prepper : s.staff
  if (other)
    player = [
      ...(Array.isArray(player) ? player : player ? [player] : []),
      ...workerFootprint(other),
      ...doseLane(other, other, s.time),
    ]
  const lastKey = w.yieldKey
  delete w.yieldDistance
  delete w.yieldKey
  delete w.yieldCell
  delete w.blockedTask
  delete w.yieldSeat
  reviewCooling(s, w)
  delete w.caseHeld
  delete w.atSupply
  delete w.bagLift
  delete w.pocketLift
  delete w.standLift
  delete w.lift
  delete w.release
  w.next += 0.1
  if (w.hands.some((c) => c?.dose)) return
  const { task, id, h, back, target, step, finishSide, iceDetour, waiting } =
    plan(s, w, player)
  if (id != null && target) w.destination = target
  else delete w.destination
  if (waiting) w.standby = waiting
  else delete w.standby
  if (w.target !== id || w.task !== task || (w.hand ?? 1) !== h) w.progress = 0
  if (task !== '擦台' || w.target !== id || !step) delete w.wipeContact
  if (finishSide) w.finishSide = finishSide
  else delete w.finishSide
  w.hand = h
  w.target = id
  w.task = task
  const previous = w.walking ? w.carryYaw : undefined
  delete w.carryYaw
  delete w.tucked
  w.walking = false
  const loaded = w.hands[0]?.tool === '瓜箱'
  const nextStep =
    step ??
    (loaded
      ? null
      : (other?.task === '借过一下！' &&
          sidestep(w, other.destination, player)) ||
        yieldStep(w, player))
  if (!step) {
    // Identify a seat only if removing its live position alone opens a route.
    // Other employees, pouring lanes and carried loads remain obstacles.
    if (s.positions || solo) {
      const obstacles = Array.isArray(player) ? player : [player]
      for (const p of s.positions ?? [solo]) {
        if (!p || !obstacles.includes(p)) continue
        const seat = s.positions ? s.positions.indexOf(p) : 0
        const others = obstacles.filter((q) => q !== p)
        if (approach(s, w, others, [task, id, h]).step) {
          const hint = passingKey(s, w, p, seat, others, [task, id, h], lastKey)
          if (hint) {
            w.yieldKey = hint.key
            w.yieldDistance = hint.distance
          }
          w.yieldSeat = seat
          if (s.monitor) w.yieldCell = cellIndex(p)
          break
        }
      }
    }
    if (s.monitor && w === s.staff) w.blockedTask = task
    w.task = '借过一下！'
    if (!nextStep) return
  }
  const dist = Math.hypot(nextStep.x - w.x, nextStep.z - w.z)
  const scale = Math.min(1, (loaded ? 0.1 : strideLength) / (dist || 1))
  w.back = back
  if (nextStep !== target || dist > 0.001) {
    delete w.wipeContact
    w.heading = Math.atan2(w.x - nextStep.x, w.z - nextStep.z)
    const x = w.x + (nextStep.x - w.x) * scale,
      z = w.z + (nextStep.z - w.z) * scale
    const pose = carryPose(
      { x, z, hands: w.hands, heading: w.heading },
      player,
      previous,
    )
    if (!pose) {
      if (s.monitor && w === s.staff) w.blockedTask = task
      w.task = '借过一下！'
      w.progress = 0
      return
    }
    // Measure the actual legs spent diverting, not an estimated time loss.
    if (iceDetour && w === s.staff && s.monitor) {
      const log = s.monitor.current
      log.iceDetour = (log.iceDetour ?? 0) + dist * scale
    }
    w.walked += dist * scale
    Object.assign(w, pose, { x, z, walking: true })
    // Claim the reach on arrival. Waiting for the next 10 Hz decision lets
    // passing players reoccupy the arm path between the last step and reach.
    if (nextStep === target && scale === 1 && supplyReach(s, id))
      w.atSupply = true
    w.progress = 0
    return
  }
  if (
    id === null ||
    task === '等核袋' ||
    task === '等焖好' ||
    task === '续泡等水' ||
    task === '等续泡' ||
    task === '等首桶' ||
    task === '等红壶' ||
    task === '等沥干' ||
    task === '等冲洗' ||
    task === '等联动泵' ||
    task === '等压盖松夹' ||
    (task === '再接一杯' && s.shaker?.jobs[id])
  )
    return
  const sleeve = id === '收袋' || id === '整摞袋' || id === '撑袋架'
  const slot = bottleSlot(s, task)
  const dosing = task === '接红茶' || task === '加奶' || task === '读签补糖' || task === '压糖'
  if (
    ++w.progress <
    (task === '擦台' ? wipeTicks(w) : task === '洗双手' || task === '拖地'
      ? 6
      : task === '舀珍珠'
        ? 9
        : loaded
          ? 1 + Math.round(transferTime * 10)
          : dosing
            ? 1
            : !sleeve && slot == null
              ? 3
              : 5)
  )
    return
  if (sleeve) {
    w.release = { sleeve: true }
    w.next = s.time + 0.4
  } else if (slot != null || task === '换糖瓶') {
    w.release = { slot }
    w.next = s.time + (slot == null ? 0.2 : 0.4)
  }
  w.progress = task === '排过期茶' ? 2 : 0
  // The planner can only issue the same station actions as a person.
  // Swap actor-local fields synchronously, keeping the shop and ledger shared.
  const chilling = task === '装隔层冰袋' && coldOrder(s, w, w.hands[h])
  const hands = s.hands,
    dirty = s.clean.hands
  try {
    s.hands = w.hands
    s.clean.hands = w.dirty
    const carried = w.hands[h]?.cups?.length
    const sheets = task === '送纸板' ? w.hands[h].count : 0
    const teaBefore = task === '茶盒补架' ? w.hands[h].litres : 0
    const pieces = s.citrus?.ready.length ?? 0
    const portionBefore = task === '按签分瓜' && w.hands[h]?.count
    const fruitBefore = s.melon
    const chilled = s.ledger.fruitIce || 0
    const before = s.ice.bin
    const pot = s.kitchen.pot
    const previousStroke = pot.stroke
    const dryBefore = s.dry.count
    const category =
      id === '订小瓜' ? 'mini' :
      task === '代订西瓜' ? 'melons' :
      id === '订奶' || id === '订小奶'
        ? 'milk'
        : id === '订干珠'
          ? 'dry'
          : id === '订杯'
            ? 'cups'
            : id === '订袋'
              ? 'bags'
              : null
    const priorPearls = w.hands[h]?.pearls || 0
    const cash = s.money
    const floor = s.clean.floorTea
    if (task === '取瓜勺' && (fruitExpired(s) || s.clean.scoop !== 'dirty')) return
    const wet = s.clean.cloth
    const role = w === s.prepper ? 'prepper' : 'staff'
    function credit(key, amount = 1) {
      recordOutput(w, role, 0, 0, key, amount)
    }
    function done(target, key, amount = 1) {
      target[key] = (target[key] ?? 0) + amount
      credit(key, amount)
    }
    act(
      s,
      task === '加奶' && canSlide(s, w, h, player)
        ? '单杯奶糖'
        : task === '切柠檬' && s.sliceMotor
        ? '电切一颗'
        : task === '洗双手' ? '双手洗净' : task === '揭盖' ? '揭盖' : id,
      h,
      0.1,
      true,
    )
    if (task === '接红茶' && s.hands[h]?.dose?.field === 'tea')
      done(s.ledger, 'staffRedMl', s.hands[h].dose.to - s.hands[h].dose.from)
    if (w === s.prepper && pot.stroke && pot.stroke !== previousStroke) {
      pot.stroke.seat = 'prepper'
      if ((pot.stirs === 3 && task === '搅开珍珠') || pot.stage === 'ready')
        w.next = s.time + 0.25
    }
    if (task === '开珍珠锅' && pot.stage === 'boiling') {
      done(w, 'pots')
      done(w, 'potScoops', pot.left)
    }
    if (task === '装净糖嘴' && !w.hands[h]) {
      delete w.tipJob
      done(s.ledger, 'staffTipFits')
    }
    if (task === '送洗糖嘴' && !w.hands[h])
      done(s.ledger, 'staffTipLoads')
    if (task === '取废杯' && spoiled(s, w.hands[h])) w.scrapTrip = true
    if (task === '倒废杯' && !w.hands[h]) {
      done(s.ledger, 'staffDiscarded')
      if (!w.hands.some(Boolean)) delete w.scrapTrip
    }
    if (chilling && w.hands[h]?.coldUntil != null) {
      chilling.linerBought = true
      done(s.ledger, 'staffLiners')
      w.hands[h].forOrder = chilling.id
      w.hands[h].forDay = s.day
    }
    if (task === '拖地' && floor > s.clean.floorTea)
      done(w, 'mopped', floor - s.clean.floorTea)
    if (task === '擦台') {
      if (s.clean.cloth > wet) {
        done(w, 'wipes')
        w.wipeContact = true
      } else delete w.wipeContact
    }
    if (task === '送回热垫' && !w.hands[h] && heating(s.slots[2], s.time))
      done(s.ledger, 'staffWarmLoads')
    if (task === '舀珍珠' && w.hands[h]?.pearls === priorPearls + 1) {
      done(s.ledger, 'staffPearls')
      if (id === '珍珠盒')
        s.ledger.staffTrayPearls = (s.ledger.staffTrayPearls ?? 0) + 1
    }
    if (id === '订茶' && s.money < cash) credit('tea')
    if (category && s.money < cash) {
      credit(category)
      if (category === 'milk') delete w.morningMilk
      const orders = (s.ledger.caseOrders ??= {})
      orders[category] =
        (orders[category] ?? 0) + Math.round((cash - s.money) * 100)
    }
    if (task === '奶盒入柜' && !s.hands[h])
      done(w, 'milkShelved')
    if (pocketActions.has(id) && s.hands[h]?.label) {
      const lifted = s.hands[h]
      const { milk, ice, pearls, sugar } = repairNeeds(lifted)
      if (sugar) w.repairSugar = sugar
      if (milk) w.repairMilk = true
      if (ice) w.repairIce = true
      if (pearls) w.repairPearls = true
      w.repairBay = pocketActions.get(id).bay
      w.packingOrder = s.hands[h].label.id
      w.pocketLift = s.time
      w.next = s.time + 0.4
    }
    // Lifting or returning a case replaces both hands as a unit.
    w.hands = s.hands
    if (task === '上压盖机' && s.shaker?.jobs[id]?.press)
      s.shaker.jobs[id].staffLoad = true
    if (task === '搬瓜箱' && w.hands[0]?.tool === '瓜箱') {
      w.lift = { at: s.time, level: crates(s.supply) }
      w.next = s.time + transferTime
    }
    if (sheets && !w.hands[h]) done(w, 'recycled', sheets)
    if (task === '瓜箱入筐' && !w.hands[0]) done(w, 'received')
    if (task === '订空杯' && s.cupDock?.eta) w.cupCases = (w.cupCases || 0) + 1
    if (task === '补空杯' && !w.hands[h]) {
      done(w, 'cupLoads')
      if (h === 1) w.doublePacks = (w.doublePacks || 0) + 1
    }
    if (id === '干珠架' && s.dry.count > dryBefore)
      done(w, 'dryShelved', s.dry.count - dryBefore)
    if (teaBefore)
      done(w, 'teaShelved', teaBefore - (w.hands[h]?.litres ?? 0))
    if (task === '送茶渣' && !w.hands[h]) done(w, 'teaWaste')
    if (task === '泡首桶' && !w.hands[h] && s.brew) {
      delete w.startTea
      w.firstLitres = s.batch / 1000
      credit('firstLitres', w.firstLitres)
      if (!s.autoLift) w.liftOpening = true
    }
    if (task === '手动续泡' && !w.hands[h] && s.brew) {
      done(w, 'refillLitres', s.batch / 1000)
      w.refillBatches = (w.refillBatches ?? 0) + 1
      if (!s.autoLift) w.liftRefill = true
    }
    if (task === '泡备茶' && !w.hands[h])
      done(w, 'reserveLitres', s.reserve.batch / 1000)
    if (task === '装预投仓' && !w.hands[h])
      done(w, 'teaLoaded', s.loader.packet.litres)
    if (task === '送厨余' && !w.hands[h]) {
      done(w, 'trashBags')
      if (w === s.staff) s.ledger.staffTrash = w.trashBags
    }
    if (task === '切柠檬') {
      const finished = s.citrus?.ready.length > pieces
      if (s.sliceMotor && (finished || s.citrus?.motor))
        done(s.ledger, 'prepperStarts')
      else if (finished) done(w, 'lemonLoads')
    }
    if (task === '上砧板' && !w.hands[h]) {
      w.fruitLoaded = (w.fruitLoaded ?? 0) + 1
      if (role === 'staff') credit('fruitLoaded')
      else recordOutput(w, role, 1, 0)
    }
    if ((task === '取盒分瓜' || task === '取盆分瓜') && w.hands[h]?.tool === '瓜盆') {
      w.hands[h].portionRun = true
      if (!w.hands[h].count) w.hands[h].loadFruit = true
    }
    if (task === '装盆' && w.hands[h]?.count) delete w.hands[h].loadFruit
    if (portionBefore && w.hands[h]?.count === portionBefore - 1) {
      done(s.ledger, 'staffFruitCups')
      w.next = s.time + 0.3
    }
    if (task === '补瓜' && s.melon > fruitBefore) {
      w.fruitMoved = (w.fruitMoved ?? 0) + s.melon - fruitBefore
      if (role === 'staff') credit('fruitMoved', s.melon - fruitBefore)
      else recordOutput(w, role, 0, s.melon - fruitBefore)
    }
    if (task === '瓜台铺冰' && s.ledger.fruitIce > chilled) {
      delete w.coolOnce
      done(s.ledger, 'staffFruitIce', s.ledger.fruitIce - chilled)
    }
    if (task === '补冰' && s.ice.bin > before) {
      w.refills = (w.refills ?? 0) + 1
      done(w, 'iceMoved', s.ice.bin - before)
    }
    if (
      (task === '接杯' || task === '再接一杯') &&
      id === 2 &&
      w.hands[h]?.label
    )
      w.nearPickups = (w.nearPickups ?? 0) + 1
    if (w.tapSolo === h && !w.hands[h]?.label) delete w.tapSolo
    if ((task === '接杯' || task === '再接一杯') && w.hands[h]?.label) {
      if (task === '接杯' && id === 2 && bridges(w)) w.tapSolo = h
      else delete w.tapSolo
      confirmPickup(s, w.hands[h], id)
    }
    if (task === '接杯') {
      if (id === 2 && warmPortion(s, w.hands[h])) w.warmPrep = true
      if (id === '接杯架' && w.hands[h]) {
        w.standLift = s.time
        w.next = s.time + 0.25
        w.standCups = (w.standCups ?? 0) + 1
      }
      const o = orderFor(s, w.hands[h])
      if (o && packing(w, o)) w.packingOrder = o.id
    }
    if (task === '换卷膜' && !w.hands[h]) done(w, 'filmLoads')
    if (task === '补袋入架' && !w.hands[h]) done(w, 'sleeves')
    if (task === '装袋' && !w.hands[h]) {
      w.packed = (w.packed ?? 0) + 1
      recordOutput(w, role, 0, 1)
      if (w.repairBay) {
        // Old saves only stored the bay for an ice-only repair.
        const ice = w.repairIce || (!w.repairMilk && !w.repairPearls && !w.repairSugar)
        // Earlier ledgers could only record one ingredient per repair.
        const d = s.ledger
        d.repairCups ??= (d.milkRepairs || 0) + (d.pearlRepairs || 0) + (d.iceRepairs || 0)
        done(d, 'repairCups')
        if (w.repairMilk) done(s.ledger, 'milkRepairs')
        if (w.repairPearls) done(s.ledger, 'pearlRepairs')
        if (w.repairSugar) {
          done(d, 'sugarRepairs')
          d.repairedPumps = (d.repairedPumps || 0) + w.repairSugar
        }
        if (ice) done(s.ledger, 'iceRepairs')
        if ([ice, w.repairMilk, w.repairPearls, w.repairSugar].filter(Boolean).length > 1)
          done(s.ledger, 'combinedRepairs')
      }
    }
    if (!w.hands[1]) {
      delete w.warmPrep
      delete w.repairBay
      delete w.repairIce
      delete w.repairPearls
      delete w.repairSugar
      delete w.repairMilk
    }
    if (!w.hands.some(Boolean)) delete w.packingOrder
    if (task === '提临期袋' && w.hands[h]?.cups?.length) {
      w.rushBay = id
      w.bagLift = s.time
      w.next = s.time + 0.3
    }
    if (task === '递临期袋' && !w.hands[h]) {
      const log = s.ledger
      done(log, 'rushBags')
      log.rushCups = (log.rushCups || 0) + carried
      delete w.rushBay
    } else if (task === '放回问题袋' && !w.hands[h]) delete w.rushBay
    else if (id === '出餐' && !w.hands[h]) {
      w.served++
      recordOutput(w, role, 1, 0)
    }
  } finally {
    s.hands = hands
    s.clean.hands = dirty
  }
}

// Guide and worker share the same eligibility check. Never promise that
// an unfinished or damaged drink can be handed off.
function stagingRow(s, w) {
  // The returning hot cup needs the same pad even while it looks empty.
  const pads = pickupRow(s, w)
  return w.warmPrep ? pads.filter((i) => i !== 2) : pads
}

export function handoffRow(s, o) {
  if (
    s.staff?.active &&
    s.staff.portionDuty &&
    o &&
    o.riderAt == null &&
    o.pickupAt == null &&
    (o.items ?? [o]).some(
      (line) => line && !line.done && learnedPortion(s, line),
    )
  )
    return stagingRow(s, s.staff)
  if (s.staff?.active && s.staff.bagging && o?.pickupAt != null)
    return stagingRow(s, s.staff)
  if (
    !s.staff?.active ||
    !o?.admin ||
    (o.items && !o.noIce) ||
    o.drink !== 'melon' ||
    o.qty < 5 ||
    o.pickupAt != null ||
    o.riderAt != null ||
    s.book.accepting
  )
    return
  return stagingRow(s, s.staff)
}
export function canFinish(s, c, o) {
  return !!s.staff && !!o && orderFor(s, c) === o
}

// A booked cup can wait on the assigned row before the worker starts
// the foam clock. The actual pickup still uses orderFor's time gate.
export function canStage(s, c, o) {
  if (!s.staff?.active || !o) return false
  if (o.pickupAt == null)
    return canFinish(s, c, o) && !portionBlock(s, c, itemFor(o, c.label.n))
  return orderFor(s, c, true) === o && !shortage(s, c, o) && !!destination(s, o)
}

// Suggest splitting the work only when the pickup row already holds a
// finishable cup. Leave stock for a concurrent draw at the other hand.
export function shareDairy(s, c, o) {
  const w = s.staff
  if (
    !w?.active ||
    !w.dairy ||
    !w.bagging ||
    !o ||
    (o.pickupAt == null && !bulk(o)) ||
    !c?.label ||
    c.label.id !== o.id ||
    c.lid ||
    c.dose ||
    s.open
  )
    return
  const line = itemFor(o, c.label.n)
  if (
    !line ||
    line.done ||
    (line.drink !== 'latte' && line.drink !== 'boba') ||
    !canStage(s, c, o) ||
    iceDelay(s, o, c)
  )
    return
  const need = additions(c, line)
  const scoops = missingPortion(s, c, line)
  if (!need.milk && !need.sugar && !scoops) return
  // A full-sugar cup can need two strokes. Leave enough for the next
  // pickup or the cups already carried, excluding metered chamber stock.
  const waiting = pickupRow(s, w).filter(
    (i) => !locked(s, i) && !s.shaker?.jobs[i] && orderFor(s, s.slots[i]),
  )
  if (!waiting.length) return
  if (need.sugar) {
    const owing = (cup) => {
      if (!cup?.label || cup.label.void || cup.lid) return 0
      const queued = [cup.nextDose, cup.dose].find((d) => d?.field === 'sugar')
      return Math.max(0, (cup.label.sugar || 0) - (queued?.to ?? cup.sugar ?? 0))
    }
    const reserve = Math.max(1, owing(w.hands[0]) + owing(w.hands[1]),
      ...waiting.map((i) => owing(s.slots[i])))
    if (s.syrup.left < need.sugar + reserve || syrupExpired(s) || tipMissing(s)) return
  }
  if (
    need.milk &&
    (s.kitchen.milk < 2 * need.milk || s.kitchen.milkUntil <= s.time)
  )
    return
  if (need.milk) return '鲜奶'
  if (need.sugar) return '糖泵'
  // The player and Amang share a scoop. Check availability from the
  // player's side, even if Amang could finish this cup himself.
  const { source } = selectPearls(s, c, scoops)
  if (!source) return
  const batch = source === '珍珠锅' ? s.kitchen.pot : s.kitchen.tray
  if (batch?.left >= scoops + 2) return source
}
