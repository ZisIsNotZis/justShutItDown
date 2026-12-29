import { scoopStage } from './wash-station.js'
import { discardPot } from './pearl-loss.js'
import { trayPrice, paperTrayHint } from './paper-marks.js'
import { loseFruit } from './fruit-loss.js'
import { walkPaper } from './paper-step.js'
import { requestRed, requestSpout, updateRedDuty } from './staff-red.js'
import { blackAction, blackStations } from './black-tea.js'
import { hostAction } from './reunion.js'
import { takeFruitLot, freeFruitSlot } from './lot-plan.js'
import { potWindow } from './pot-window.js'
import { pairOutlet, pairedDose } from './paired-dose.js'
import { scrapOrder, scrapPair } from './scrap-run.js'
import { orderCooling } from './staff-cooling.js'
import { chillFruit, fillJacket } from './fruit-cooling.js'
import {filmRack} from './film.js'
import { discardTank } from './tea-loss.js'
import { lineBag } from './cold-liner.js'
import {
  startLog,
  counterGesture,
  restoreCosts,
  worked,
  counterPrice,
  recordManualFlow,
} from './machine-log.js'
import { teachPortion } from './staff-pearls.js'
import { milkSlots, rotateMilk } from './milk-lots.js'
import { dockAction } from './rod-wash.js'
import { packed, unpack } from './unpack.js'
import { dateBucket } from './ice-batches.js'
import { advanceBags, migrateBags, receiveBags } from './bag-stock.js'
import {
  packAction,
  stowCup,
  drawCups,
  advanceLoose,
  shortage,
  migrateLoose,
  receiveCups,
  installTwinRack,
  unusedCup,
} from './cup-stock.js'
import { isBasket, citrusAction } from './citrus-stock.js'
import { washTray, cutCitrus, addCitrus, motorAction, advanceMotor } from './citrus-prep.js'
import { citrusMl, strikeMore } from './lemon.js'
import { sealBag, sealStations } from './bag-seal.js'
import { insertStraw, strawStations } from './straws.js'
import { buyBagScale } from './bag-scale.js'
import { cycleDaily, cycleMilk, cyclePearls } from './daily-limit.js'
import {
  freezeFront,
  iceKey,
  switchMaker,
  iceSteps,
  dialIce,
} from './counter-ice.js'
import { tipAction, advanceTip, tipDuty } from './sugar-tip.js'
import { measure, doseStatus, advanceDoses } from './counter-dose.js'
import { bookAction, isBookAction } from './handbook.js'
import { feedPad, installFeed, loadFeed, toggleFeed } from './lid-feed.js'
import { runoff, mopAction, restoreRunoff } from './runoff.js'
import { cardboard, equipmentPaper } from './cardboard.js'
import { pocketActions } from './bag-pocket.js'
import { boardLeft, dateStock, throughDay } from './melon-lots.js'
import { cycleSuggestion, clearSuggestion, adjustQuote } from './suggestions.js'
import { blend, advanceBlender } from './blender.js'
import { switchPrep, toggleMelonOrders } from './staff-fruit.js'
import { pairStart, pairError } from './paired.js'
import { requestTea } from './opening-tea.js'
import { assignMorningMilk } from './opening-milk.js'
import { pressPrepKey, plannedWater } from './prep-screen.js'
import { ruinedBag, discardCup } from './cup-waste.js'
import { meterAction } from './milk-meter.js'
import { recordDelivery, setLimit, cycleBudget, cycleMargin, toggleWait } from './intake.js'
import { scanSugar } from './sugar-head.js'
import { pearlStock, dryAction } from './pearl-stock.js'
import { switchSensor, scanCup, valvePrice } from './valve-sensor.js'
import {
  syrupAction,
  bottlePair,
  syrupStore,
  rackSize,
  doses,
  syrupExpired,
} from './syrup.js'
import { takeAdvance } from './cash.js'
import {
  heldDrinks,
  openGrip,
  monitorAction,
  resetMotion,
  sampleMotion,
  samplePrep,
} from './motion.js'
import { advanceWork } from './badge-work.js'
import { selectOffice } from './office.js'
import { setNozzle, rearm, switchScales } from './jug-meter.js'
import { fillRate, jugAction, advanceJug } from './jug.js'
import { dateDoser, singleCellActions, useDoser } from './ice-doser.js'
import { lidRack, capPad, reopen } from './lids.js'
import {
  milkStock,
  milkAction,
  cartonChoice,
  advanceMilk,
  drainMilk,
  openMilk,
} from './milk-stock.js'
import {
  advanceShaker,
  buyShaker,
  startShake,
  toggleBooking,
} from './shaker.js'
import { pourPad, handPour, decant } from './decant.js'
import { fruitWaste, emptyBin, wasteAction, callCleanup } from './waste.js'
import { boiler, heat, power, extraLitre, setWaterLimit, refillSwitch, waterLeft } from './boiler.js'
import { initialTeaStock, advanceStock, teaStockAction } from './tea-stock.js'
import {
  autoFeed,
  reserveKeys,
  feedKeys,
  reserveAction,
  advanceReserve,
  emptyReserve,
} from './reserve.js'
import {
  tapRate,
  loaderKeys,
  useLoader,
  lastBrewReview,
  loaderWait,
  fireLoader,
  drainTea,
  advanceBrew,
  brewAction,
  brewStatus, tankStage,
} from './brew.js'
import { twinAction } from './twin-ice.js'
import { overnightIce } from './ice-bank.js'
import { capacity as baseIce } from './ice-limits.js'
import { drainIce, iceStore, advanceIce, iceAction } from './ice.js'
import { casePolicy } from './case-budget.js'
import { recordRoster, relayAssignment } from './roster.js'
import { allHands } from './hands.js'
import {
  assign,
  hire,
  staffStep,
  hirePrepper,
  togglePacking,
  toggleDairy,
  toggleRefill,
  toggleFruit,
} from './staff.js'
import { sweepTicket } from './sweep-ticket.js'
import { locked, control, advancePress, triggerPress, rowInlet } from './press.js'
import { bayAction, bays, loadBags, pullCup } from './packing.js'
import { pack, bagRack, discardLast, handPack } from './packing.js'
import { line, request, changeTea, changeIce, changeSugar, addExtra } from './guests.js'
import {
  initialLayout,
  unavailable,
  padOpen,
  spareBench,
  worktop,
  stationPoint,
} from './layout.js'
import {
  menu,
  warmPad,
  wingPrice,
  wings,
  setLid,
  warmth,
  kitchen,
  advancePot,
  pearlDeadline,
  restTime,
  trayAction,
  carryPearls,
  scoopAction,
  progressDrop,
  preparePot,
  potControl,
  pour,
  volume,
  recipe,
  teaTarget,
  closeKitchen,
} from './drinks.js'
import {
  migrateDates,
  emptyTeaMl,
  teaExpired,
  cupExpired,
  clearFruit,
  withdrawFruit,
  fruitExpired,
  residueUntil,
  scoopExpired,
} from './freshness.js'
import {
  hygiene,
  tasks,
  advanceWash,
  washBoth,
  wash,
  cloth,
  wipe,
} from './hygiene.js'
import {
  buyEquipment,
  cutoff,
  startLedger,
  migrateDay,
  restoreCalls,
  settle,
} from './day.js'
import { newSupply, stockStations, stockAction, carrying } from './supply.js'
import {
  handleProduce,
  advanceCutter,
  switchCutter,
  newPrep,
  produceStations,
  washSeconds,
  closeProduce,
  fruitTrayAction,
} from './melon.js'
import {
  reprintMarked,
  rushPrice,
  schedulePrint,
  recoverPrinter,
  install,
  usePrinter,
  stick,
  handLabel,
  isDoubleLabel, doubleLabel,
  peelLabel,
  takeClip,
} from './labels.js'
import {
  pads,
  cup,
  tools,
  refillPad,
  refillPadAction,
  basinStripHand,
  fruitBlock,
  tipFruit,
  onPad,
  rack,
  fruit,
  gripStrikeBlock,
  pound,
} from './prep.js'
import {
  confirmFestival,
  customerBook,
  closeReservations,
  morning,
  demand,
  deliver,
  toggle,
} from './orders.js'
export function restore(s) {
  // A latched valve stays open. A held lever has no hand after reload.
  if (s.tapGrip) stopValve(s)
  for (const item of allHands(s)) {
    dateDoser(item, s.time)
    dateBucket(item, s.time)
  }
  for (const item of s.staff?.hands ?? []) dateBucket(item, s.time)
  migrateLoose(s)
  migrateBags(s)
  s.bin ??= emptyBin()
  s.boiler ??= boiler()
  s.leaves ??= initialTeaStock()
  s.dry ??= pearlStock()
  s.syrup ??= syrupStore()
  // Undated partial bottles from earlier versions start at migration.
  if (s.syrup.left > 0 && s.syrup.left < doses) s.syrup.opened ??= s.day
  s.ice ??= iceStore()
  s.staff ??= null
  // Both clocks must advance. A damaged timestamp must never spin the scheduler.
  for (const w of [s.staff, s.prepper]) {
    if (w == null) continue
    if (
      ![w.x, w.z, w.next].every(Number.isFinite) ||
      w.next < s.time - 1 ||
      w.next + 0.1 <= w.next ||
      !Array.isArray(w.hands) ||
      w.hands.length !== 2 ||
      !Array.isArray(w.dirty) ||
      w.dirty.length !== 2
    )
      throw Error('当班员工记录不完整')
  }
  s.press ??= null
  s.bays ??= Object.fromEntries(Object.keys(bays).map((id) => [id, null]))
  s.layout ??= { ...initialLayout }
  s.moving ??= null
  s.kitchen ??= kitchen()
  s.dairy ??= milkStock(s.day)
  rotateMilk(s.dairy.shelf)
  rotateMilk(s.dairy.dock)
  s.clean ??= hygiene()
  // Legacy pump timestamps belonged to this shift (including a first dose at t=0).
  if (s.kitchen.pumped != null) {
    if (s.phase !== 'closed') s.clean.tip ??= 'dirty'
    delete s.kitchen.pumped
  }
  restoreRunoff(s)
  s.wins ??= 0
  migrateDay(s)
  s.ledger ??= startLedger(s)
  // Sales are keyed by display name. Keep closed receipts intact, but do
  // not let a menu rename count as two drinks on an unfinished shift.
  if (s.phase !== 'closed' && s.ledger.sales) {
    const sales = s.ledger.sales
    for (const [old, key] of [['手打西瓜柠檬茶', 'melonLemon'], ['手打茉莉柠檬茶', 'lemon']]) {
      if (!sales[old]) continue
      const current = (sales[menu[key].name] ??= { cups: 0, cents: 0 })
      current.cups += sales[old].cups
      current.cents += sales[old].cents
      delete sales[old]
    }
  }
  s.ledger.pearlFlow ??= { partial: true }
  s.ledger.milkLots ??= { partial: true }
  s.ledger.milkFlow ??= { partial: true }
  // Older saves have no shift contact flag. Finished batches alone do
  // not identify their recipe, so use the longer program when uncertain.
  if (
    s.blender &&
    !s.blender.contact &&
    s.phase !== 'closed' &&
    (s.blender.mix ||
      s.blender.dirty ||
      (s.ledger.blends && !s.ledger.jarCycles))
  )
    s.blender.contact =
      s.blender.mix && !s.blender.mix.milk && !s.ledger.blends ? '果' : '奶'
  if (s.blender && !s.blender.register)
    s.blender.register = {
      from: s.day + Number(s.phase === 'closed'),
      partial: true,
      sold: 0,
      sales: 0,
    }
  s.history ??= []
  restoreCosts(s)
  restoreCalls(s)
  s.redStock ??= { count: 4, eta: null }
  s.supply ??= newSupply()
  dateStock(s)
  s.prep ??= newPrep()
  if (s.prep.rinds) s.prep.rindAt ??= s.time
  if (fruitWaste(s.bin)) s.bin.rindAt ??= s.time
  s.prep.catchDates ??= []
  while (s.slots.length < pads.length) s.slots.push(null)
  if (!s.book) {
    s.book = customerBook()
    install(s)
    if (s.phase === 'service') morning(s)
    else s.book.accepting = false
  }
  ;(s.book.off ??= {}).melonFoam ??= true
  s.book.off.pearlCloud ??= true
  s.book.off.blackLemon ??= true
  s.book.off.hotBlackLemon ??= true
  s.book.off.blackFoam ??= true
  s.book.off.blackCloud ??= true
  s.book.off.blackMilk ??= true
  s.book.off.blackPearl ??= true
  s.book.off.warmBlackMilk ??= true
  s.book.off.warmBlackPearl ??= true
  s.book.off.cloud ??= true
  s.book.off.lemon ??= true
  s.book.off.warmLemon ??= true
  s.book.off.warmLatte ??= true
  s.book.off.warm ??= true
  s.book.off.warmBoba ??= true
  s.book.off.hotPearl ??= true
  s.book.off.melonLemon ??= true
  s.book.off.pearlVelvet ??= true
  s.book.off.pearlSlush ??= true
  s.book.off.pearlPink ??= true
  s.book.off.pearlSunset ??= true
  if (s.blender) (s.book.off ??= {}).slush ??= true
  migrateDates(s)
  if (!s.printer) install(s)
  recoverPrinter(s)
  if (s.phase === "service" && !s.book.deliveries) recordDelivery(s, 0)
  return s
}
// New franchise deliveries use the same dock, hand and shelf states as
// replenishment. Leave existing saves and already stocked fixtures alone.
export function deliveredShop(seed) {
  const s = openingShop(seed)
  s.cartons = { 烧水机: 2, 珍珠锅: 2 }
  return s
}
export function openingShop(
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
) {
  const s = fresh()
  s.book.seed = seed
  s.supply.stock = 0
  s.supply.eta = 0
  s.supply.crates = 1
  dateStock(s)
  s.leaves.packets = 0
  s.leaves.eta = 0
  return s
}
export function fresh() {
  return restore({
    day: 1,
    time: 0,
    money: 30,
    served: 0,
    hands: [null, null],
    slots: [null, null, null],
    tea: 0,
    brew: 0,
    open: false,
    spill: 0,
    melon: 0,
    auto: false,
    repeat: 0,
    phase: 'prep',
  })
}
export function tick(s, dt, player, paired = false, body, peer) {
  if (s.phase === 'closed') return
  walkPaper(s, body ?? (Array.isArray(player) ? null : player), peer)
  if (paired && s.ledger.pairedTime != null) s.ledger.pairedTime += dt
  if (!s.staff && !s.prepper) return advance(s, dt)
  const end = s.time + dt
  while (true) {
    const worker =
      !s.staff || (s.prepper && s.prepper.next < s.staff.next)
        ? s.prepper
        : s.staff
    if (!worker || worker.next > end) break
    if (worker.next > s.time) advance(s, worker.next - s.time)
    if (worker === s.prepper) {
      const beforeWalk = worker.walked
      staffStep(s, operate, player, worker, body)
      if (s.monitor) samplePrep(s, worker.walked - beforeWalk)
      continue
    }
    const { walked, served, packed = 0 } = s.staff
    const reserve = s.ice.reserve
    const before = s.monitor && heldDrinks(s.staff),
      grip = s.monitor && openGrip(s.staff),
      opened = s.opener?.used
    staffStep(s, operate, player, worker, body)
    if (s.monitor)
      sampleMotion(
        s,
        s.staff.walked - walked,
        s.staff.served - served + (s.staff.packed ?? 0) - packed,
        reserve - s.ice.reserve,
        before,
        s.opener?.used !== opened,
        grip,
      )
  }
  if (end > s.time) advance(s, end - s.time)
}
function advance(s, dt) {
  if (s.monitor) advanceWork(s, dt)
  const end = s.time + dt
  const item =
    s.hands.find((c) => c?.drop) ?? s.partner?.hands.find((c) => c?.drop)
  if (!item) return advanceShop(s, dt)
  while (item?.drop && item.drop.at <= end) {
    const segment = Math.max(0, item.drop.at - s.time)
    advanceShop(s, segment)
    dt -= segment
    progressDrop(s, item, locked(s, item.drop.pad))
  }
  if (dt > 0) advanceShop(s, dt)
}
function advanceShop(s, dt) {
  if (!s.loader?.packet) return runShop(s, dt)
  // A ready reserve has priority over starting an eight-second infusion.
  autoFeed(s)
  const wait = loaderWait(
    s,
    s.open ? tapRate(s) : s.jug?.running ? fillRate : 0,
  )
  if (wait > dt) return runShop(s, dt)
  if (wait > 0) runShop(s, wait)
  fireLoader(s)
  if (dt > wait) runShop(s, dt - wait)
}
function runShop(s, dt) {
  // Re-scan the cup when the last of the old batch reaches it, before
  // advancing orders or lifting the reserve basket beyond that instant.
  if (s.open && s.sensor && s.autoFeed && s.tea && !s.reserve?.flow) {
    const emptyAt = s.tea / tapRate(s)
    if (emptyAt < dt && s.tea < dose(s.slots[1])) {
      advanceInterval(s, emptyAt)
      dt -= emptyAt
    }
  }
  advanceInterval(s, dt)
}
function advanceInterval(s, dt) {
  const cooking = potWindow(s, dt, restTime, pearlDeadline)
  autoFeed(s)
  const reading = s.sensor && s.open ? s.slots[1] : null
  const until = reading
    ? Math.min(
        reading.until ?? Infinity,
        s.book.queue.find((o) => o.id === reading.label?.id)?.due ?? s.time,
      )
    : Infinity
  demand(s, dt)
  const press = s.printer.pair
  if (press && (press.day !== s.day || s.time - press.at > 0.5)) delete s.printer.pair
  advanceDoses(s)
  advanceTip(s)
  chillFruit(s, dt)
  advanceCutter(s, dt)
  advanceMotor(s)
  if (s.prep.coldUntil <= s.time) delete s.prep.coldUntil
  advanceWash(s, dt)
  freezeFront(s, dt)
  advanceIce(s, dt)
  advancePot(s)
  advancePress(s, dt)
  advanceShaker(s)
  advanceBlender(s)
  const mini = s.supply.mini
  if (mini?.eta > 0) {
    mini.eta = mini.eta - dt < 1e-8 ? 0 : mini.eta - dt
    if (!mini.eta) mini.through = throughDay(s)
  }
  if (s.supply.eta > 0) {
    s.supply.eta = Math.max(0, s.supply.eta - dt)
    if (!s.supply.eta) s.supply.dockThrough = throughDay(s)
  }
  const sink = s.prep.sink
  if (sink)
    sink.remaining = sink.remaining - dt < 1e-8 ? 0 : sink.remaining - dt
  heat(s, dt)
  updateRedDuty(s)
  if (s.redStock?.eta > 0) s.redStock.eta = Math.max(0, s.redStock.eta - dt)
  advanceStock(s, dt)
  advanceLoose(s, dt)
  advanceBags(s, dt)
  if (s.bagDock?.eta) s.bagDock.eta = Math.max(0, s.bagDock.eta - dt)
  if (s.cupDock?.eta) s.cupDock.eta = Math.max(0, s.cupDock.eta - dt)
  if (s.dry.eta !== null) s.dry.eta = Math.max(0, s.dry.eta - dt)
  advanceMilk(s, dt)
  advanceBrew(s, dt)
  // If the outlet empties in the same step as the reserve basket lifts,
  // only the time after BOTH events belongs to the feed pipe.
  const lifting = s.reserve?.autoLift && s.reserve.brew > 0
  const availableFeed = lifting ? Math.max(0, dt - s.reserve.brew) : dt
  advanceReserve(s, dt)
  if (lifting && !s.reserve.brew) autoFeed(s, availableFeed)
  const jugTime = s.jug?.running ? s.tea / fillRate : null
  rowInlet(s, true)
  advanceJug(s, dt)
  rowInlet(s)
  if (jugTime != null && !s.tea)
    autoFeed(s, Math.min(availableFeed, Math.max(0, dt - jugTime)))
  if (s.wings)
    for (const i of wings) {
      const c = s.slots[i]
      if (warmPad(c, s.time, dt)) worked(s, c, '双热垫')
    }
  if (!s.open) warmPad(s.slots[1], s.time, dt)
  if (!s.open || (!dt && !s.tea && s.reserve?.flow)) return
  const available = Math.min(
    dt,
    Math.max(0, Math.min(until, s.teaDate ?? Infinity) - (s.time - dt)),
  )
  const cup = s.slots[1]
  const target = s.auto && cup ? teaTarget(cup) : Infinity
  // The meter counts everything through the nozzle, including spilled tea.
  // Fall back to the current cup for older saves made during a pour.
  if (s.auto) s.valveRemaining ??= dose(cup)
  const flow = Math.min(
    s.auto ? s.valveRemaining : Infinity,
    s.tea,
    available * tapRate(s),
    cup ? Math.max(0, target - cup.tea) : Infinity,
  )
  if (s.auto) s.valveRemaining -= flow
  const accepted =
    cup && !cup.lid ? Math.min(flow, Math.max(0, 500 - volume(cup))) : 0
  if (cooking && accepted)
    s.ledger.machineLog.pot.parallel += Math.min(cooking, accepted / tapRate(s))
  if (s.auto && accepted > 0) worked(s, cup, '定量阀')
  if (accepted && !s.auto) recordManualFlow(s, cup, accepted)
  if (accepted && cup.coolAt) delete cup.coolAt
  if (accepted && cup.black) cup.mixedTea = true
  if (cup) cup.tea += accepted
  if (accepted && s.teaDate != null)
    cup.until = Math.min(cup.until ?? Infinity, s.teaDate)
  // A fitted reader is exposed even when the operator disables auto-start.
  if (s.sensor != null && flow - accepted > 1e-8) s.clean.sensorSmear = 2
  runoff(s, flow - accepted)
  // A 3000 ml batch dispensed in short frames can leave picolitre rounding dust.
  s.tea = s.tea - flow < emptyTeaMl ? 0 : s.tea - flow
  // Treat sub-nanolitre frame rounding as contact with the automatic cutoff.
  if (
    s.time >= until ||
    teaExpired(s) ||
    !s.tea ||
    (s.auto && (s.valveRemaining < 1e-8 || cup?.tea >= target - 1e-8))
  ) {
    const pourTime = flow / tapRate(s)
    const remaining = s.valveRemaining
    stopValve(s)
    if (!s.tea) {
      const fed = autoFeed(
        s,
        Math.min(availableFeed, Math.max(0, dt - pourTime)),
      )
      if (
        fed &&
        reading &&
        reading === cup &&
        s.time < until &&
        remaining > 1e-8 &&
        !scanCup(s, cup)
      ) {
        // Only the uninterrupted, metered dose may bridge batches. Never
        // queue a restart for a later brew or erase an earlier expiry.
        s.valveRelay = true
        s.valveRemaining = remaining
        s.open = true
        return
      }
    }
    warmPad(cup, s.time, dt - pourTime)
    if (s.auto)
      s.valveStop = {
        seq: (s.valveStop?.seq ?? 0) + 1,
        ok: !!cup && !cup.lid && Math.abs(cup.tea - target) < 1e-7,
        day: s.day,
        at: s.time,
      }
  }
}
// Real-time inputs and staff share nozzle ownership. act also serves
// as the instantaneous rules primitive for isolated recipe simulations.
export function operate(s, id, h, contact, otherActor, batchedPour, rosterDay) {
  return act(s, id, h, contact, otherActor, batchedPour, true, rosterDay)
}
export function act(
  s,
  id,
  h,
  contact = 0.1,
  otherActor = false,
  batchedPour = false,
  realtime = false,
  rosterDay,
) {
  if (typeof id === 'number' && !padOpen(s, id)) return '设备占着这里，先挪台'
  const citrusSource = id
  if (id === '只夹自切' || id === '急拆柠檬') id = '柠檬片'
  const forBag = id === '按袋取盖'
  if (forBag) {
    if (s.hands[h]) return '用空手取盖'
    id = '封杯'
  }
  const single =
    typeof id === 'string' &&
    id.startsWith('单格') &&
    singleCellActions.includes(id.slice(2))
  if (single) {
    if (s.hands[h]?.tool !== '冰斗') return '先拿冰斗'
    id = id.slice(2)
  }
  if (id === '喊清运' && s.phase !== 'closed') return callCleanup(s)
  if (s.moving && otherActor && unavailable(s, id)) return '搭档正搬台'
  if (s.moving && !otherActor) return '双手搬台中 · F 放下'
  if (s.phase === 'closed') {
    if (id !== '次日') return '今天已经打烊'
    // Older saves could close with fruit in a hand or the basin.
    for (const item of allHands(s))
      if (item?.tool === '整瓜') item.washed = false
    if (s.prep.sink) s.prep.sink.remaining = washSeconds
    delete s.outlets
    // Match the front-counter camera reset on Enter, including headless day changes.
    delete s.stance
    delete s.dosePose
    s.day++
    delete s.book.remaining
    delete s.book.milkLimit
    delete s.book.pearlLimit
    delete s.book.concessions
    delete s.book.departures
    delete s.book.runners
    if (s.prepPage) s.prepPage = 'orders'
    if (s.meter) s.meter.ready = 0
    s.syrup.full = rackSize
    s.syrup.empty = 0
    delete s.syrup.delivery
    resetMotion(s)
    advanceLoose(s, Infinity)
    advanceBags(s, Infinity)
    if (s.bagDock) s.bagDock.eta = 0
    if (s.cupDock) s.cupDock.eta = 0
    if (s.dry.eta !== null) s.dry.eta = 0
    advanceMilk(s, Infinity)
    if (s.leaves.eta !== null) s.leaves.eta = 0
    if (s.redStock?.eta > 0) s.redStock.eta = 0
    s.ice = { ...iceStore(), bin: 0, reserve: s.ledger.iceNight?.after ?? baseIce }
    if (s.maker) s.maker = { on: false, progress: 0 }
    s.time = s.tea = s.melon = s.served = 0
    if (s.supply.mini?.eta > 0)
      s.supply.mini = { eta: 0, through: throughDay(s) }
    if (s.supply.eta > 0) {
      s.supply.eta = 0
      s.supply.dockThrough = throughDay(s)
    }
    s.phase = 'prep'
    s.ledger = startLedger(s)
    install(s)
    return '早七点 · 后门制冰机提桶补冰'
  }
  if (id === '双列杯架') return installTwinRack(s)
  if (id === '双瓶归架' || id === '双取白瓶' || id === '双瓶换糖') return bottlePair(s, id)
  if (id === '双抽杯') {
    if (s.hands.some(Boolean)) return '双手都空着才能抽两杯'
    if (s.clean.hands.some(Boolean)) return '先洗手'
    if (shortage(s, 2)) return shortage(s, 2)
    const stocked = Math.min(s.cupStock || 0, 2)
    for (const hand of [0, 1]) act(s, '取杯', hand, contact, otherActor)
    return (
      '左右手各一杯 · ' +
      (stocked === 2 ? '包内取用' : stocked ? '补 ¥0.30' : '¥0.60')
    )
  }
  if (
    s.hands[h]?.atBlender ||
    (s.hands[1 - h]?.atBlender &&
      (id === '手中加瓜' ||
        id === '手中加冰' ||
        pairStart(id) != null ||
        handPour(id) ||
        s.hands[h]?.tool === '珍珠勺'))
  )
    return '杯子还在搅拌机上'
  if (isDoubleLabel(id)) return doubleLabel(s, id)
  if (pairOutlet(id)) {
    if (s.hands.some(c => c?.drop?.hand != null)) return '等珍珠落稳再松手'
    return counterGesture(s, id, () => pairedDose(s, pairOutlet(id), h))
  }
  const dosing = s.hands[h]?.dose
  const otherDose = s.hands[1 - h]?.dose
  if (
    dosing &&
    !(realtime && dosing.field !== 'tea' && (id === '糖泵' || id === '读签头'))
  )
    return doseStatus(s, s.hands[h])
  if (
    otherDose &&
    (pairStart(id) != null ||
      handPour(id) ||
      id === '手中加瓜' ||
      id === '手中加冰' ||
      id === '手中落珠')
  )
    return doseStatus(s, s.hands[1 - h])
  if (s.hands.some((c) => c?.drop?.hand != null)) return '等珍珠落稳再松手'
  if (id === '双口出冰' || id === '装双口') return twinAction(s, id, h)
  if (id === '洗手池')
    return s.hands[h] ? '洗手池只洗手，工具点后面的冲洗槽' : wash(s, h)
  if (id === '双杯回收') {
    if (!scrapPair(s)) return '两杯都隔夜、污染或到期才可一起回收 · 单杯用左右键'
    for (const hand of [0, 1]) {
      discardCup(s, s.hands[hand])
      s.hands[hand] = null
      s.clean.hands[hand] = true
    }
    return '回收两杯 · 对准清洗站按空格洗双手'
  }
  if (id === '双手洗净') return washBoth(s)
  if (isBookAction(s, id, h)) return bookAction(s, id, h)
  if (packed(s, id)) return unpack(s, id, h)
  if (packed(s, '烧水机') && ['补水开关', '按单烧水', '续烧一升', '补到三升'].includes(id)) return '先拆烧水机外箱'
  if (
    packed(s, '珍珠锅') &&
    ['珍珠份量', '珍珠搅拌器', '珍珠提篮器', '清锅', '珍珠拌糖'].includes(id)
  )
    return '先拆珍珠锅外箱'
  const left = pairStart(id)
  if (left != null) {
    const taking = id.startsWith('双取')
    const error = pairError(s, left, taking)
    if (error) return error
    const touched =
      taking &&
      s.clean.hands.some((dirty, h) => dirty && !s.slots[left + h].lid)
    for (const hand of [0, 1]) act(s, left + hand, hand, contact, otherActor)
    if (touched) return '脏手碰到的杯口已标红，回收后洗手'
    if (s.shaker?.jobs[left] || s.shaker?.jobs[left + 1])
      return '已放稳 · 绿灯再取'
    return taking ? '一手一杯，端稳了' : '两杯放稳了'
  }
  const spot = refillPad(id)
  if (spot != null) {
    if (locked(s, spot) || s.shaker?.jobs[spot]) return '等设备松开'
    if (id.startsWith('签瓜')) {
      if (basinStripHand(s) !== h) return '双手分拿瓜盆和连签'
      if (s.clean.hands.some(Boolean)) return '先洗净双手'
      const target = s.slots[spot]
      if (!unusedCup(target)) return '只扫干净无签的新空杯'
      const label = s.hands[1 - h].strip[0]
      const preview = { ...target, label }
      if (!sweepTicket(s, preview)) return '先核对连签，废签退回标签机'
      const melon = recipe(label).fruit
      if (melon) {
        const block = fruitBlock(s, h, target, spot)
        if (block) return block
      }
      const result = stick(s, 1 - h, target)
      return melon ? result + ' · ' + tipFruit(s, h, target, spot) : result
    }
    if (id.startsWith('排签')) {
      const stack = s.hands[h]
      const paper = s.hands[1 - h]
      if (stack?.tool !== '五连杯' || !stack.count || paper?.tool !== '标签' || !paper.count)
        return '双手分拿五连杯和连签'
      if (s.clean.hands.some(Boolean)) return '先洗净双手'
      if (s.slots[spot]) return '等这一格腾空'
      const l = paper.strip[0]
      if (!l || !sweepTicket(s, {label: l})) return '先核对连签，废签退回标签机'
      onPad(s, spot, h)
      return stick(s, 1 - h, s.slots[spot])
    }
    return refillPadAction(s, spot)
  }
  const c = s.hands[h]
  if (id === '卷膜架') {
    if (!s.shaker?.feed?.film?.spare && c?.tool !== '卷膜') return '架上没卷，去压盖开关买'
    return filmRack(s, h)
  }
  if(id==='另买卷膜') return filmRack(s,h,false,true)
  if(id==='改装封膜') return filmRack(s,h,true)
  if(id==='压盖开关' && (c?.tool==='卷膜'||(h===1 && s.shaker?.feed?.film)))return filmRack(s,h)
  if(c?.tool==='卷膜') return Object.hasOwn(feedPad,id)?loadFeed(s,id,h):'拿卷膜点空盖仓，或放回压盖开关处'
  if (id === '撤余奶') return drainMilk(s, h)
  if (id === '装洗棒座' || id === '原位洗棒' || id === '开启自洗棒' || id === '关闭自洗棒') return dockAction(s, id, h)
  if (/^清废袋[0-4]$/.test(id)) {
    if (c?.tool !== '打包袋' || c.cups.length !== Number(id.at(-1)) || !c.used)
      return '袋内杯数变了，重新确认'
    if (c.cups.length ? !ruinedBag(s, c) : !s.clean.hands[h])
      return '检查袋内余杯，已停'
    return discardLast(s, c, h)
  }
  if (
    typeof id === 'number' &&
    worktop(id) === '后台' &&
    [
      '捣棒',
      '珍珠勺',
      '端珠盒',
      '冰斗',
      '瓜盆',
      '定量奶壶',
      '分茶壶',
      '杯盖',
    ].includes(c?.tool)
  )
    return '上层珍珠架挡着，先取出杯子'
  if (id === '捣棒沿壁' || id === '捣棒中心') {
    if (c?.tool !== '捣棒') return '先拿捣棒'
    c.edge = id === '捣棒沿壁'
    return c.edge
      ? '沿壁捶皮 · 只捶加冰柠檬杯'
      : '中心取汁 · 西瓜四下，冰柠檬两下'
  }
  if (
    warmth(c, s.time) &&
    [
      '加冰',
      '糖泵',
      '读签头',
      '鲜奶',
      '珍珠锅',
      '珍珠盒',
      '柠檬片',
      '加瓜',
      '摇匀',
    ].includes(id)
  )
    return '热饮请直接封杯，不摇不加料'
  if (id === '揭盖') return reopen(s, h)
  if (id === '派洗糖嘴' || id === '派装糖嘴') return tipDuty(s,id,h)
  if (c?.tool === '糖嘴' || id === '洗糖嘴' || (id === '糖泵' && !c))
    return tipAction(s, id, h)
  if (c?.tool === '拖把' || id === '拖把' || id === '地面积茶')
    return mopAction(s, id, h)
  if (c?.tool === '纸板捆' || id === '旧纸板' || equipmentPaper.has(id))
    return cardboard(s, id, h)
  if (pocketActions.has(id)) return pullCup(s, pocketActions.get(id), h)
  if (typeof id === 'number' && s.shaker?.jobs[id]) return '夹具还没松，等绿灯'
  if (id === '按签装奶' && c?.tool !== '定量奶壶') return '先拿定量奶壶'
  if (c?.tool === '定量奶壶' || id === '定量奶壶') return meterAction(s, id, h)
  if (c?.tool === '分装勺') return '这只手正在分装'
  if (c?.tool === '珍珠勺')
    return locked(s, id) ? '锤头还没抬起' : scoopAction(s, h, id)
  if (c?.tool === '端珠盒' || id === '端珠盒')
    return locked(s, id) ? '锤头还没抬起' : carryPearls(s, id, h)
  const dest = handPour(id) ? '手中' : pourPad(id)
  if (dest != null)
    return decant(s, h, dest, contact, id.startsWith('细倒'), batchedPour)
  if (carrying(s)) {
    if (id === '取瓜' || id === '入筐') return stockAction(s, '入筐')
    if (id === '收货') return stockAction(s, id)
    return '搬着瓜箱，点空筐入库或放回后门'
  }
  if (
    isBasket(c) ||
    id === '收柠檬' ||
    id === '柠檬架' ||
    (id === '洗瓜' && s.citrusStock?.place === 'sink')
  )
    return citrusAction(s, h, id)
  if (id === '取餐复秤') return buyBagScale(s, h)
  if (id === '收袋' || id === '订袋') return receiveBags(s, id, h)
  if (id === '整摞袋' || id === '撑袋架' || c?.tool === '袋摞')
    return loadBags(s, id, h)
  if (
    [
      '算缺口',
      '错峰取餐',
      '货架感应',
      '装备料屏',
      '看备料',
      '看明早',
      '看余签',
      '回订单',
      '固定合算',
    ].includes(id)
  )
    return pressPrepKey(s, h, id)
  if (id === '街坊作证') return hostAction(s,h)
  if (id === '接校庆' || id === '推校庆')
    return c ? '空手回复校庆询单' : confirmFestival(s, id === '接校庆')
  if (id === iceKey) return switchMaker(s, h)
  if (Object.hasOwn(iceSteps, id)) return dialIce(s, h, id)
  if (id === '保口碑') return toggleWait(s, h)
  if (id === '预留机动') return cycleMargin(s, h)
  if (id === '快档接单') return cycleBudget(s, h, true)
  if (id === '按时接单') return cycleBudget(s, h)
  if (typeof id === 'string' && /^(待交限|团交限)[0248]$/.test(id))
    return setLimit(s, h, Number(id.slice(3)), id.startsWith('团交限'))
  if (typeof id === 'string' && /^收备料款[0-9]+$/.test(id))
    return takeAdvance(s, h, Number(id.slice(4)))
  if (typeof id === 'string' && /^小叶接(0|5|30|100)$/.test(id))
    return selectOffice(s, id, h)
  if (typeof id === 'string' && id.startsWith('共珠')) return cyclePearls(s, id.slice(2), h)
  if (typeof id === 'string' && id.startsWith('共奶')) return cycleMilk(s, id.slice(2), h)
  if (typeof id === 'string' && id.startsWith('限售'))
    return cycleDaily(s, id.slice(2), h)
  if (typeof id === 'string' && /^加杯[0-9]+$/.test(id))
    return addExtra(s, Number(id.slice(2)), h)
  if (typeof id === 'string' && /^换茶[0-9]+$/.test(id))
    return changeTea(s, Number(id.slice(2)), h)
  if (typeof id === 'string' && /^改糖[0-9]+$/.test(id))
    return changeSugar(s, Number(id.slice(2)), h)
  if (typeof id === 'string' && /^改冰[0-9]+$/.test(id))
    return changeIce(s, Number(id.slice(2)), h)
  if (typeof id === 'string' && id.startsWith('让价'))
    return c ? '空手操作菜单' : adjustQuote(s, id.slice(2))
  if (typeof id === 'string' && id.startsWith('推荐'))
    return c ? '空手操作菜单' : cycleSuggestion(s, id.slice(2))
  if (typeof id === 'string' && /^(上架|下架)/.test(id)) {
    if (c) return '空手操作菜单'
    const key = id.slice(2)
    if (!Object.hasOwn(menu, key)) return '没有这款饮品'
    if (menu[key].blended && !s.blender && id.startsWith('上架'))
      return '先装搅拌机'
    const off = (s.book.off ??= {})
    off[key] = id.startsWith('下架')
    if (s.book.remaining) delete s.book.remaining[key]
    for (const o of s.book.queue) if (o.drink === key) delete o.heldTeaLimit
    if (s.book.suggest) {
      clearSuggestion(s, key)
      for (const [from, to] of Object.entries(s.book.suggest))
        if (to === key && off[key]) clearSuggestion(s, from)
    }
    return menu[key].name + (off[key] ? '已下架，已接订单照做' : '重新上架')
  }
  if (
    ['糖瓶架', '白糖瓶', '加急换糖', '糖浆交接'].includes(id) ||
    c?.tool === '糖瓶'
  )
    return syrupAction(s, id, h)
  if (
    c?.tool === '干珠盒' ||
    ['收干珠', '赊干珠', '订干珠', '干珠架'].includes(id)
  )
    return dryAction(s, id, h)
  if (id === '杯签感应' && c?.tool !== '抹布') return switchSensor(s, h)
  if (id === '排茶') return drainTea(s, h, contact, s.hands === s.prepper?.hands)
  if (
    id === '搅拌机' ||
    id === '冲洗搅拌机' ||
    id === '加装洗缸' ||
    id === '接杯架'
  )
    return blend(s, id, h)
  if (id === '压盖开关') return toggleFeed(s, h)
  if (id === '装压盖') return installFeed(s, h)
  if (id === '摇茶机')
    return c
      ? '空手点设备牌'
      : s.shaker && h === 1
        ? toggleBooking(s)
        : buyShaker(s)
  if (id === '店员珍珠' || (id === '店员奶糖' && c && !c.tool))
    return teachPortion(s, h)
  if (id === '店员奶糖') return c ? '空手点分工牌' : toggleDairy(s, h === 1)
  if (id === '开早订奶') return assignMorningMilk(s, h)
  if (id === '店员订奶') {
    if (c) return '先腾一只手'
    if (!s.prepper) return '先请小禾'
    s.prepper.milkOrders = h === 0
    if (h === 1) delete s.prepper.morningMilk
    if (h === 1) return '小禾：不再订奶，已经买的我照收。'
    s.prepper.milkDuty = true
    return '小禾：接单后我订奶、收奶。差六杯以内买小盒，不赊账。'
  }
  if (id === '店员收奶') {
    if (c) return '空手点分工牌'
    if (!s.prepper) return '先请小禾'
    s.prepper.milkDuty = !s.prepper.milkDuty
    if (!s.prepper.milkDuty) {
      s.prepper.milkOrders = false
      delete s.prepper.morningMilk
    }
    return s.prepper.milkDuty
      ? '小禾：奶到我来搬，你记得订。'
      : '小禾：手上的放好，下一趟你来。'
  }
  if (id === '店员订瓜') return c ? '空手点订瓜牌' : toggleMelonOrders(s)
  if (id === '店员备瓜') return c ? '空手点分工牌' : switchPrep(s, h === 1)
  if (id === '店员煮珠') {
    if(c)return '先腾一只手'
    if(!s.prepper)return '先请小禾'
    s.prepper.potDuty=h===0
    return h===0?'小禾：我看签煮珠，你开水。干珠另派。':'小禾：锅交给你，记得搅开、提篮和拌糖。'
  }
  if(id==='店员干珠'){
    if(c)return '先腾一只手'
    if(!s.prepper)return '先请小禾'
    s.prepper.dryDuty=h===0
    return h===0?'小禾：接了单缺干珠我订，整盒五块，不赊。':'小禾：手上的干珠先退回，剩下你接手。'
  }
  if (id === '店员接红茶') return requestSpout(s, h)
  if (id === '店员红壶') return requestRed(s, h)
  if (id === '开早首桶') return requestTea(s, h)
  if (id === '茶单范围') {
    if (c) return '空手点分工牌'
    if (!s.prepper) return '先请小禾'
    if (!s.prepPage) return '先装备料屏，小禾才能合算已接单'
    s.prepper.teaQueue = !s.prepper.teaQueue
    return s.prepper.teaQueue
      ? '小禾：全队一起算。管茶、叫货照原分工。'
      : '小禾：只看队首，已经投的茶照泡。'
  }
  if (id === '店员管茶') {
    if (c) return '空手点分工牌'
    if (!s.prepper) return '先请小禾'
    if (h === 1) {
      s.prepper.teaSupply = !s.prepper.teaSupply
      return s.prepper.teaSupply
        ? '小禾：茶包不够我叫货，最后一组就去搬。'
        : '小禾：余盒退回后场，补架交还给你。'
    }
    s.prepper.teaDuty = !s.prepper.teaDuty
    if (!s.prepper.teaDuty) delete s.prepper.handBrew
    return s.prepper.teaDuty
      ? '小禾：我清茶渣，有单排过期茶，有预投仓就看单补茶。'
      : '小禾：手上的处理完，茶桶归你。'
  }
  if (id === '等客擦台') {
    if (c) return '空手点分工牌'
    if (!s.prepper) return '先请小禾'
    const w = s.prepper
    w.idleWipe = !w.idleWipe
    if (!w.idleWipe) return '小禾：等客时我不擦了。'
    return w.active
      ? '小禾：接单开着、手头没单，我就擦台。来单先还布。'
      : '小禾休息中 · 复工后等客擦台'
  }
  if (id === '店员清皮' || (id === '喊常清' && s.phase !== 'closed')) {
    if (c && id === '店员清皮') return '空手点分工牌'
    if (!s.prepper) return '先请小禾'
    if (h === 1 && id === '店员清皮') {
      s.prepper.recycle = !s.prepper.recycle
      return s.prepper.recycle
        ? '小禾：送厨余捎十张，满架或空闲攒够三十张我单跑。'
        : '小禾：手里这捆送完，纸板归你。'
    }
    s.prepper.autoClean = !s.prepper.autoClean
    if (!s.prepper.active)
      return s.prepper.autoClean
        ? '小禾休息中 · 复工后负责清运'
        : '已撤清运分工'
    return s.prepper.autoClean
      ? '小禾：满桶或有味我来倒，瓜勺到期我送洗，收摊再洗缸擦台拖地。'
      : '小禾：手里的送完，下一桶归你。'
  }
  if (id === '店员分瓜') {
    if (c) return '空手点分工牌'
    const w = s.prepper
    if (!w) return '先请小禾上班'
    const key = h ? 'fruitRight' : 'fruitLeft'
    w[key] = !w[key]
    return (h ? '右排' : '左排') + (w[key] ? '空杯贴好签，小禾来分瓜' : '分瓜交还店主')
  }
  if (id === '店员补瓜') return c ? '空手点分工牌' : toggleFruit(s)
  if (id === '店员收废杯') return scrapOrder(s,h)
  if (id === '店员保冷') return orderCooling(s, h)
  if (id === '店员补冰') return c ? '空手点排班牌' : toggleRefill(s, h === 1)
  if (id === '临期先递') {
    if (c) return '空手点排班牌'
    if (!s.staff) return '先请阿满'
    s.staff.rushDuty = !s.staff.rushDuty
    return s.staff.rushDuty
      ? '阿满：团单亮紫牌，我空手就去递。'
      : '阿满：已经提的送完，下一袋你来。'
  }
  if (id === '店员冰袋') {
    if (c) return '空手点排班牌'
    if (!s.staff) return '先请阿满'
    s.staff.coldDuty = !s.staff.coldDuty
    return s.staff.coldDuty
      ? '阿满：预订两杯起的同款冰沙，我跑后场备冰袋。'
      : '阿满：备冰袋交给你，已经装冰的我会放好。'
  }
  if (id === '店员装袋') return c ? '空手点排班牌' : togglePacking(s, h === 1)
  if (id === '空台接杯') {
    if (c) return '空手点排班牌'
    if (!s.staff) return '先请阿满'
    const pair = spareBench(s)
    if (!pair) return '等设备放稳再派空台'
    s.staff.benchDuty = !s.staff.benchDuty
    return s.staff.benchDuty
      ? '阿满：' + worktop(pair[0]) + '空台也归我。搬完台，我跟着空位走。'
      : '阿满：空台留给你暂放。'
  }
  if (id === '阀旁接杯') {
    if (c) return '空手点排班牌'
    if (!s.staff) return '先请阿满'
    s.staff.nearTap = !s.staff.nearTap
    if (s.staff.nearTap && s.staff.assignment === relayAssignment)
      return '阿满：绿垫落单我手扣，凑成对就送双头。左排照接。'
    return s.staff.nearTap
      ? '阿满：阀右边绿垫也归我，原来那排照接。'
      : '阿满：阀边留给你。'
  }
  if (id === '接杯区域') return c ? '空手点排班牌' : assign(s, h === 1)
  if (
    id === '工位路程' ||
    id === '接杯明细' ||
    id === '当班手环' ||
    id === '动线屏' ||
    id === '动线留样'
  )
    return c ? '空手操作动线屏' : monitorAction(s, id, h)
  if (id === '代订留款') return c ? '空手点排班牌' : casePolicy(s, h === 0)
  if (id === '店员补杯') {
    if (c) return '空手点排班牌'
    if (!s.prepper) return '先请小禾'
    if (h === 1) {
      s.prepper.cupOrders = !s.prepper.cupOrders
      if (s.prepper.cupOrders) s.prepper.cupDuty = true
      return s.prepper.cupOrders
        ? '小禾：缺到二十六只，我去订三包。'
        : '小禾：只搬杯，不再下单。'
    }
    s.prepper.cupOrders = false
    s.prepper.cupDuty = !s.prepper.cupDuty
    return s.prepper.cupDuty
      ? '小禾：你订杯，我从后场搬。'
      : '小禾：手里这包放好就停。'
  }
  if (id === '请备料员') return c ? '空手点排班牌' : hirePrepper(s, h === 1, rosterDay)
  if (id === '请店员') return c ? '空手点排班牌' : hire(s, h === 1, rosterDay)
  if (locked(s, id)) return '锤头还没抬起'
  if (id === '整排自启' || id === '定时洗锤' || id === '单杯感应' || id === '偏心锤头' || id === '联动泵' || id === '五杯锤' || id === '洗锤头')
    return c ? '先腾一只手' : control(s, id, h)
  if (id === '切配机') return c ? '空手点切配牌' : switchCutter(s)
  if (id === '弃板瓜') {
    if (c) return '先空手'
    if (!s.prep.board) return '砧板上没有瓜'
    const n = boardLeft(s.prep.board)
    loseFruit(s.ledger, 'board', n)
    s.prep.discarded += n
    s.prep.board = null
    s.clean.hands[h] = true
    return '报废 ' + n + ' 份 · 去洗手'
  }
  if (id === '扎袋' || id === '厨余桶' || c?.tool === '厨余袋')
    return wasteAction(s, id, h)
  if (id === '读签秤') return switchScales(s, h)
  if (id === '定量壶嘴') return setNozzle(s, h)
  if (c?.tool === '分茶壶' && c.doseLeft != null && typeof id === 'number')
    return rearm(s, h)
  if (c?.tool === '抹布' && (id === '壶座' || id === '大口阀'))
    return wipe(s, id, c)
  if (
    c?.tool === '分茶壶' ||
    id === '壶座' ||
    id === '大口阀' ||
    id === '取净壶'
  )
    return jugAction(s, id, h)
  if (id === '清洗站') return wash(s, h)
  if (id === '抹布') return cloth(s, h)
  if (c?.tool === '抹布') return wipe(s, id, c)
  if (
    s.clean.hands[h] &&
    [
      '取杯',
      '茶包',
      '小茶包',
      '退半升',
      '半升档',
      '整升档',
      '备茶桶',
      '备茶下放',
      '备桶提篮器',
      ...feedKeys,
      '收茶',
      '泡茶',
      '切瓜',
      '接瓜盒',
      '加瓜',
      '加冰',
      '制冰机',
      '四份冰',
      '保冷冰',
      '封杯',
      '左盖仓',
      '右盖仓',
      '暴锤',
      '切柠檬',
      '续切柠檬',
      '装电切', '电切一颗', '电切满盘',
      '柠檬片',
      '捶皮',
      '捣棒',
      '瓜盆',
      '五连杯',
      '出餐',
      '窗口',
      '洗瓜',
      '鲜奶',
      '奶架',
      ...milkSlots,
      '收奶',
      '糖泵',
      '读签头',
      '珍珠锅',
      '珍珠拌糖',
      '珍珠盒',
      '摇匀',
    ].includes(id)
  )
    return '这只手碰过垃圾，去右侧清洗站洗手'
  if (c?.tool === '红茶包' && !blackStations.includes(id))
    return '拿红茶包点后场红壶或退回原架'
  if (blackStations.includes(id)) {
    if (s.clean.hands[h] && c?.tool !== '红茶包') return '先洗手'
    if (s.clean.hands[h] && id !== '红茶包') return '先退包洗手'
    return blackAction(s, id, h, realtime)
  }
  if (id === '收杯' || id === '订杯') return receiveCups(s, id, h)
  if (id === '整包杯' || (id === '取杯' && c?.tool === '整包杯'))
    return packAction(s, h)
  if (['装电切', '电切一颗', '电切满盘', '停电切'].includes(id))
    return motorAction(s, h, id)
  if (id === '撤盘冲洗') return washTray(s, h)
  if (id === '切柠檬' || id === '续切柠檬')
    return cutCitrus(s, h, id === '续切柠檬')
  if (
    id === '冰斗' ||
    id === '冰斗排水' ||
    id === '冰斗扩格' ||
    c?.tool === '冰斗'
  ) {
    if (s.clean.hands[h]) return '先洗手'
    return useDoser(s, id, h, single)
  }
  if (milkSlots.includes(id)) {
    if (
      c?.tool === '奶盒' ||
      s.dairy.shelf[milkSlots.indexOf(id)]?.through < s.day
    )
      return milkAction(s, '奶架', h)
    return cartonChoice(s, id, h)
  }
  if (c?.tool === '奶盒' || ['订奶', '订小奶', '奶架', '收奶'].includes(id))
    return milkAction(s, id, h)
  if (loaderKeys.includes(id)) return useLoader(s, id, h)
  if (reserveKeys.includes(id)) return reserveAction(s, id, h)
  if (c?.tool === '茶包' && id === '泡茶') return brewAction(s, id, h)
  if (
    ['茶包', '小茶包', '退半升', '半升档', '整升档', '收茶', '订茶'].includes(id) ||
    ['茶包', '湿茶包', '茶盒'].includes(c?.tool)
  )
    return teaStockAction(s, id, h)
  if (s.clean.cycle && (id === '捶皮' || id === '暴锤' || id === '捣棒'))
    return '捣棒还在清洗'
  if (Object.hasOwn(sealStations, id))
    return sealBag(s, sealStations[id].bay, h)
  if (Object.hasOwn(strawStations, id))
    return insertStraw(s, strawStations[id].bay, h)
  if (Object.hasOwn(bays, id)) return bayAction(s, id, h)
  if (Object.hasOwn(feedPad, id)) return loadFeed(s, id, h)
  if (id === '封杯' && (!c || c.tool === '杯盖')) return lidRack(s, h, forBag)
  if (c?.tool === '杯盖') {
    if (s.clean.hands[h]) return '先洗手'
    if (typeof id === 'number') return capPad(s, h, id)
    return '拿盖点杯垫，剩盖退回封杯台'
  }
  if (id === '打包袋') return s.clean.hands[h] && !c ? '先洗手' : bagRack(s, h)
  if (c?.tool === '打包袋') {
    if (id === '袋内取放') return handPack(s, h)
    if (id === '倒掉') return discardLast(s, c, h)
    if (s.clean.hands[h] && !(typeof id === 'number' && !s.slots[id]))
      return '清空袋子再洗手'
    if (id === '制冰机') return lineBag(s, c)
    if (typeof id === 'number') {
      const empty = !s.slots[id]
      const result = pack(s, c, id)
      return (empty && startShake(s, id)) || result
    }
    if (id === '窗口' || id === '出餐') {
      const first = line(s)[0]
      if (
        id === '窗口' &&
        first &&
        c.cups.length &&
        c.cups[0].label.id !== first.id
      )
        return '排头是 #' + first.id + '，其他单请走出餐口'
      return deliver(s, c, h, s.hands, id === '窗口')
    }
    return '拿袋扫过同单杯，点空垫取回末杯'
  }
  if (stockStations.includes(id)) return stockAction(s, id)
  if (
    !c &&
    s.clean.hands[h] &&
    (id === '存瓜' || id === '取瓜' || id === '取小瓜')
  )
    return '先洗手再拿整瓜'
  if (produceStations.includes(id)) return handleProduce(s, id, h)
  if (c?.tool === '整瓜') return c.washed ? '洗好的瓜放砧板' : '整瓜先放洗瓜池'
  if (c?.tainted && id !== '倒掉' && typeof id !== 'number')
    return c.tainted === '退杯' ? '客退杯，请回收' : '杯口污染，请回收'
  if (cupExpired(s, c) && !c.stale && id !== '倒掉' && typeof id !== 'number')
    return '杯内原料到期，请回收'
  if (c?.stale && id !== '倒掉' && typeof id !== 'number')
    return '隔夜饮品，放到回收口'
  if (typeof id === 'string' && id.startsWith('手中揭签')) return peelLabel(s, h, id)
  if (id === '手中贴签') return handLabel(s, h)
  if (id === '手中加瓜') return tipFruit(s, h)
  if (id === '接瓜盒' || (id === '加瓜' && c?.tool === '瓜盆'))
    return fruitTrayAction(s, id, h)
  if (id === '加瓜' && c?.tool === '冰桶') return fillJacket(s, h)
  if (id === '撤临期瓜') return withdrawFruit(s, h, freeFruitSlot(s, h))
  if (id === '加瓜' && !c) {
    if (fruitExpired(s)) return clearFruit(s)
    if (s.clean.scoop === 'dirty') {
      s.clean.scoop = 'held'
      s.clean.scoopUse = (s.clean.scoopUse ?? 0) + 1
      s.hands[h] = { tool: '瓜勺' }
      return '取下瓜勺 · 送右侧清洗站'
    }
    return s.clean.scoopWash
      ? '瓜勺' + scoopStage(s.clean)
      : s.clean.scoop === 'held'
        ? s.prepper?.hands[0]?.tool === '瓜勺' ? '小禾正把瓜勺送去侧槽' : '瓜勺已取下'
        : '瓜勺干净 · 拿杯点加瓜'
  }
  if (id === '加瓜' && c?.tool === '瓜勺') {
    s.hands[h] = null
    s.clean.scoop = 'dirty'
    return '瓜勺放回，仍需送洗'
  }
  if (typeof id === 'string' && id.startsWith('选签')) return takeClip(s, h, id)
  if (id === '补鞋印签') return reprintMarked(s, h)
  if (id === '折签盒') {
    if (s.foldTray) return paperTrayHint(s)
    if (s.hands[h]) return '空手安装折签盒'
    if (s.money < trayPrice) return '折签盒需要 ¥' + trayPrice
    buyEquipment(s, '折签盒', trayPrice * 100)
    s.foldTray = true
    delete s.paperCreases
    return paperTrayHint(s)
  }
  if (id === '急单先印') {
    if (s.rushPrinter) return '急单先印已启用 · 已出纸的签不动'
    if (s.hands[h]) return '空手加装急单先印'
    if (s.money < rushPrice) return '急单先印需要 ¥' + rushPrice
    buyEquipment(s, '急单先印', 100 * rushPrice)
    s.rushPrinter = true
    schedulePrint(s)
    return '急单先印 · 截止早的先出纸'
  }
  if (id === '标签机') return usePrinter(s, h)
  if (c?.tool === '标签' && typeof id === 'number')
    return stick(s, h, s.slots[id])
  if (c?.tool === '冰桶' && typeof id === 'number') return '先去加冰台倒冰'
  if (typeof id === 'number') {
    if (id === 1 && s.sensor && !c && s.slots[id]) stopValve(s)
    if (s.clean.hands[h] && s.slots[id] && !c && !s.slots[id].lid) {
      if (s.ledger.street) s.ledger.street.touches++
      s.slots[id].tainted = true
      onPad(s, id, h)
      return '脏手碰了杯口，这杯得倒掉'
    }
    const empty = !s.slots[id]
    const result = onPad(s, id, h)
    if (id === 3 && s.press?.trigger) {
      if (empty && s.slots[3]) return triggerPress(s) || result
      if (!s.slots[3] && s.press.single) s.press.stop = true
    }
    if (
      id === 1 &&
      empty &&
      s.sensor &&
      s.slots[1] &&
      !c?.tool &&
      !s.clean.hands[h]
    )
      return toggleValve(s)
    return (empty && startShake(s, id)) || result
  }
  if (tools.includes(id)) return rack(s, id, h)
  if (c?.tool === '冰桶' && ['倒掉', '制冰机', '加冰'].includes(id))
    return iceAction(s, id, h)
  if (c?.tool) return '请先把' + c.tool + '放回架上'
  switch (id) {
    case '补到三升':
      return extraLitre(s, h, true)
    case '续烧一升':
      return extraLitre(s, h)
    case '按单烧水':
      return setWaterLimit(s, h, plannedWater(s))
    case '补水开关':
      return refillSwitch(s, h)
    case '烧水机':
      return power(s, h)
    case '珍珠盒':
    case '洗珍珠盒':
      return trayAction(s, c, id, h)
    case '珍珠份量':
    case '珍珠搅拌器':
    case '珍珠提篮器':
      return potControl(s, id, h)
    case '清锅':
      if (s.staff?.task === '舀珍珠' && s.staff.progress > 0)
        return '等阿满收勺再清锅'
      if (c) return '先放下杯子'
      if (s.kitchen.pot.stage === 'empty') return '锅是干净的'
      discardPot(s)
      s.kitchen.pot = kitchen().pot
      return '已关火，余料报废，锅洗净'
    case '鲜奶':
      if (!c) return openMilk(s)
      return counterGesture(s, id, () => realtime && !c.tool ? measure(s, id, c) : pour(s, c, id))
    case '珍珠拌糖':
      if (c) return '空手拌糖'
      return s.kitchen.pot.stage === 'coating'
        ? preparePot(s, h)
        : '这锅不用再拌'
    case '珍珠锅':
      if (!c && s.kitchen.pot.stage === 'ready') return scoopAction(s, h, id)
      return c ? pour(s, c, id) : preparePot(s, h)
    case '扩容仓':
    case '洗退冰槽':
    case '撤冰清洗':
    case '保冷冰':
    case '四份冰':
    case '制冰机':
    case '加冰':
      return iceAction(s, id, h)
    case '读签头':
      return counterGesture(s, id, () => realtime && c && !c.tool ? measure(s, id, c) : scanSugar(s, c))
    case '糖泵':
      if (!c) return '用拿杯的那只手'
      return counterGesture(s, id, () => realtime && !c.tool ? measure(s, id, c) : pour(s, c, id))
    case '手中捣果':
    case '手中捶皮': {
      const block = gripStrikeBlock(s, h)
      if (block) return block
      const edge = id === '手中捶皮'
      if (!!s.hands[1 - h].edge !== edge) return '捣棒落点已变，松开再捣'
      const hit = edge ? '捶皮' : '暴锤'
      if (!strikeMore(c, hit)) return '这边不用再捣了'
      if (s.time - s.clean.rodStrike < 0.24 - 1e-9) return '等捣棒抬起'
      return pound(s, c, undefined, hit, 'grip')
    }
    case '摇匀':
      return c ? pour(s, c, id) : '用拿杯的那只手'
    case '取杯':
      if (c) return stowCup(s, h)
      if (shortage(s, 1)) return shortage(s, 1)
      s.hands[h] = cup()
      if (drawCups(s, 1)) return '架上还剩 ' + s.cupStock + ' 只 · 用完按只买'
      advanceLoose(s, 0)
      return '到手一只空杯'
    case '取茶渣':
    case '自动提篮':
    case '泡茶':
      return brewAction(s, id, h)
    case '茶阀':
    case '小流量':
      return toggleValve(s, id === '小流量' && !s.auto)
    case '窗口': {
      const first = line(s)[0]
      if (!first || !c) return request(s, first)
      if (c.label && c.label.id !== first.id)
        return '排头是 #' + first.id + '，其他单请走出餐口'
      return deliver(s, c, h, s.hands, true)
    }
    case '计件器':
      if (s.counterInstalled)
        return '计件器在线 · 按住 B 再按 0 查当班，T 看周账'
      if (s.money < counterPrice) return '计件器需要 ¥' + counterPrice
      buyEquipment(s, '计件器', counterPrice * 100)
      s.counterInstalled = true
      s.ledger.machineLog = startLog(s, s.ledger.purchases)
      return '计件器装好了 · 按住 B 再按 0 查当班'
    case '双热垫':
      if (s.wings) return '茶阀左右两垫 · 料齐敞口升温，绿灯取杯压盖'
      if (wings.some((i) => s.slots[i])) return '先腾空茶阀左右两个杯垫'
      if (s.money < wingPrice) return '双热垫需要 ¥' + wingPrice
      buyEquipment(s, '双热垫', wingPrice * 100)
      s.wings = true
      return '两侧热垫装好了 · 移开第一杯，阀下接下一杯'
    case '定量阀':
      if (s.auto) return '按杯签定量，无签默认 300 ml'
      if (s.open) return '先关茶阀再安装'
      if (s.money < valvePrice) return '还得再攒攒'
      buyEquipment(s, '定量阀', valvePrice * 100)
      s.auto = true
      return '装好了 · 高音到量，低音没接准。转身做下一杯吧'
    case '接单开关':
      if (s.time >= cutoff) return '已过 21 点，交完余单就收工'
      if (s.phase === 'prep') {
        morning(s)
        return s.book.queue.length
          ? '开门啦！第一单已出签'
          : s.book.off?.melon
            ? '已开门 · 西瓜茉莉下架，小叶没下单'
            : '已开门 · 今天只接散单和预订'
      }
      return toggle(s)
    case '打烊':
      if (s.book.queue.length) return '先交齐订单，出餐口上方可暂停新单'
      const todo = tasks(s)
      if (todo.length)
        return '收尾 · ' + todo.slice(0, 3).join('、') + '（Tab 查全部）'
      const prev = s.prep.discarded
      delete s.blackPot
      s.ledger.drainedWater = waterLeft(s)
      s.boiler = boiler()
      overnightIce(s)
      drainIce(s)
      delete s.prep.coldShift
      delete s.prep.coldUntil
      loseFruit(s.ledger, 'counterLeft', s.melon)
      loseFruit(s.ledger, 'catchLeft', s.prep.catchDates.length)
      loseFruit(s.ledger, 'boardLeft', boardLeft(s.prep.board))
      closeProduce(s)
      if (syrupExpired(s, s.day + 1)) s.ledger.replaceSyrup = s.syrup.left
      closeKitchen(s)
      s.ledger.closingFruit = s.prep.discarded - prev
      const review = lastBrewReview(s)
      if (review) s.ledger.lastBrew = review
      s.ledger.closingTea = Math.round(s.tea + (s.reserve?.tea || 0))
      emptyReserve(s)
      discardTank(s, s, 'closing')
      s.tea = s.melon = 0
      s.fruitDates = []
      delete s.washUntil
      s.teaDate = null
      if (s.ledger.cupSupply)
        Object.assign(s.ledger.cupSupply, {
          rack: s.cupStock || 0,
          dock: s.cupDock?.packs || 0,
          transit: !!s.cupDock?.eta,
          loads: s.prepper?.cupLoads || 0,
          doubles: s.prepper?.doublePacks || 0,
        })
      recordRoster(s)
      if (s.prepper) {
        s.ledger.prepper = {
          ...(s.prepper.milkShelved
            ? { milkShelved: s.prepper.milkShelved }
            : {}),
          ...(s.prepper.pots ? {pots:s.prepper.pots,potScoops:s.prepper.potScoops}:{}),
          ...(s.prepper.dryShelved ? { dryShelved: s.prepper.dryShelved } : {}),
          ...(s.prepper.teaShelved ? { teaShelved: s.prepper.teaShelved } : {}),
          ...(s.prepper.teaWaste ? { teaWaste: s.prepper.teaWaste } : {}),
          ...(s.prepper.reserveLitres
            ? { reserveLitres: s.prepper.reserveLitres }
            : {}),
          ...(s.prepper.redBrews ? { redBrews: s.prepper.redBrews } : {}),
          ...(s.prepper.redLifts ? { redLifts: s.prepper.redLifts } : {}),
          ...(s.prepper.refillBatches ? {
            refillBatches: s.prepper.refillBatches,
            refillLitres: s.prepper.refillLitres,
          } : {}),
          ...(s.prepper.firstLitres ? { firstLitres: s.prepper.firstLitres } : {}),
          ...(s.prepper.teaLoaded ? { teaLoaded: s.prepper.teaLoaded } : {}),
          ...(s.prepper.recycled ? { recycled: s.prepper.recycled } : {}),
          ...(s.prepper.mopped ? { mopped: s.prepper.mopped } : {}),
          ...(s.prepper.wipes ? { wipes: s.prepper.wipes } : {}),
          ...(s.prepper.trashBags ? { bags: s.prepper.trashBags } : {}),
          ...(s.prepper.received ? { received: s.prepper.received } : {}),
          ...(s.prepper.lemonLoads ? { lemonLoads: s.prepper.lemonLoads } : {}),
          loaded: s.prepper.fruitLoaded ?? 0,
          moved: s.prepper.fruitMoved ?? 0,
        }
        delete s.prepper
      }
      s.ledger.staffLoaded = s.staff?.fruitLoaded ?? 0
      s.ledger.staffFruit = s.staff?.fruitMoved ?? 0
      s.ledger.staffIce = s.staff?.iceMoved ?? 0
      if (s.staff?.filmLoads) s.ledger.staffFilmLoads = s.staff.filmLoads
      if (s.staff?.sleeves) s.ledger.staffSleeves = s.staff.sleeves
      if (s.staff?.nearPickups) s.ledger.nearPickups = s.staff.nearPickups
      if (s.staff?.standCups) s.ledger.standCups = s.staff.standCups
      s.ledger.staffPacked = s.staff?.packed ?? 0
      s.ledger.staffCups = s.staff?.served ?? (s.ledger.prepper ? null : 0)
      s.staff = null
      closeReservations(s)
      return settle(s)
    case '倒掉':
      if (c) s.clean.hands[h] = true
      s.hands[h] = null
      return discardCup(s, c)
  }
  if (!c) return '用拿杯的那只手操作'
  if (id === '出餐') return deliver(s, c, h)
  if (c.lid) return '已封杯'
  if (id === '加瓜' && !c.fruit) {
    if (volume(c) + 100 > 500) return '杯子装不下了'
    if (fruitExpired(s)) return '空手点加瓜清掉过期瓜'
    if (!s.melon)
      return s.prep.catchDates.length
        ? '砧板右侧取接瓜盒，端来点加瓜台补料'
        : '得先切瓜'
    const side = h ? -1 : 1
    if (s.clean.scoopWash) return '瓜勺' + scoopStage(s.clean) + '，等归架或用瓜盆'
    if (s.clean.scoop === 'held') return '瓜勺已取下，先送洗或用瓜盆'
    if (scoopExpired(s)) return '瓜勺残留到期 · 空手取勺送洗，或改用瓜盆'
    const until = takeFruitLot(s, c, s.fruitDates)
    s.clean.scoopUntil = residueUntil(s.clean.scoopUntil, s.time, { until })
    s.clean.scoop = 'dirty'
    s.clean.scoopUse = (s.clean.scoopUse ?? 0) + 1
    const scoop = !s.hands[1 - h] && !s.clean.hands[1 - h]
    c.dropFruit = {
      day: s.day,
      at: s.time,
      side,
      pad: '加瓜' + h + '/' + s.melon,
      ...(scoop
        ? {
            bin: stationPoint(s, '加瓜').slice(),
            portions: s.melon,
            use: s.clean.scoopUse,
          }
        : {}),
    }
    s.melon--
    return fruit(c, until)
  }
  if (id === '柠檬片') {
    if (c.lemon) return '已经夹过七片了'
    if (volume(c) + citrusMl > 500) return '杯子装不下了'
    return addCitrus(s, c, citrusSource)
  }
  if (id === '暴锤' || id === '捶皮') {
    if (allHands(s).some((x) => x?.tool === '捣棒'))
      return '捣棒正拿着呢，放回架上再用'
    return pound(s, c, undefined, id)
  }
  if (id === '封杯') setLid(c, true, s.time, h ? -1 : 1)
  return ''
}

function dose(cup) {
  return Math.max(0, teaTarget(cup) - (cup?.tea ?? 0))
}
export function holdTap(s, seat, h, fine = false) {
  if (s.auto || s.open || s.tapGrip) return '先看阀门，按住只管手动开阀'
  if (s.hands[h]) return '腾一只手再按住红阀'
  const result = operate(s, fine ? '小流量' : '茶阀', h, 0.1, !!s.partner && s.mover !== seat)
  if (!s.open) return result
  s.tapGrip = { seat, h }
  return (fine ? '小流量 · ' : '') + '松开空格关阀'
}
// Tightening is one-way for this grip. Repeat keys must never toggle the valve.
export function easeTap(s, seat) {
  if (!s.open || s.auto || s.tapGrip?.seat !== seat || s.trickle) return false
  s.trickle = true
  return true
}
export function releaseTap(s, seat) {
  if (!s.tapGrip || s.tapGrip.seat !== seat) return false
  stopValve(s)
  return true
}
function stopValve(s) {
  delete s.tapGrip
  delete s.tapSeat
  s.open = false
  delete s.trickle
  delete s.valveRelay
  delete s.valveRemaining
}
function toggleValve(s, fine = false) {
  if (s.open) {
    if (fine && !s.trickle) {
      s.trickle = true
      return '收小了 · 再点关阀'
    }
    stopValve(s)
    return '关阀'
  }
  if (tankStage(s, s.time)) return brewStatus(s)
  if (s.auto && s.slots[1]?.label && menu[s.slots[1].label.drink]?.black)
    return '红茶签杯请去制冰机旁的红壶接茶'
  if (s.sensor) {
    const issue = scanCup(s, s.slots[1])
    if (issue) return issue
  }
  if (s.jug?.running) return '先关下面的大口阀'
  if (s.brew || s.steepedAt != null) return brewStatus(s)
  if (teaExpired(s)) return '这桶茶已到期，清滤篮后投新茶包'
  if (!s.tea) {
    // Two seats may start a refill and place a cup in the same frame.
    // Arm only against a live inlet, never a promised future brew.
    if (s.sensor) autoFeed(s)
    if (!s.reserve?.flow) return '没茶了，拿茶包点茶桶'
    if (!s.sensor) return '备茶下放中 · 等首股茶入桶'
  }
  if (s.auto) s.valveRemaining = dose(s.slots[1])
  s.open = true
  if (fine) {
    s.trickle = true
    return '小流量补茶 · 再点关阀'
  }
  return s.sensor ? '识别杯签 · 接茶中，拿走就停' : '开阀，记得关！'
}
