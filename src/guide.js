import { looseMilk, milkDose, splitMilkPairs } from './milk-portions.js'
import { coldAfterHeat, incomingScoop, spareWing } from './heat-handover.js'
import { redInterval } from './red-interval.js'
import { manualPrompt } from './tap-coach.js'
import { queuedSugar } from './counter-dose.js'
import { sugarNeed } from './sugar-head.js'
import { menuBlock } from './daily-limit.js'
import { storageLimit } from './ice-limits.js'
import { trainedWing, warmPortion } from './staff-pearls.js'
import { tipHint } from './sugar-tip.js'
import { morningMilk } from './opening-milk.js'
import { redCovered } from './staff-red.js'
import { blackGuide, blackStage } from './black-tea.js'
import { storedPortions } from './melon.js'
import { fruitHint, freeFruitSlot, rushSlices } from './lot-plan.js'
import { refillAdvice, secondsPerLitre } from './boiler.js'
import { shortCup, tapWarning } from './valve-risk.js'
import { filmBlock } from './film.js'
import { readyStrip } from './labels.js'
import { projectedSlush, nextBagBay } from './cold-liner.js'
import { nextMilkHand } from './milk-lots.js'
import { firstBatch, doorHint } from './opening-note.js'
import { twinGuide, preferFront } from './twin-ice.js'
import { pearlNeed } from './pearl-pass.js'
import { selectPearls } from './pearl-source.js'
import { bookingRelay, finishWhileFilling } from './booking-relay.js'
import { potJob } from './staff-pot.js'
import { dryPlan, pearlPlan, pearlBatch } from './pearl-plan.js'
import { mixReceiver } from './mix-receiver.js'
import { clearSocket, mainSocket, scoopStage } from './wash-station.js'
import { packed, unpackHint } from './unpack.js'
import {
  handoffDeadline,
  earlyHandoff,
  tailAdvice,
  urgentCup,
  urgentPair,
} from './rush-bag.js'
import { emptyingGuide } from './cup-waste.js'
import { availableCups, shortage } from './cup-stock.js'
import { basketGuide, collectBasket, citrusListed, rinsing } from './citrus-stock.js'
import { line as windowLine } from './guests.js'
import { staleCitrus, citrusOverflow, citrusWait } from './citrus-prep.js'
import { gripStrikeBlock } from './prep.js'
import { melonHits, lemonHint, strikesLeft } from './lemon.js'
import { canSeal } from './bag-seal.js'
import { strawStock, refillText, strawOrder, missingStraws } from './straws.js'
import { betweenOrders } from './between-orders.js'
import { pairedPickup } from './paired-pickup.js'
import { teaJob } from './staff-tea.js'
import { weightHold, weightText } from './bag-scale.js'
import { fruitDocked, freePad, padOpen, worktop } from './layout.js'
import { earlyExchange, syrupExpired } from './syrup.js'
import { feedStation, shakerPads, waitingFor } from './shaker.js'
import { feedBlock, feedName, lidTicket } from './lid-feed.js'
import { meterStep } from './milk-meter.js'
import { scaleError } from './jug-meter.js'
import { jugCapacity, fillRate } from './jug.js'
import { mopGuide } from './runoff.js'
import { rackFull } from './cardboard.js'
import {
  shareDairy,
  handoffRow,
  canFinish,
  canStage,
  standOrder,
  repairPlan,
} from './staff.js'
import { pairGuide } from './pair-guide.js'
import { bucketHeld, binSize } from './ice.js'
import { relay } from './relay-guide.js'
import { readyReserve } from './reserve.js'
import { packetGuide, planBackup, teaPlan } from './tea-plan.js'
import {
  canDrainMilk,
  milkWaitHint,
  canBorrow,
  exposureLeft,
  shelfSize,
  receivingMilk,
  milkPurchase,
  openMilkGap,
  milkLead,
  smallMilkPrice,
  milkPrice,
} from './milk-stock.js'
import { fruitShortfall, needsPeelRun, melonPurchase } from './staff-fruit.js'
import { visibleOffer } from './office.js'
import { cratePrice, leadTime } from './supply.js'
import { boardLeft, yieldOf, nextShelf, preferBasket, shortForConsignment } from './melon-lots.js'
import { fruitWaste, fill, binLimit, rindHint } from './waste.js'
import { bucketWater } from './ice-batches.js'
import { iceTicket, spentDoser, hasDoser, planCells } from './ice-doser.js'
import {
  advanceBlender,
  blendSeconds,
  rinseTime,
  strokeTime,
} from './blender.js'
import { slushLife, cubeLife, slushLabel } from './cup-ice.js'
import { teaLitres, teaRackSpace, teaInTransit } from './tea-stock.js'
import { prepDemand, queuePrep } from './prep-screen.js'
import {
  dryLead,
  boxPrice,
  dryShortage,
  dryCredit,
  shelfLimit,
} from './pearl-stock.js'
import { openingLitres } from './opening-tea.js'
import { liftQueue, liftWarning, tankStage } from './brew.js'
import {
  withdrawalStep,
  teaExpired,
  fruitExpired,
  scoopExpired,
  cupExpired,
  flagged,
} from './freshness.js'
import {
  foamWindow,
  itemFor,
  canRefresh,
  canTopUp,
  slushWindow,
  iceNeeded,
  slushLeft,
  floatBase,
  brokenLayers,
  volume,
  errorFor,
  ingredientError,
  heating,
  warmHint,
  wings,
  warmth,
  atTemperature,
  hotEnough,
  warmSeconds,
  recipe,
  description,
  shakeCount,
  shakeGoal,
  shakeable,
  teaTarget,
  pearlDeadline,
  reachTime,
  fallTime,
  catchError,
} from './drinks.js'
import {
  startRow,
  rowSize,
  inPlannedRow,
  rowStep,
  blank,
  fruitRow,
  rowMachine,
  fillRowStep,
  washBeforeRow,
  singlePressStep,
  stageCitrus,
  cutPlan,
} from './stage-guide.js'
import { handLabelBlock, nextLabel } from './labels.js'
import { locked } from './press.js'
import { blocked, pouringMilk } from './decant.js'
import {
  handPick,
  insertBlock,
  redPocket,
  replacePocket,
  reheatPocket,
  refreshPocket,
  returnedPocket,
  coldRisk,
} from './packing.js'
import {
  bulk,
  capacity,
  iceDelay,
  checkSeconds,
  checkAt,
  expiryAdvice,
  coolsBeforeCheck,
  bagTarget,
  pickupRisk,
  cartonRisk,
  milkRisk,
  checkAdvice,
  schedule,
} from './pickup.js'
import { cutoff } from './day.js'

// Leave the two pads nearest the ice bin unobstructed. Only recommend a
// full run if the rest of this booking fits, including the final cup in hand.
const slushPads = [10, 11, 12]
function rawSlush(s, c, partial = false) {
  return (
    slushLabel(c?.label) &&
    !c.label.void &&
    !c.lid &&
    !c.blended &&
    !c.stale &&
    !c.tainted &&
    !cupExpired(s, c) &&
    (!c.ice || ((partial || c.ice === 3) && slushLife(c, s.time) >= 1)) &&
    c.fruit &&
    !c.milk &&
    !c.pearls &&
    c.sugar === 1 &&
    Math.abs(c.tea - recipe(c.label).tea) <= recipe(c.label).tolerance + 1e-6
  )
}
// Before pouring, the cubes keep melting. Each second spent waiting
// buys less than a second on the finished drink. Use exactly the same
// age model as the motor and include the other trips through this jar.
function slushTiming(s, o, c) {
  if (
    o?.pickupAt == null ||
    o.items ||
    o.qty > 4 ||
    c.ice !== 3 ||
    !rawSlush(s, c)
  )
    return
  const check = checkAt(s, o)
  const motor = strokeTime + blendSeconds(c)
  // Only count cups known to still need the motor. A finished cup in
  // someone's hand, on the stand or waiting for a bag needs no second run.
  const waiting = new Set()
  for (const base of [...s.slots, ...s.hands]) {
    const label = base?.label
    if (
      label?.id === o.id &&
      label.n !== c.label.n &&
      !base.blended &&
      !flagged(s, base) &&
      !itemFor(o, label.n)?.done
    )
      waiting.add(label.n)
  }
  const more = Math.min(o.left - 1, waiting.size)
  const tail =
    strokeTime + checkSeconds + more * (motor + strokeTime + rinseTime)
  for (let wait = 0; wait <= Math.ceil(check - s.time); wait++) {
    const start = s.time + wait
    const life = slushLife(c, start)
    const end = Math.max(check, start + motor + tail)
    if (c.until <= end || o.due <= end) return
    if (life <= tail) return ['倒掉', '这杯先打撑不到核单 · 可换新冰重做']
    if (start + motor + life > end + 1e-8)
      return wait
        ? [null, '现在打会提前化 · 约 ' + wait + ' 秒后再倒料，先看其他杯']
        : undefined
  }
}
// With automatic rinsing both hands can stay full until the current drink
// is in the bag. Always return to the empty labelled cup when the motor stops.
function slushRelay(s, o, bay, hand) {
  // A loaded stand catches the blend even if we walk away to fetch ice.
  const dockedPearls = s.blender?.cup && o && recipe(o)?.pearls
  const b = s.blender
  if (
    !b ||
    (!dockedPearls && !b.sprayer && !s.twinIce && !s.hands.every(Boolean)) ||
    !slushLabel(o) ||
    o.items ||
    o.pickupAt == null ||
    !s.bays[bay] ||
    s.clean.hands.some(Boolean) ||
    s.open
  )
    return
  const same = (c) =>
    c?.label?.id === o.id && c.label.drink === o.drink && !flagged(s, c)
  // A pair can occupy both hands through the first blend. Once the first
  // cup is bagged its hand is free to start the manual rinse.
  if (
    !b.stand &&
    !b.mix &&
    !b.flow &&
    o.pickupAt <= s.time + slushWindow &&
    !s.printer.roll.some((l) => l.id === o.id)
  ) {
    const ready = (c) => same(c) && rawSlush(s, c, true) && iceTicket(s, c)
    if (
      s.twinIce &&
      b.dirty &&
      !b.until &&
      !s.hands.some(Boolean) &&
      slushPads.some((i) => ready(s.slots[i]))
    )
      return ['搅拌机', hand(0) + '先开冲洗，再取两杯去补冰']
    const first = s.hands.findIndex(ready)
    if (first >= 0) {
      const c = s.hands[first],
        other = s.hands[1 - first]
      if (s.twinIce && !other && !c.ice && (!b.dirty || b.until)) {
        const pad = slushPads.find(
          (i) =>
            ready(s.slots[i]) &&
            !s.slots[i].ice &&
            !locked(s, i) &&
            !s.shaker?.jobs[i],
        )
        const front = preferFront(s, 6)
        if (
          pad != null &&
          (front || (s.ice.reserve >= 6 && !s.ice.reserveAges?.length))
        )
          return [
            pad,
            hand(1 - first) +
              (front
                ? '拿下一杯，在前台逐杯加冰'
                : '拿下一杯，去后机双口一起补冰'),
            s.slots[pad].label,
          ]
      }
      if (ready(other)) {
        if (c.ice === 3 && other.ice === 3 && b.until)
          return [null, '冲洗中，端好两杯等灯灭']
        if (c.ice === 3 && other.ice === 3 && !b.dirty) {
          const pause = slushTiming(s, o, c)
          if (pause) {
            const alternate = slushTiming(s, o, other)
            if (!alternate)
              return [
                '搅拌机',
                hand(1 - first) + '先倒冰足的这杯，另一杯稍后打',
                other.label,
              ]
            if (pause[0] && !alternate[0]) return [...alternate, other.label]
            return [pause[0], (pause[0] ? hand(first) : '') + pause[1], c.label]
          }
          return ['搅拌机', hand(first) + '先倒这一杯，另一杯端稳', c.label]
        }
        const fill = twinGuide(s, c.ice === 3 ? other : c)
        if (fill) return [...fill, c.label]
        const h = c.ice === 3 ? 1 - first : first
        if (
          (!b.dirty || b.until) &&
          s.ice.bin &&
          !s.ice.wash &&
          s.hands[h].ice !== 3
        )
          return [
            '加冰',
            hand(h) + '补冰，还差 ' + (3 - Number(s.hands[h].ice)) + ' 份',
            s.hands[h].label,
          ]
      }
    }
  }
  if (!dockedPearls && !b.sprayer && !s.hands.every(Boolean)) return
  const dock = b.cup
  // Leave the usual stand instructions in charge of loading, automatic
  // dispensing, staff pickup and clearing a blocked receiver.
  if (dock && (!same(dock) || !b.until || !b.mix || b.flow)) return
  const h = dock
    ? s.hands.findIndex((c) => !c)
    : s.hands.findIndex(
        (c) =>
          same(c) &&
          (c.blended || (!c.lid && volume(c) === (c.pearls || 0) * 45)),
      )
  if (h < 0) return
  const current = dock ?? s.hands[h],
    next = s.hands[1 - h]
  if (next && (!same(next) || !rawSlush(s, next, true))) return
  const step = (id, text) => [id, hand(h) + text, current.label]
  if (current.blended) {
    if (!next || errorFor(current, o, s.time) || pickupRisk(s, current)) return
    return current.lid
      ? step(bay, '先装好这杯，另一手接着打')
      : step('封杯', '先封冰沙，另一手端稳')
  }
  const pearls = recipe(o).pearls || 0
  if ((current.pearls || 0) !== pearls) return
  if (b.stand && !dock) return
  if (!b.mix || b.mix.ice !== 3 || cupExpired(s, b.mix)) return
  if (b.flow)
    return [
      '搅拌机',
      b.flow.out ? '等接杯完毕再封杯' : '倒完自动合盖搅打',
      current.label,
    ]
  if (!b.until) {
    if (!slushLeft(b.mix, s.time)) return
    return step('搅拌机', pearls ? '用珍珠底杯接回冰沙' : '用空杯接回冰沙')
  }
  // These are estimated walking allowances, never restrictions on input.
  const left = b.until - s.time
  if (
    !next &&
    left >= (dockedPearls ? 1 : 3) &&
    s.ice.bin >= 3 &&
    !s.ice.wash
  ) {
    const pad = slushPads.find(
      (i) =>
        same(s.slots[i]) &&
        rawSlush(s, s.slots[i]) &&
        !s.slots[i].ice &&
        !locked(s, i) &&
        !s.shaker?.jobs[i],
    )
    if (pad != null)
      return [
        pad,
        hand(1 - h) +
          (dock
            ? '趁搅打取下一杯，架上自动接'
            : pearls
              ? '趁搅打取下一杯，珍珠底杯留着接料'
              : '趁搅打取下一杯，空杯留着接料'),
        s.slots[pad].label,
      ]
  }
  if (next && !s.ice.wash && s.ice.bin && Number(next.ice) < 3 && left > 1.3)
    return [
      '加冰',
      hand(1 - h) + '给下一杯补冰，还差 ' + (3 - Number(next.ice)) + ' 份',
      next.label,
    ]
  if (dock) return
  return [
    '搅拌机',
    '自动搅打中，停稳用' +
      (h ? '右' : '左') +
      (pearls ? '手珍珠底杯接回' : '手空杯接回'),
    current.label,
  ]
}
// Even a perfect operator must dispense, wash and run the remaining cups
// through the same jar. Only suggest discarding if even the best portion
// in the bin cannot last that long and a full replacement is available.
function refreshSlushIce(s, o, held, free, hand) {
  const m = s.ice
  if (
    free < 0 ||
    held.ice ||
    o.pickupAt == null ||
    o.items ||
    o.left !== 4 ||
    !rawSlush(s, held) ||
    !s.blender ||
    s.blender.mix ||
    s.blender.dirty ||
    s.maker?.on ||
    bucketHeld(s) ||
    hasDoser(s) ||
    m.reserve < binSize ||
    m.reserveAges?.length ||
    !slushPads.every((i) => {
      const c = s.slots[i]
      return c?.label?.id === o.id && !c.ice && rawSlush(s, c)
    })
  )
    return
  if (!m.bin) return ['制冰机', hand(free) + '提一桶新冰，四杯冰沙正好十二份']
  if (m.bin < 3) return
  const youngest = m.binAges?.[m.bin - 1] ?? 0
  const best = slushWindow * (1 - youngest / cubeLife)
  const minimum =
    strokeTime +
    checkSeconds +
    (o.left - 1) * (rinseTime + 2 * strokeTime + blendSeconds({ ice: 3 }))
  if (best <= minimum)
    return [
      '撤冰清洗',
      hand(free) +
        '可撤掉 ' +
        m.bin +
        ' 份旧冰换新冰，用这盒首杯撑不到整袋核完',
    ]
}
// A walk-in can take a partial bag directly. Give priority to the order
// printed on the bag even when the next sticker now belongs to someone else.
function carryOut(s, h, hand) {
  const bag = s.hands[h],
    other = s.hands[1 - h]
  if (!bag.cups.length || s.clean.hands[h]) return
  const first = bag.cups[0].label
  const order = s.book.queue.find((o) => o.id === first.id)
  if (!order || order.riderAt != null || order.pickupAt != null) return
  const pick = handPick(s, bag)
  const key = h ? 'E' : 'Q'
  if (pick.kind) {
    if (!other && !s.clean.hands[1 - h])
      return [
        null,
        '按 ' + key + ' 取出第 ' + pick.cup.label.n + ' 杯 · ' + pick.reason,
        pick.cup.label,
      ]
    return
  }
  const fits = (c) => {
    if (!c || c.tool || c.label?.id !== order.id || insertBlock(s, bag, c))
      return false
    const line = itemFor(order, c.label.n)
    return line && !line.done && !errorFor(c, line, s.time)
  }
  if (!s.clean.hands[1 - h] && fits(other))
    return [
      null,
      '按 ' + key + ' 装入第 ' + other.label.n + ' 杯，一起送到出餐口',
      other.label,
    ]
  const i = s.slots.findIndex(
    (c, i) => fits(c) && padOpen(s, i) && !locked(s, i) && !s.shaker?.jobs[i],
  )
  if (i >= 0)
    return [
      i,
      hand(h) + '把第 ' + s.slots[i].label.n + ' 杯装进同一袋',
      s.slots[i].label,
    ]
  return ['出餐', hand(h) + '递出这袋 ' + bag.cups.length + ' 杯', first]
}

function rowLidGuide(s, order, h, hand) {
  if (!order || s.clean.hands[h] || s.open) return
  const ready = (i) => {
    const c = s.slots[i]
    return (
      c?.label?.id === order.id &&
      c.tea &&
      padOpen(s, i) &&
      !locked(s, i) &&
      !s.shaker?.jobs[i] &&
      lidTicket(s, c)
    )
  }
  const start = s.slots.findIndex((c, i) => c && ready(i))
  if (start < 0) {
    for (const c of s.slots) {
      if (!c?.tea || c.lid || c.label?.id !== order.id || c.label.void) continue
      const why = feedBlock(s, c)
      if (why)
        return [
          '封杯',
          hand(h) + '退余盖 · ' + c.label.n + ' 号' + why,
          c.label,
        ]
    }
    return
  }
  // Only suggest a continuous stroke along a straight row. A manual
  // stack would also seal an unfinished cup across a gap.
  const stop = start < 3 || start > 12 ? start : start < 8 ? 7 : 12
  let end = start
  while (end < stop && end - start + 1 < s.hands[h].count && ready(end + 1))
    end++
  const n = (i) => s.slots[i].label.n + ' 号'
  return [
    start,
    hand(h) +
      (start === end
        ? '扣紧 ' + n(start) + ' 杯盖'
        : '按住扣盖 · ' + n(start) + ' 扫到 ' + n(end)),
    s.slots[start].label,
  ]
}

// The player has deliberately taken a scoop. Only count signed bases
// that could be finished with one portion now, on the two sweep rows.
function rowIceGuide(s, order, h, hand) {
  const scoop = s.hands[h]
  if (!order || scoop?.tool !== '冰斗' || s.clean.hands[h]) return
  const bucket = s.hands[1 - h]
  if (
    bucket &&
    (bucket.tool !== '冰桶' ||
      s.clean.hands[1 - h] ||
      bucketWater(bucket, s.time))
  )
    return
  if (spentDoser(scoop, s.time))
    return ['冰斗', 'Shift + ' + hand(h) + '点挂架排水，留住剩冰']
  const ready = []
  for (let i = 3; i <= 12; i++) {
    const c = s.slots[i]
    if (
      c?.label?.id !== order.id ||
      c.ice ||
      !c.label.ice ||
      locked(s, i) ||
      s.shaker?.jobs[i] ||
      !iceTicket(s, c) ||
      iceDelay(s, order, c) ||
      ingredientError({ ...c, ice: true }, c.label)
    )
      continue
    ready.push(i)
  }
  if (!ready.length) return
  const need = ready.length
  if (scoop.count) {
    const start = ready[0]
    const row = ready.filter((i) => (start < 8 ? i < 8 : i >= 8))
    const last = row[Math.min(row.length, scoop.count) - 1]
    // A signed pass would also hit any unfinished normal-ice cup between
    // two targets. Stop the suggested sweep at that gap.
    let end = start
    for (let i = start + 1; i <= last; i++) {
      const c = s.slots[i]
      if (row.includes(i)) end = i
      else if (c?.label?.ice && iceTicket(s, c)) break
    }
    const n = (i) => s.slots[i].label.n + ' 号'
    return [
      start,
      'Shift + ' +
        hand(h) +
        '按签加冰 · ' +
        n(start) +
        (end === start ? '' : ' 扫到 ' + n(end)) +
        '，去冰跳过',
    ]
  }
  const { source, stock, single } = planCells(s, scoop, need, bucket)
  if (!stock) return
  const key = bucket ? (h ? 'E' : 'Q') : hand(h)
  return [
    source,
    (single ? 'Shift + ' : '') +
      key +
      (bucket ? ' 从桶里' : ' ') +
      (single ? '舀一格' : '装冰斗') +
      ' · 两排还差 ' +
      need +
      ' 份冰',
  ]
}

// Offer a sweep only once the player has picked up a doser and finished
// staging this booking. A partially iced cup must remain a valid target.
function sweepGuide(s, order, h, key) {
  const cup = s.hands[1 - h]
  if (
    order?.pickupAt == null ||
    order.items ||
    !slushLabel(order) ||
    order.pickupAt > s.time + slushWindow ||
    s.blender?.mix ||
    s.blender?.dirty ||
    cup?.label?.id !== order.id ||
    !rawSlush(s, cup, true) ||
    s.printer.roll.some((l) => l.id === order.id)
  )
    return
  const waiting = slushPads.filter((i) => s.slots[i]?.label?.id === order.id)
  if (
    !waiting.length ||
    waiting.length + 1 !== order.qty ||
    waiting.some(
      (i) =>
        locked(s, i) || s.shaker?.jobs[i] || !rawSlush(s, s.slots[i], true),
    )
  )
    return
  const heldNeed = 3 - Number(cup.ice || 0)
  const next = waiting.find((i) => s.slots[i].ice !== 3)
  if (!heldNeed && next == null)
    return [
      '冰斗',
      key +
        (s.blender?.sprayer
          ? '挂回冰斗，接杯后自动冲洗'
          : '挂回冰斗，腾手冲洗搅拌机'),
    ]
  if (!s.hands[h].count) {
    if (!s.ice.bin || s.ice.wash) return
    return [
      '加冰',
      key +
        (heldNeed ? '装冰，先补手里这杯，再扫右排' : '补满冰斗，接着扫右排'),
    ]
  }
  if (heldNeed) return [null, (h ? 'E' : 'Q') + ' 给手中杯补冰，再扫右排']
  return [next, key + '按住扫右排，从 ' + s.slots[next].label.n + ' 号杯接着加']
}

// Leave time to bag the drinks and restart the three-second counter check.
function foamPrep(s, o, c) {
  if (o?.pickupAt == null || c?.label?.id !== o.id) return false
  const line = itemFor(o, c.label.n)
  return (
    recipe(line)?.foam &&
    (recipe(line).lemon ? !lemonHint(c) : !c.ice) &&
    !c.lid &&
    !flagged(s, c) &&
    !ingredientError({ ...c, ice: true }, line)
  )
}
function iceBase(s, o, c) {
  if (!iceDelay(s, o, c) || flagged(s, c)) return false
  const line = itemFor(o, c.label.n)
  return line && !line.done && !ingredientError({ ...c, ice: true }, line)
}
function icePause(s, o, c) {
  return [null, '等预订加冰 · ' + iceDelay(s, o, c) + ' 秒后再加，先做别的杯']
}
function foamWait(s, o) {
  return Math.ceil(o.pickupAt - s.time - (foamWindow - checkSeconds - 5))
}
function bookingPad(s, o) {
  if (
    !s.shaker?.booking ||
    !recipe(o)?.foam ||
    foamWait(s, o) <= 0 ||
    o.pickupAt == null
  )
    return
  return shakerPads.find((i) => !s.slots[i] && !locked(s, i))
}
// Only park a base for the next ticket when focusTicket can actually
// move on. A timed shaker can wake between two trips to the right row.
function canPrepNextFoam(s, order, next) {
  // Once the pickup window opens, finish the current bag before brewing
  // another pot. Count actual staged cups, not potentially reordered labels.
  if (next?.id === order.id && recipe(next)?.black && recipe(next).foam &&
      order.pickupAt != null && foamWait(s, order) <= 0) {
    const live = c => c?.label?.id === order.id && !flagged(s, c)
    const staged = [...s.hands, ...s.slots].filter(live).length
    const packed = Object.values(s.bays).reduce(
      (n, bag) => n + (bag?.cups.filter(live).length ?? 0), 0)
    if (staged + packed >= bagTarget(order) ||
        (staged && !(s.blackPot?.ml >= recipe(next).tea))) return false
  }
  return (
    next?.id === order.id &&
    recipe(next)?.foam &&
    s.slots.every(
      (c, i) =>
        c?.label?.id !== order.id ||
        c.label.void ||
        foamPrep(s, order, c) ||
        waitingFor(s, i) != null,
    )
  )
}
function foamPad(s) {
  return [8, 9, 10, 11, 12].find(
    (i) =>
      !s.slots[i] && !locked(s, i) && !(s.shaker && shakerPads.includes(i)),
  )
}
function batchPad(s, o, c) {
  if (
    !rawSlush(s, c) ||
    o.pickupAt == null ||
    o.items ||
    !slushLabel(o) ||
    s.blender?.mix
  )
    return
  const next = nextLabel(s)
  if (next?.id !== o.id || !slushLabel(next)) return
  const free = slushPads.filter(
    (i) => !s.slots[i] && !locked(s, i) && !s.shaker?.jobs[i],
  )
  const remaining = s.printer.roll.filter((l) => l.id === o.id).length
  if (remaining > free.length) return
  return free[0]
}

// Keep the physical ticket number when other cups from the same order exist.
function guidedOrder(s, continuous, pair) {
  if (pair?.parallel) return pair.next
  if (continuous) {
    const cups = [
      ...s.hands,
      s.blender?.cup,
      s.slots[1],
      ...s.slots.filter((_, i) => !s.shaker?.jobs[i]),
    ]
    if (s.shaker)
      for (const i of shakerPads) if (s.shaker.jobs[i]) cups.push(s.slots[i])
    for (const cup of cups) {
      if (!cup?.label || cup.label.void) continue
      const order = s.book.queue.find((o) => o.id === cup.label.id)
      // Leave a later booking on its pad while an earlier order needs work.
      if (
        order &&
        order !== s.book.queue[0] &&
        !s.hands.includes(cup) &&
        cup !== s.slots[1] &&
        iceBase(s, order, cup)
      )
        continue
      if (order) return order
    }
    if (pair?.next) return pair.next
    // A rider can check a complete bag while the operator starts the next
    // ticket. Missing straws, a broken seal or a short clock need attention.
    const next = nextLabel(s)
    if (
      next &&
      next.id !== s.book.queue[0]?.id &&
      !s.hands.some((c) => c?.tool)
    ) {
      for (const order of s.book.queue) {
        if (order.id === next.id) return order
        if (
          order.pickupAt == null &&
          (order.riderAt == null || !s.queuePrep || !s.prepPage)
        )
          break
        const packed = packingTarget(s, order)
        if (!packed.checking || (order.riderAt != null && !packed.canLeave))
          break
      }
    }
  }
  return s.book.queue[0]
}
// The motor and stand can finish without the player's hands. Check the
// projected cup, never mark it ready or reserve it on the employee's behalf.
function canLeaveStand(s, order) {
  const b = s.blender,
    c = b.cup
  if (!b.mix) return standOrder(s) === order
  if (
    !s.staff?.active ||
    !s.staff.collectStand ||
    s.staff.dirty[1] ||
    flagged(s, c) ||
    flagged(s, b.mix) ||
    (!b.until && !b.flow?.stand)
  )
    return false
  const time = (b.until || b.flow.start) + strokeTime
  const blender = { ...b, mix: { ...b.mix }, cup: { ...c } }
  advanceBlender({ time, blender, ledger: {} })
  return !blender.mix && standOrder({ ...s, time, blender }) === order
}
// Once the last label is torn there is no next base to start. Finish
// the cup in hand while the worker clears the row, without reclaiming
// any staged cup or committing ice before the pickup window.
function finishLastMilk(s, order, row, c) {
  if (
    !s.staff.bagging ||
    order.pickupAt == null ||
    order.pickupAt > s.time ||
    !['latte', 'boba'].includes(c.label.drink) ||
    s.printer.roll.some((l) => l.id === order.id) ||
    !row.some((i) => canFinish(s, s.slots[i], order))
  ) return false
  const need = recipe(c.label).pearls - (c.pearls || 0)
  if (!(need > 0)) return true
  const { source } = selectPearls(s, c, need)
  if (!source) return false
  const batch = source === '珍珠锅' ? s.kitchen.pot : s.kitchen.tray
  // Keep the outstanding portions on the pickup row and in the
  // worker's hands available, even when this is the last printed cup.
  const reserved = [...s.staff.hands, ...row.map((i) => s.slots[i])].reduce(
    (sum, x) => sum + (x?.label && !x.label.void && !x.lid
      ? Math.max(0, (recipe(x.label)?.pearls || 0) - (x.pearls || 0))
      : 0),
    0,
  )
  return batch.left >= need + reserved
}

export function focusTicket(s, continuous = false, pair, alternate = false) {
  const order = guidedOrder(s, continuous, pair)
  if (!order?.id) return
  const matches = (c) => c?.label?.id === order.id && !c.label.void
  const held = s.hands.find(matches)
  if (held) return held.label
  if (matches(s.blender?.cup)) {
    const next = nextLabel(s)
    if (
      next?.id === order.id &&
      !recipe(next).blended &&
      !s.slots[1] &&
      canLeaveStand(s, order)
    )
      return next
    return s.blender.cup.label
  }
  if (pair?.label) return pair.label
  if (matches(s.slots[1])) {
    // The centre pad heats independently. Finish a ready wing while
    // the next cup under the valve is still coming up to temperature.
    if (s.wings && heating(s.slots[1], s.time) && !atTemperature(s.slots[1], s.time)) {
      for (const i of wings) {
        const c = s.slots[i]
        if (matches(c) && heating(c, s.time) && atTemperature(c, s.time) &&
            !locked(s, i) && waitingFor(s, i) == null &&
            !(i === 2 && (s.staff?.warmPrep || trainedWing(s, order))) &&
            checkAt(s, order) <= s.time + 2 * warmSeconds(c, s.time) - 5)
          return c.label
      }
    }
    return s.slots[1].label
  }
  const row = handoffRow(s, order)
  const available = (c, i) =>
    matches(c) && !(row?.includes(i) && canStage(s, c, order))
  const attending = (c, i) => available(c, i) && waitingFor(s, i) == null
  const parked =
    (order.pickupAt != null &&
      s.slots.find(
        (c, i) =>
          attending(c, i) && !iceBase(s, order, c) && !s.shaker?.jobs[i],
      )) ||
    (continuous &&
      s.shaker &&
      s.slots.find((c, i) => !s.shaker.jobs[i] && attending(c, i))) ||
    s.slots.find(attending) ||
    s.slots.find(available)
  const next = nextLabel(s)
  if (parked) {
    if (continuous && alternate && next?.id === order.id && !s.slots[1] && incomingScoop(s, parked, next))
      return next
    if (
      s.wings &&
      wings.some((i) => s.slots[i] === parked) &&
      heating(parked, s.time) &&
      !atTemperature(parked, s.time) &&
      !s.slots[1] &&
      next?.id === order.id &&
      (recipe(next)?.hot || (continuous && alternate && coldAfterHeat(s, next)))
    )
      return next
    if (
      iceBase(s, order, parked) &&
      next?.id === order.id &&
      foamPad(s) != null
    )
      return next
    // A prepared cup can wait on a pad. Finish raw portions before
    // starting the first melt clock. Never skip a damaged cup or a refill.
    if (
      order.pickupAt != null &&
      slushLabel(order) &&
      !order.items &&
      next?.id === order.id &&
      !s.blender?.mix &&
      s.slots.every((c) => !matches(c) || rawSlush(s, c))
    )
      return next
    if (canPrepNextFoam(s, order, next)) return next
    return parked.label
  }
  if (next?.id === order.id) return next
}

function packingTarget(s, o) {
  const keys = Object.keys(s.bays)
  const same = keys.filter((key) => s.bays[key]?.cups[0]?.label.id === o.id)
  const bad = same.find(
    (key) => s.bays[key].problem || s.bays[key].cups.some((c) => flagged(s, c)),
  )
  if (bad) {
    const held = s.hands.findIndex((c) => c && !c.tool)
    if (held >= 0) {
      const pad = freePad(
        s,
        (i) => i > 2 && !locked(s, i) && !s.shaker?.jobs[i],
      )
      if (pad >= 0)
        return {
          wait: [pad, (held ? '右键' : '左键') + '先寄放手里的杯子，腾手查袋'],
        }
    }
    const red = redPocket(s, bad)
    const empty = s.hands.indexOf(null)
    if (red && empty >= 0)
      return {
        wait: [
          bad,
          '对准取餐牌按 ' +
            (empty ? 'E' : 'Q') +
            ' 抽红盖第 ' +
            red.number +
            ' 杯，袋留台上',
          undefined,
          red.number,
        ],
      }
    const retry = returnedPocket(s, bad)
    if (retry && empty >= 0)
      return {
        wait: [
          bad,
          '对准取餐牌按 ' +
            (empty ? 'E' : 'Q') +
            ' 抽 ' +
            retry.number +
            (retry.kind === 'heat'
              ? ' 号杯，揭盖回温'
              : ' 号杯，核单退回要重摇'),
          undefined,
          retry.number,
        ],
      }
    return {
      wait: [
        bad,
        (s.hands[0] ? '右键' : '左键') +
          '取袋检查 · ' +
          (s.bays[bad].problem || '红盖杯要回收'),
      ],
    }
  }
  if (s.hands.includes(null) && !s.hands.some((c) => c?.label || c?.tool === '打包袋')) {
    for (const key of same) {
      const pick = replacePocket(s, key) ??
        (o.riderAt != null && !s.bays[key].sealed ? reheatPocket(s, key) : null)
      if (pick)
        return {
          wait: [
            key,
            '对准取餐牌按 ' + (s.hands[0] ? 'E' : 'Q') +
              ' 抽 ' + pick.number + ' 号杯，' + (pick.reason ?? '核单前会凉，揭盖回温') +
              (s.bays[key].sealed ? ' · 会撕封签' : ''),
            undefined,
            pick.number,
          ],
        }
    }
  }
  if (
    (o.items ?? [o]).some((line) => recipe(line)?.foam) &&
    s.hands.includes(null) &&
    !s.hands.some((c) => c?.label || c?.tool === '打包袋')
  ) {
    const jobs = schedule(s)
    for (const job of jobs) {
      if (job.order.id !== o.id) continue
      const pocket = refreshPocket(s, job.key, jobs)
      if (pocket)
        return {
          wait: [
            job.key,
            '对准取餐牌按 ' +
              (s.hands[0] ? 'E' : 'Q') +
              ' 抽 ' +
              pocket.number +
              ' 号杯，核单前要重摇',
            undefined,
            pocket.number,
          ],
        }
    }
  }
  if (recipe(o)?.hot || o.items?.some((line) => recipe(line)?.hot)) {
    const jobs = schedule(s)
    for (const job of jobs) {
      if (job.order.id !== o.id) continue
      const pocket = reheatPocket(s, job.key, jobs)
      const empty = s.hands.indexOf(null)
      if (pocket && empty >= 0 && s.hands.every((c) => !c?.label))
        return {
          wait: [
            job.key,
            '对准取餐牌按 ' +
              (empty ? 'E' : 'Q') +
              ' 抽 ' +
              pocket.number +
              ' 号杯，核单前会凉，揭盖回温',
            undefined,
            pocket.number,
          ],
        }
      if (pocket) continue
      const cold = coldRisk(s.bays[job.key], job.at)
      if (cold)
        return {
          wait: [
            job.key,
            '提袋取出 ' + cold.label.n + ' 号 · 核单前会凉，揭盖回温',
          ],
        }
    }
  }
  if (slushLabel(o)) {
    for (const job of schedule(s)) {
      if (job.order.id !== o.id) continue
      const risk = s.bays[job.key].cups
        .map((c) => pickupRisk(s, c, c.until, job.at))
        .find(Boolean)
      if (risk) return { wait: [job.key, risk + ' · 提袋取出换杯'] }
    }
  }
  if (same.length === 2 && o.left <= capacity) {
    const [from, to] = same.sort(
      (a, b) => s.bays[a].cups.length - s.bays[b].cups.length,
    )
    if (same.reduce((n, id) => n + s.bays[id].cups.length, 0) === o.left) {
      const h = s.hands.indexOf(null)
      return {
        wait: [
          from,
          h < 0
            ? '并袋前先腾一只手'
            : '对准' + from + '杯盖按 ' + (h ? 'E' : 'Q') + ' 单取，装进' + to,
        ],
      }
    }
    return { bay: to }
  }
  for (const key of same) {
    const bag = s.bays[key]
    const order = strawOrder(s, bag)
    const h = s.hands.indexOf(null)
    if (h >= 0 && canSeal(s, bag))
      return {
        wait: [
          key + '封袋',
          (h ? '右键' : '左键') +
            '点' +
            key +
            '袋前压封签' +
            (bag.torn ? ' · 补签 ¥0.05' : ''),
        ],
      }
    if (order && h >= 0)
      return {
        wait: [
          key + '吸管',
          (h ? '右键' : '左键') +
            (strawStock(s, key) ? '按住' : '点') +
            key +
            '下方吸管盒' +
            (strawStock(s, key) ? '' : '，' + refillText) +
            '，还缺 ' +
            missingStraws(order, bag) +
            ' 支',
        ],
      }
  }
  if (same.reduce((n, key) => n + s.bays[key].cups.length, 0) >= o.left) {
    const job = schedule(s).find((j) => j.order.id === o.id)
    if (job) {
      return {
        checking: true,
        canLeave:
          job.at < o.due &&
          s.bays[job.key].cups.every((c) => handoffDeadline(s, c) > job.at),
        wait: checkAdvice(job, s.time),
      }
    }
  }
  const open = same.find((key) => s.bays[key].cups.length < bagTarget(o))
  if (open) return { bay: open }
  return { bay: nextBagBay(s, o) }
}

// A cup on a pad is a real source. Pick it up, then keep the original
// sticker on the receiving cup through every frame of a two-hand pour.
function useMilkCup(s, ticket, r, slot, signed, free, hand) {
  if (!ticket || s.open || s.moving) return
  if (signed < 0 && slot < 0) {
    const spare = s.hands.findIndex(c => looseMilk(s, c) &&
      (!r.milk || pickupRisk(s, { label: ticket }, c.until)))
    if (spare >= 0) {
      const pad = freePad(s, i => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i])
      if (pad >= 0) return [pad, hand(spare) +
        (r.milk ? '寄放这杯奶，取件时会过期' : '寄放鲜奶，留给奶单')]
    }
  }
  if (!r.milk) return
  const target = signed >= 0 ? s.hands[signed] : s.slots[slot]
  const missing = milkDose - (target?.milk || 0)
  if (missing <= 0 || (target && (target.lid || target.shakes || target.dose ||
      target.blended || flagged(s, target) || volume(target) + missing > 500))) return
  if (missing === milkDose) {
    for (const { from, to, until } of splitMilkPairs(s)) {
      if (pickupRisk(s, { label: ticket }, until)) continue
      const peer = s.partner?.hands
      if (peer?.includes(from) || peer?.includes(to)) {
        if (s.hands.includes(from) || s.hands.includes(to)) {
          const pad = freePad(s, i => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i])
          if (pad >= 0) return [pad, hand(s.hands.includes(from) ?
            s.hands.indexOf(from) : s.hands.indexOf(to)) + '把同份奶放到空垫，交给搭档续倒']
        }
        continue
      }
      const h = s.hands.indexOf(from)
      const recv = s.hands.indexOf(to)
      const dest = recv >= 0 ? '手中' : s.slots.indexOf(to)
      if (h >= 0 && !blocked(s, h, dest)) {
        const key = recv >= 0 ? (h ? 'X' : 'Z') : (h ? 'E' : 'Q')
        return [recv >= 0 ? null : dest, '按住 ' + key +
          ' 续倒同份奶 · 接杯 ' + to.milk + ' / 130 ml']
      }
      if (free < 0 || s.clean.hands[free]) continue
      const pad = s.slots.indexOf(h < 0 ? from : to)
      if (pad >= 0 && !locked(s, pad) && !s.shaker?.jobs[pad])
        return [pad, hand(free) + '拿起分到一半的鲜奶，接着倒满 130 ml']
    }
  }
  const usable = c => looseMilk(s, c) >= missing &&
    !pickupRisk(s, { label: ticket }, c.until)
  const h = s.hands.findIndex(usable)
  if (h >= 0) {
    if (!target) {
      if (s.hands[h].milk % milkDose === 0 && !s.clean.hands[h] &&
          nextLabel(s)?.id === ticket.id && nextLabel(s)?.n === ticket.n)
        return ['标签机', hand(h) + '给分好的鲜奶贴签，沿用原期限']
      return
    }
    const dest = signed >= 0 ? '手中' : slot
    if (blocked(s, h, dest)) return
    const key = signed >= 0 ? (h ? 'X' : 'Z') : (h ? 'E' : 'Q')
    return [signed >= 0 ? null : slot,
      '按住 ' + key + ' 给签杯补奶 · 还差 ' + missing + ' ml，到量停']
  }
  if (free < 0 || s.clean.hands[free] || (!target && s.hands.some(Boolean))) return
  let best = -1
  for (const [i, c] of s.slots.entries()) {
    if (!usable(c) || locked(s, i) || s.shaker?.jobs[i] ||
        (!target && c.milk % milkDose)) continue
    if (best < 0 || c.until < s.slots[best].until) best = i
  }
  if (best >= 0) return [best, hand(free) + '取回分好的鲜奶 ' +
    s.slots[best].milk + ' ml · 先用早到期的']
}

// Rescue only a clean, open cup of one ingredient. Keep the label and the
// earlier deadline on the original liquid. Avoid combining portions with different deadlines.
function saveExcess(s, ticket, r, source, hand, tilted) {
  if (!ticket || r.layered) return
  const h = s.hands.findIndex((c) => c?.label === ticket)
  if (h < 0) return
  const c = s.hands[h]
  if (pouringMilk(c) && r.milk && c.milk > r.milk &&
      !c.lid && !c.tainted && !c.stale && !cupExpired(s, c) &&
      !c.dose && !c.shakes && !c.blended && !s.clean.hands[h]) {
    const other = s.hands[1 - h]
    const extraMilk = c.milk - r.milk
    const target = (to) => {
      if (!to || to.tool || to.label || volume(to) !== (to.milk || 0)) return false
      if (!to.milk) return extraMilk % milkDose === 0
      if (extraMilk % milkDose + to.milk !== milkDose) return false
      return c.milkSplit ? c.milkSplit === -to.milkSplit : !to.milkSplit
    }
    if (target(other) && !blocked(s, h, '手中'))
      return [null, '按住 ' + (h ? 'X' : 'Z') + ' 给另一手分奶 · 接到 130 ml 停']
    const pad = s.slots.findIndex((to, i) =>
      target(to) && !blocked(s, h, i))
    if (pad >= 0)
      return [pad, '按住 ' + (h ? 'E' : 'Q') + ' 分奶 · 接到 130 ml 停']
    if (!other && extraMilk % milkDose === 0 && !s.clean.hands[1 - h])
      return ['取杯', hand(1 - h) + '拿空杯分走多加的奶，留住原签']
  }
  const extra = c.tea - r.tea
  if (c.lid || c.stale || c.tainted || cupExpired(s, c) || volume(c) !== c.tea)
    return
  const direct = tilted?.[h] === '手中'
  const key = direct ? (h ? 'X' : 'Z') : h ? 'E' : 'Q'
  if (tilted?.[h] != null && extra <= 6) {
    return [
      direct ? null : tilted[h],
      '松开 ' +
        key +
        ' · 手里剩 ' +
        Math.round(c.tea) +
        ' ml' +
        (extra < -r.tolerance ? '，回阀下补茶' : '，茶量合适'),
    ]
  }
  if (extra <= r.tolerance + 1e-6 && tilted?.[h] == null) return
  const other = s.hands[1 - h]
  const available = (i) =>
    worktop(i) !== '后台' && i !== 1 && !locked(s, i) && !s.shaker?.jobs[i]
  const pad = freePad(s, available)
  if (other) {
    if (
      (direct || pad < 0) &&
      source(other) &&
      !blocked(s, h, '手中') &&
      other.tea + extra <= 500 &&
      (other.until == null || other.until === c.until)
    )
      return [
        null,
        'Shift + ' +
          (h ? 'X' : 'Z') +
          ' 细倒给另一手 · 手里 ' +
          Math.round(c.tea) +
          ' → ' +
          r.tea +
          ' ml',
      ]
    if (source(other) && !other.tea && pad >= 0)
      return [pad, hand(1 - h) + '把空杯放在圆垫上，接多出来的茶']
    return
  }
  const receiver = s.slots.findIndex(
    (x, i) =>
      available(i) &&
      source(x) &&
      (x.until == null || x.until === c.until) &&
      x.tea + extra <= 500 + 1e-6 &&
      !blocked(s, h, i),
  )
  if (receiver >= 0)
    return [
      receiver,
      'Shift + ' +
        key +
        ' 细倒 · 手里 ' +
        Math.round(c.tea) +
        ' → ' +
        r.tea +
        ' ml',
    ]
  return ['取杯', hand(1 - h) + '另拿空杯分走余茶，原签留着']
}

// Stay with the cup the operator is pouring into. Between pours, finish
// started cups first, then sweep the current order along the counter.
function scaledPour(s, order, tilted, free) {
  if (!s.jug?.scales || s.open || s.press?.linked || s.moving) return
  const j = s.jug,
    h = s.hands.findIndex((c) => c?.tool === '分茶壶')
  const key = h === 1 ? '右键' : '左键'
  if (h >= 0) {
    const held = s.hands[h]
    if (cupExpired(s, held)) return ['清洗站', key + '送洗分茶壶']
    if (s.clean.hands[h]) return ['壶座', key + '放回壶再洗手']
  }
  if (!order) return h >= 0 ? ['壶座', key + '放回分茶壶'] : undefined
  if (!j.dock && h < 0) return
  const ready = (i) =>
    s.slots[i]?.label?.id === order.id &&
    !locked(s, i) &&
    !s.shaker?.jobs[i] &&
    !scaleError(s, i)
  const active = tilted?.[h]
  let next = Number.isInteger(active) && ready(active) ? active : -1
  if (next < 0) {
    for (let i = 3; i < s.slots.length; i++) {
      if (!ready(i)) continue
      if (next < 0) next = i
      if (s.slots[i].tea > 0) {
        next = i
        break
      }
    }
  }
  if (h >= 0) {
    const jug = s.hands[h]
    if (!jug.tea || next < 0)
      return [
        '壶座',
        key + (jug.tea ? '放回分茶壶，余茶留给下一排' : '空壶放回底座'),
      ]
    const c = s.slots[next],
      missing = Math.ceil(teaTarget(c) - c.tea - 1e-8)
    return [
      next,
      '按住 ' +
        (h ? 'E' : 'Q') +
        ' 补第' +
        c.label.n +
        '杯 · 差 ' +
        missing +
        ' ml，绿灯换杯',
    ]
  }
  if (
    next < 0 ||
    free < 0 ||
    s.clean.hands.some(Boolean) ||
    s.hands.some(Boolean)
  )
    return
  if (j.running)
    return [null, s.auto ? '等满壶自停' : '等满壶，盯住大口阀']
  if (cupExpired(s, j.dock)) return ['壶座', '左键拿走过期分茶壶']
  if (j.dock.tea) return ['壶座', '左键拿壶，按蓝灯补齐这排']
  if (s.tea && !teaExpired(s)) return ['大口阀', '左键开大口阀，备一壶茶']
}

function emptyFeed(s, slot) {
  const feed = s.shaker?.feed
  if (!feed || feed.paused) return
  // Restocking starts a parked cup. Only trigger that for the ticket in focus.
  if (
    shakerPads.includes(slot) &&
    !feed[slot] &&
    !s.shaker.jobs[slot] &&
    !s.slots[slot].lid &&
    !feedBlock(s, s.slots[slot])
  )
    return slot
  return shakerPads.find((i) => !feed[i] && !s.slots[i])
}

function pairFinish(s, o, slot, hand) {
  const feed = s.shaker?.feed
  if (!o?.id || s.moving) return
  const matching = (c) => c?.label?.id === o.id && !flagged(s, c)
  const ready = (c) => matching(c) && c.lid && !errorFor(c, c.label, s.time)
  const machineReady =
    feed && !feed.paused && shakerPads.every((i) => feed[i] && !s.slots[i])
  const mix = (c) =>
    matching(c) &&
    !feedBlock(s, c) &&
    shakeable(c, s.time) &&
    !recipe(c.label).layered
  const free = s.hands.indexOf(null)
  // Stay on the finishing row. Don't poach an employee's job or cross the
  // shop to save one trip, and reserve an empty hand for an impending refill.
  if (free >= 0 && !s.staff?.active && (!feed || feed.paused || machineReady)) {
    const held = s.hands[1 - free]
    if (mix(held) && !held.lid) {
      const other = s.slots.findIndex(
        (c, i) =>
          i >= 8 && !s.shaker?.jobs[i] && !locked(s, i) && mix(c) && !c.lid,
      )
      if (other >= 0)
        return [other, hand(free) + '拿同单配好的另一杯，一起收尾']
    }
  }
  if (s.hands.every(matching)) {
    if (
      machineReady &&
      s.hands.every(
        (c, h) => !c.lid && !feedBlock(s, c) && !filmBlock(feed, 11 + h, c),
      )
    )
      return [11, '对准左机座按空格，两杯一起压盖']
    const index = s.hands.findIndex(ready)
    if (index >= 0) return ['出餐', hand(index) + '先交这杯，另一手继续端稳']
    const load = s.hands.findIndex((c) => feedStation(s, c) != null)
    if (load >= 0)
      return [
        feedStation(s, s.hands[load]),
        hand(load) + '放上压盖机，另一手端稳',
      ]
    if (s.hands.every(mix)) {
      const open = s.hands.findIndex((c) => !c.lid)
      if (open >= 0) return ['封杯', hand(open) + '压紧杯盖，两杯都盖好再摇']
      return [null, '按住 Q 和 E，两手同时摇匀']
    }
  }
  if (
    s.shaker &&
    shakerPads.includes(slot) &&
    s.hands.every((c) => !c) &&
    shakerPads.every((i) => !s.shaker.jobs[i] && ready(s.slots[i]))
  )
    return [11, '对准左机座按空格，两杯一起取回']
}

// Read only. Infer a useful next action from the shop, including after reload.
export function guide(s, ...args) {
  const result = nextAction(s, ...args)
  const id = result?.[0]
  if (!packed(s, id)) return result
  const free = s.hands.indexOf(null)
  if (s.cartons[id] === 1 || free === -1) {
    const book = s.hands.findIndex((item) => item?.tool === '配方册')
    if (book >= 0)
      return [
        id === '珍珠锅' ? '后档夹' : '前台夹',
        (book ? '右键' : '左键') + '挂好配方册，腾双手抬箱',
      ]
    const cup = s.hands.findIndex((item) => item && !item.tool)
    if (cup >= 0) {
      const pad = freePad(
        s,
        (i) => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i],
      )
      return pad < 0
        ? [null, '先腾个杯垫，两手才好抬箱']
        : [pad, (cup ? '右键' : '左键') + '寄放杯子，腾手拆箱']
    }
  }
  return [id, (free === 1 ? '右键' : '左键') + unpackHint(s, id)]
}
// Only the office quantity already offered is committed. Other arrivals
// do not justify sending either operator to place a prepaid order.
function openingSupplies(s, lane) {
  const office = firstBatch(s).office
  if (office < 5) return
  if (lane === '泡茶') {
    if (!s.brew || s.leaves.eta !== null) return
    const reserve = s.reserve?.brew ? s.reserve.batch
      : readyReserve(s) || s.reserve?.flow ? s.reserve.tea : 0
    const jug = s.jug?.dock
    const stock = teaLitres(s.leaves) * 1000 + s.batch + reserve +
      (jug && !cupExpired(s, jug) ? jug.tea : 0)
    if (stock < office * recipe({drink: 'melon'}).tea)
      return ['订茶', '这批茶包不够做完团单，趁浸泡先订一盒']
    return
  }
  const b = s.supply
  if (b.eta !== null || s.money < cratePrice) return
  const shelf = key => (b[key + 'Lots'] ?? []).reduce(
    (sum, item) => sum + (item.through < s.day ? 0 : yieldOf(item)), 0)
  const available = storedPortions(s) + shelf('stock') + shelf('spare') +
    (b.mini && !(b.mini.through < s.day) ? 2 : 0) +
    (s.prep.sink ? yieldOf(s.prep.sink) : 0) + boardLeft(s.prep.board)
  const missing = office - available
  if (missing <= 0) return
  const three = missing > 20 && s.money >= 3 * cratePrice
  return [
    three ? '订三箱' : '订瓜',
    '小叶还缺 ' + missing + ' 份瓜，先订' +
      (three ? '三箱 ¥' + 3 * cratePrice : '一箱 ¥' + cratePrice),
  ]
}

function nextAction(
  s,
  ticket,
  tilted,
  continuous = false,
  earlyFruit = true,
  stage = false,
  earlyMilk = earlyFruit,
  alternate = false,
  shortStage = false,
  earlyCleanup = false,
  singlePress = false,
  crew,
) {
  const lane = crew?.lane
  const parallelTap = crew?.parallel
  const upstream = crew?.group && crew.seat === 0
  const downstream = crew?.group && crew.seat === 1
  if (shortCup(s)) return ['茶阀', tapWarning(s)]
  if (ticket === undefined) ticket = focusTicket(s, continuous, crew, alternate)
  const hands = s.hands
  const tool = (name) => hands.findIndex((x) => x?.tool === name)
  const hand = (h) => (h === 1 ? '右键' : '左键')
  const free = hands.indexOf(null)
  if (s.jug?.running && !s.auto) {
    const room = jugCapacity - s.jug.dock.tea
    if (free >= 0 && room <= fillRate * 0.6)
      return [
        '大口阀',
        hand(free) +
          (room <= fillRate * 0.125
            ? '现在关大口阀'
            : '准备关阀 · 还差 ' + Math.ceil(room) + ' ml 满壶'),
      ]
    if (free < 0 && room <= fillRate * 2) {
      const h = hands.findIndex((c) => c && !c.tool)
      if (h >= 0) {
        const pad = freePad(s, (i) => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i])
        if (pad >= 0) return [pad, hand(h) + '先放杯，腾手关大口阀']
      }
    }
  }
  if (!s.open && !s.moving && tilted?.[0] == null && tilted?.[1] == null) {
    const h = tool('分茶壶')
    if (h >= 0 && !hands[h].tea && hands[h].until == null)
      return ['壶座', hand(h) + '净壶放回下层底座']
    if (s.jug?.sink && hands.every((c) => !c || c.tool)) {
      const pickup = clearSocket(s)
      if (pickup) return pickup
    }
  }
  const rollHand = tool('卷膜')
  if (rollHand >= 0 && !s.open) {
    const target =
      ticket && !recipe(ticket)?.hot
        ? s.slots.findIndex(
            (c) => c?.label?.id === ticket.id && c.label.n === ticket.n,
          )
        : -1
    const i = s.clean.hands[rollHand] ? null : emptyFeed(s, target)
    return i == null
      ? ['压盖开关', hand(rollHand) + '把整卷放回架上']
      : [feedName(i), hand(rollHand) + '把卷膜装进空仓']
  }
  const signed = ticket
    ? hands.findIndex(
        (c) =>
          c?.label?.id === ticket.id && c.label.n === ticket.n && !c.label.void,
      )
    : -1
  const cup = signed >= 0 ? signed : hands.findIndex((x) => x && !x.tool)
  if (!s.open && hands.some((c) => c?.dose?.field === 'tea'))
    return [null, '等红茶出完，收手再移杯']
  if (!s.open && hands.some((c) => c?.dose)) {
    for (const h of [cup, 1 - cup]) {
      const c = hands[h]
      if (!c?.dose || s.clean.hands[h] || flagged(s, c)) continue
      const next = queuedSugar(s, c)
      if (next) return [next[0], hand(h) + next[1]]
    }
    return [
      null,
      hands.every((c) => c?.dose)
        ? '等奶糖出料 · 双手接杯'
        : '等奶糖出料 · 另一手可用',
    ]
  }
  if (!s.open && tool('瓜勺') >= 0) {
    if (free >= 0 && !s.clean.hands[free] && s.clean.rod && !s.rodWasher &&
        !mainSocket(s) && s.clean.rodUntil <= s.time + 15 &&
        !s.partner?.hands.some(c => c?.tool === '捣棒'))
      return ['捣棒', hand(free) + '顺手带上捣棒，主槽侧槽一起洗']
    return ['清洗站', hand(tool('瓜勺')) + '把瓜勺放进清洗站侧槽']
  }
  if (!s.open && s.clean.scoopWash && tool('捣棒') >= 0 && !mainSocket(s))
    return ['清洗站', hand(tool('捣棒')) + '把捣棒放进主槽']
  if (upstream && !s.open && hands.every(c => !c) && !s.clean.hands.some(Boolean) &&
      s.clean.scoop === 'dirty' && s.clean.scoopUntil <= s.time + 15 &&
      !fruitExpired(s) && !s.prepper?.active)
    return ['加瓜', '左键提前取瓜勺，顺路送洗']
  const meter = tool('定量奶壶')
  if (!s.open && meter >= 0 && !s.moving && !hands[1 - meter]?.dose)
    return meterStep(s, meter)
  const folds = tool('袋摞')
  if (!s.open && folds >= 0) {
    if (s.opener?.left < 10)
      return ['撑袋架', hand(folds) + '把折袋装进取餐台下的撑袋架']
    return hands[folds].paid
      ? ['收袋', hand(folds) + '蓝带余袋退回后场收袋架']
      : ['整摞袋', hand(folds) + '余袋放回出餐口下']
  }
  const pack = tool('整包杯')
  if (!s.open && pack >= 0) return ['取杯', hand(pack) + '把十只装拆开放进杯架']
  const book = tool('配方册')
  const hangBook = () => [
    s.handbook?.dock ?? '前台夹',
    hand(book) + '挂回配方册腾手 · 前后两处都能挂',
  ]
  if (tool('拖把') >= 0 && (!s.open || free < 0)) {
    const h = tool('拖把'),
      [id, line] = mopGuide(s, h)
    return [id, hand(h) + line]
  }
  if (tool('纸板捆') >= 0 && (!s.open || free < 0))
    return ['收货', hand(tool('纸板捆')) + '把纸板送后门回收']
  if (
    !s.open &&
    rackFull(s) &&
    !s.supply.stock &&
    s.supply.eta === 0 &&
    free >= 0 &&
    !(s.prepper?.active && s.prepper.recycle && s.prepper.task !== '借过一下！')
  )
    return ['旧纸板', hand(free) + '取左墙纸板，送后门腾位置']
  const expiredMelon = hands.findIndex(
    (c) => c?.tool === '整瓜' && c.through < s.day,
  )
  if (expiredMelon >= 0)
    return ['厨余桶', hand(expiredMelon) + '把过期整瓜送后场']
  const mid = s.slots[1]
  const order = guidedOrder(s, continuous, crew)
  if (
    stage === 'left' &&
    s.press?.pump &&
    !s.press.linked &&
    order?.admin &&
    order.drink === 'melon' &&
    !order.items &&
    !s.open &&
    !s.partner
  ) {
    const h = tool('分茶壶')
    if (h >= 0) {
      if (washBeforeRow(s, hands[h]))
        return mainSocket(s)
          ? [null, '清洗站冲洗中']
          : ['清洗站', hand(h) + '送洗分茶壶']
      if (!hands[h].tea && hands[h].until == null)
        return ['壶座', hand(h) + '净壶放回下层底座']
    }
    if (s.jug?.sink && free >= 0 && !s.clean.hands[free])
      return ['取净壶', hand(free) + '取净壶，下一排继续联动']
  }
  const liftHand = hands.findIndex((c, i) => !c && !s.clean.hands[i])
  function liftTea() {
    const key = hand(liftHand >= 0 ? liftHand : free)
    const delegated = s.prepper?.active && (s.prepper.liftOpening || s.prepper.liftRefill)
    for (const { id, left } of liftQueue(s)) {
      if (id === '泡红茶') {
        if (s.open || s.jug?.running || liftHand < 0 || redCovered(s)) continue
        return [id, key + '先提红茶滤篮，再忙手上的']
      }
      if (id === '泡茶') {
        if (delegated && left > liftWarning) continue
        return [id, key + (left ? '点桶提篮，茶就能接了' : '弃掉泡苦的茶')]
      }
      return [id, key + (left ? '备桶已泡好，空手提篮' : '备茶泡苦了，点红牌弃茶')]
    }
  }
  if (blackStage(s) === '提篮' && !redCovered(s) && liftHand >= 0 &&
      !s.open && !s.jug?.running && !s.moving && tilted?.[0] == null && tilted?.[1] == null)
    return liftTea()
  // Both the staging and the hammer must use the same per-order row.
  const layoutRow = order?.qty <= 4 ? shortStage : stage
  const machine =
    (singlePress ? singlePressStep(s, order) : undefined) ??
    stageCitrus(s, order, layoutRow) ??
    rowMachine(s, order, layoutRow, ticket)
  // A row can become ready while the player is sweeping fruit. Rescue
  // a steeped basket before deciding whether this row needs the small tap.
  if (
    machine && layoutRow === 'left' && order?.admin && !s.partner &&
    s.press?.pump && free >= 0 && !s.clean.hands[free] && !s.open
  ) {
    const lift = liftTea()
    if (lift) return lift
  }
  if (machine) return machine
  const scales = scaledPour(s, order, tilted, free)
  if (scales) return scales
  const o =
    order?.items && ticket
      ? { ...order, ...ticket, extraPearls: !!ticket.extraPearls }
      : order
  const r = recipe(o)
  const wasteRun = !s.open && emptyingGuide(s)
  if (wasteRun) return wasteRun
  const spoiled = hands.findIndex(
    (c) => c?.label && !c.tool && (c.tainted || c.stale || cupExpired(s, c)),
  )
  if (spoiled >= 0 && !s.open) {
    const c = hands[spoiled]
    if (free >= 0 && !s.clean.hands[free]) {
      for (const [key, bag] of Object.entries(s.bays)) {
        const red = redPocket(s, key)
        if (!red) continue
        const next = bag.cups.find((x) => x.label.n === red.number)
        if (!next.tainted && !next.stale && !cupExpired(s, next)) continue
        return [
          key,
          '对准取餐牌按 ' +
            (free ? 'E' : 'Q') +
            ' 再抽第 ' +
            red.number +
            ' 杯，一起送回收口',
          undefined,
          red.number,
        ]
      }
    }
    return [
      '倒掉',
      hand(spoiled) +
        '回收第 ' +
        c.label.n +
        ' 杯' +
        (c.label.void ? ' · 废签' : ' · 杯签会补印'),
    ]
  }
  if (!s.open && !s.jug?.running && !s.reserve?.flow) {
    const runner =
      s.staff?.active && s.staff.rushDuty && s.staff.task === '提临期袋'
        ? s.staff.target
        : null
    // Compare absolute times, not rounded seconds or the display order of bays.
    const ready =
      free >= 0 && !s.clean.hands[free]
        ? Object.entries(s.bays)
            .filter(([key]) => key !== runner)
            .map(([key, bag]) => ({ key, bag, rush: earlyHandoff(s, bag) }))
            .filter(({ rush }) => rush)
            .sort((a, b) => a.rush.deadline - b.rush.deadline)
        : []
    const urgent = hands.map((c) =>
      urgentCup(s, c) ? handoffDeadline(s, c) : Infinity,
    )
    const first = Math.min(...urgent)
    if (first < Infinity) {
      const h = urgent.indexOf(first)
      const both = urgentPair(s, 1 - h)
      if (both) return ['出餐', both]
      if (free >= 0 && !s.clean.hands[free] && first - s.time > 1) {
        for (const { key, bag, rush } of ready) {
          if (
            bag.cups[0].label.id === hands[h].label.id &&
            rush.deadline <= first
          )
            return [key, hand(free) + '提临期袋，连手里这杯一起送出餐口']
        }
      }
      return ['出餐', hand(h) + '直交第 ' + hands[h].label.n + ' 杯，别等装袋']
    }
    const held = hands.map((c) =>
      c?.tool === '打包袋'
        ? (earlyHandoff(s, c)?.deadline ?? Infinity)
        : Infinity,
    )
    const soonest = Math.min(...held)
    if (soonest < Infinity)
      return ['出餐', hand(held.indexOf(soonest)) + '先递这袋，别等核单']
    if (free >= 0 && !s.clean.hands[free]) {
      if (ready.length)
        return [ready[0].key, hand(free) + '提袋 · ' + ready[0].rush.text]
      const atTap = mid && mid.label === ticket && !mid?.tea && !mid?.lid && !flagged(s, mid)
      const tail = (!mid || atTap) && bulk(order) && ticket && tailAdvice(s, ticket)
      if (tail) return ['排茶', tail]
      // The focused cup may already be waiting for the employee. Check
      // the next unfilled bag before telling the player to reclaim it.
      if (!mid && continuous && bulk(order) && s.staff?.bagging && !hands.some(Boolean)) {
        const next = nextLabel(s)
        if (next && next !== ticket && next.id === order.id) {
          const refill = tailAdvice(s, next, true)
          if (refill) return ['排茶', refill, next]
        }
      }
    }
  }
  const slot = ticket
    ? s.slots.findIndex(
        (c) => c?.label?.id === ticket.id && c.label.n === ticket.n,
      )
    : -1
  const base = r?.layered && slot >= 0 ? s.slots[slot] : null
  const bareTea = (c) =>
    c &&
    !c.black &&
    !c.tool &&
    !c.lid &&
    !c.stale &&
    !c.tainted &&
    !cupExpired(s, c) &&
    volume(c) === c.tea
  const source = (c) => bareTea(c) && !c.label
  const need = base ? r.tea - base.tea : 0
  const jug = s.jug
  const pitcher = tool('分茶壶')
  // Four milk portions cover the 24 s delivery at a six-second relay cadence.
  const milkBuffer = alternate && s.auto ? 520 : 260
  const batch =
    continuous && s.auto && order?.pickupAt != null && ticket?.id === order.id
  if (
    jug &&
    !jug.setting &&
    !jug.scales &&
    !s.press?.linked &&
    !s.partner &&
    !s.open
  ) {
    const pot = jug.dock || hands[pitcher]
    const good =
      pot &&
      !pot.tainted &&
      !cupExpired(s, pot) &&
      ticket &&
      !pickupRisk(s, { label: ticket }, pot.until)
    let target = r.tea
    if (batch && good && r.layered && (jug.running || !pot.tea)) {
      for (const l of readyStrip(s)) {
        if (
          l.id !== ticket.id ||
          !recipe(l).layered ||
          target + recipe(l).tea > jugCapacity
        )
          break
        target += recipe(l).tea
      }
    }
    const baseReady =
      good &&
      base &&
      !base.tainted &&
      worktop(slot) !== '后台' &&
      !locked(s, slot) &&
      !base.dose &&
      volume(base) < 500 &&
      !s.shaker?.jobs[slot] &&
      slot !== 1 &&
      floatBase(base) &&
      !brokenLayers(base) &&
      !base.lid &&
      !cupExpired(s, base) &&
      (base.pearls || 0) === (r.pearls || 0) &&
      need > r.tolerance
    if (baseReady) {
      if (pitcher >= 0 && pot.tea > 0 && !blocked(s, pitcher, slot))
        return [
          slot,
          '按住 ' +
            (pitcher ? 'E' : 'Q') +
            ' 沿冰缓倒，到 ' +
            r.tea +
            ' ml 松开 · 已倒 ' +
            Math.round(base.tea),
        ]
      if (
        batch &&
        !mid &&
        cup < 0 &&
        free >= 0 &&
        !s.clean.hands[free] &&
        jug.dock
      ) {
        const available = s.tea + pot.tea
        const drain = available <= target + 200
        if (jug.running && (drain || pot.tea < target))
          return [
            null,
            '大口阀接茶中，' +
              (drain ? '等桶底放完' : target + ' ml 关阀') +
              ' · 已接 ' +
              Math.round(pot.tea) +
              ' ml',
          ]
        if (jug.running) return ['大口阀', hand(free) + '关大口阀，先倒这一杯']
        if (pot.tea >= need - r.tolerance)
          return ['壶座', hand(free) + '取分茶壶，沿冰慢倒']
      }
    }
    if (pitcher >= 0 && (batch || base))
      return ['壶座', hand(pitcher) + '放回分茶壶，余茶留给下一杯']
    if (
      batch &&
      good &&
      r.layered &&
      !mid &&
      free >= 0 &&
      !s.clean.hands[free] &&
      ((alternate &&
        hands[cup]?.label?.id === ticket.id &&
        hands[cup].label.n === ticket.n &&
        !hands[cup].tea) ||
        (!alternate && baseReady && !base.tea && cup < 0)) &&
      !jug.running &&
      !pot.tea &&
      Math.min(s.teaDate ?? Infinity, pot.until ?? Infinity) > s.time + 40
    ) {
      if (target > r.tea && s.tea >= 2 * r.tea)
        return [
          '大口阀',
          hand(free) +
            (alternate
              ? '开大口阀，趁接茶先做奶底'
              : '开大口阀，给这排奶底接茶'),
        ]
    }
  }
  const boxHand = tool('端珠盒')
  if (boxHand >= 0 && !s.open) {
    const spoon = hands[1 - boxHand]
    if (
      spoon?.tool === '珍珠勺' &&
      (spoon.count || s.kitchen.tray.left) &&
      s.kitchen.tray.stage !== 'expired'
    )
      return [null, hand(boxHand) + '按住扫过开口杯，每杯一勺']
    return ['端珠盒', hand(boxHand) + '把盒放回后场上架']
  }
  const spoonHand = tool('珍珠勺')
  if (spoonHand >= 0 && !s.open) {
    const spoon = hands[spoonHand], other = hands[1 - spoonHand]
    const key = hand(spoonHand)
    if (spoon.drop) return [null, '等珍珠落稳再动勺']
    if (s.time >= pearlDeadline(spoon) || s.clean.hands[spoonHand])
      return ['清洗站', key + '送洗珍珠勺，残料不能再用']
    if (!spoon.count) return ['清洗站', key + '送洗空勺，腾给下一杯']
    const lands = s.time + reachTime + fallTime
    if (lands < pearlDeadline(spoon) && !s.clean.hands[1 - spoonHand] &&
        !catchError(s, other) && pearlNeed(s, other) && lands < (other.until ?? Infinity))
      return [null, '按 ' + (spoonHand ? 'X' : 'Z') + ' 把珍珠落进另一手的杯子']
    return [null, key + '点开口杯落料，送洗会报废']
  }
  if (tool('瓜箱') >= 0)
    return rackFull(s)
      ? ['收货', '先退箱，再清左墙架的纸板']
      : s.supply.stock
        ? ['收货', '瓜筐还没空，把箱子放回后门']
        : ['取瓜', '点空瓜筐，拆箱放进两颗瓜']
  const melon = tool('整瓜')
  if (melon >= 0 && !hands[melon].washed && s.citrusStock?.place === 'sink') {
    if (free < 0) return ['取瓜', hand(melon) + '先退瓜，腾手取柠檬筐']
    if (rinsing(s, s.citrusStock)) return [null, '等柠檬冲完，另一只手取筐']
    return ['洗瓜', hand(free) + '先取出柠檬筐，腾出洗瓜池']
  }
  if (tool('柠檬筐') >= 0) return basketGuide(s, tool('柠檬筐'))
  if (tool('茶盒') >= 0) {
    const h = tool('茶盒')
    return teaRackSpace(s) <= 0
      ? ['收茶', hand(h) + '把剩下的茶盒送回收茶台']
      : ['茶包', hand(h) + '拿茶盒点绿牌，拆盒补满茶架']
  }
  if (s.moving) return [null, '对准黄色空位，按 F 放下工位']
  const bucket = tool('冰桶')
  if (!s.open && bucket >= 0 && s.hands[bucket].forFruit) {
    const key = hand(bucket)
    if (bucketWater(s.hands[bucket], s.time))
      return ['加冰', key + '滤掉融水再取冰']
    if (!(s.prep.coldUntil > s.time))
      return ['加瓜', key + '倒进瓜台保冷隔层']
  }
  if (!s.open && (bucket >= 0 || free >= 0)) {
    const rowIce = rowIceGuide(s, order, tool('冰斗'), hand)
    if (rowIce) return rowIce
  }
  if (!s.open && s.staff?.warmPrep && s.slots[2] && !locked(s, 2) && free >= 0 && !s.clean.hands[free])
    return [2, hand(free) + '取走这杯，腾阀右热垫给阿满送回热饮']
  if (bucket >= 0 && !s.open) {
    const key = hand(bucket)
    if (s.ice.wash) return ['加冰', key + '等冰盒洗完再倒冰']
    if (s.ice.bin < binSize) return ['加冰', key + '把桶里的冰倒进前台冰盒']
    return s.ice.reserve < storageLimit(s)
      ? ['制冰机', key + '把余冰退回后场制冰机']
      : ['倒掉', key + '两边都满了，弃掉余冰']
  }
  if (
    !s.open &&
    !ticket &&
    o?.qty === 1 &&
    s.staff?.hands.some((c) => c?.label?.id === o.id && !c.label.void)
  )
    return [null, '阿满正拿着这杯，给他留条路']
  const row = handoffRow(s, order)
  if (
    row &&
    (!s.open || (s.auto && mid && !mid.lid && mid.label?.id === order.id)) &&
    !s.clean.hands.some(Boolean)
  ) {
    // A rescued foam cup is already at the window. Sending it back across
    // the shop costs the next cup its foam and can strand the bag in hand.
    const timed = bookingPad(s, o)
    // Estimate five seconds per finish, including cups already off the row.
    // This only changes the hint. Direct handoff still checks the actual order.
    const queueSeconds =
      continuous && bulk(order) && (order.pickupAt ?? 0) <= s.time
        ? 5 *
          (1 +
            [...s.staff.hands, ...row.map((i) => s.slots[i])].filter(
              (x) => x?.label?.id === order.id,
            ).length)
        : 0
    const h = hands.findIndex(
      (c) =>
        !c?.foamUntil &&
        canStage(s, c, order) &&
        !(continuous && !crew?.group && finishLastMilk(s, order, row, c)) &&
        !(c.fruit && c.until - s.time <= queueSeconds) &&
        !(
          timed != null &&
          row.includes(timed) &&
          c.label.n === ticket?.n &&
          !ingredientError({ ...c, ice: true }, o)
        ),
    )
    if (h >= 0) {
      if (continuous && free >= 0) {
        const help = shareDairy(s, hands[h], order)
        if (help === '糖泵' && s.syrup.reader && typeof sugarNeed(s, hands[h]) === 'number')
          return ['读签头', hand(h) + '帮阿满扫杯签，按糖度补足']
        if (help)
          return [
            help,
            hand(h) +
              (help === '鲜奶'
                ? '帮阿满加奶，他那排还有杯子等着'
                : help === '糖泵'
                  ? '帮阿满压一泵糖，再看余量'
                  : '帮阿满从' + help + '舀一勺珍珠，再核对杯签'),
          ]
      }
      const left = row[0] === 3
      const pad = (left ? [...row].reverse() : row).find(
        (i) => !s.slots[i] && !locked(s, i) && !s.shaker?.jobs[i],
      )
      if (pad !== undefined)
        return [
          pad,
          hand(h) +
            '放' +
            (worktop(pad) ? worktop(pad) + '空台' : pad === 2 ? '茶阀右边绿垫' : left ? '左排' : '右排') +
            '，阿满接第' +
            hands[h].label.n +
            '杯',
        ]
    }
  }
  if (continuous && alternate) {
    const next = bookingRelay(s, order)
    if (next) return next
  }
  const pair = !crew?.group && pairGuide(s, order, mid)
  if (pair) return pair
  const parallel = !crew?.group && relay(s, order, mid, stage, continuous && alternate)
  if (parallel && (!s.open || (mid && !mid.lid && mid.label?.id === order.id)))
    return parallel
  if (s.open && !parallelTap && !(continuous && alternate && finishWhileFilling(s, order))) {
    if (!mid || mid.lid) return ['茶阀', '快关阀！接茶的杯子呢？']
    if (s.auto) return ['茶阀', '定量阀会自停 · 高音到量，低音回来看杯量']
    const target = base && source(mid) ? need : teaTarget(mid)
    return ['茶阀', manualPrompt(s, mid, target)]
  }
  const redHand = tool('红茶包')
  if (redHand >= 0) {
    if (
      blackStage(s) !== '空壶' ||
      !s.boiler.on ||
      s.boiler.litres < 1 ||
      s.clean.hands[redHand]
    )
      return ['红茶包', hand(redHand) + '红壶或热水未就绪，先退包']
    return ['泡红茶', hand(redHand) + '持包投壶，12 秒提篮']
  }
  const milkHand = nextMilkHand(hands)
  if (milkHand >= 0) {
    if (!exposureLeft(hands[milkHand]))
      return ['倒掉', hand(milkHand) + '丢掉离柜超时的奶盒']
    return s.dairy.shelf.length >= shelfSize
      ? ['收奶', hand(milkHand) + '奶架满了，先送回收奶柜']
      : ['奶架', hand(milkHand) + '拿奶盒点后场蓝牌入柜']
  }
  const carton = tool('干珠盒')
  if (carton >= 0)
    return s.dry.count >= shelfLimit || s.clean.hands[carton]
      ? ['收干珠', hand(carton) + '把余袋放回收货架']
      : ['干珠架', hand(carton) + '把干珠盒搬到锅旁，点架子上货']
  if (s.phase === 'closed') return [null, '按 Enter 下班，明早七点回来']
  const dryRod = s.clean.rod && s.time >= s.clean.rodUntil
  const bagHand = tool('厨余袋'),
    wetHand = tool('湿茶包'),
    dirty = s.clean.hands.indexOf(true)
  const delegated =
    (s.staff?.active && s.staff.collection) ||
    (s.prepper?.active && (s.prepper.collection || s.prepper.autoClean))
  // Tie the second liner before crossing the aisle. Both hands still need washing.
  if (continuous && bagHand >= 0 && free >= 0 && !delegated) {
    if (s.prep.rinds >= 4 && fill(s.bin) + s.prep.rinds * 2 <= binLimit)
      return ['清果皮', hand(free) + '把满桶瓜皮倒进新袋']
    if (fruitWaste(s.bin))
      return ['扎袋', hand(free) + '扎第二袋，左右手各提一袋']
  }
  if (bagHand >= 0) return ['厨余桶', hand(bagHand) + '先送到清洗站背后的绿桶']
  if (wetHand >= 0)
    return fill(s.bin) >= binLimit
      ? ['厨余桶', hand(wetHand) + '前台已满，湿茶包直接送后场绿桶']
      : ['倒掉', hand(wetHand) + '丢掉湿茶包，再去洗手']
  if (dirty >= 0) {
    const held = hands[dirty]
    if (held && !held.tool) {
      if (held.tainted || held.stale || cupExpired(s, held))
        return ['倒掉', hand(dirty) + '先回收这杯，再洗手']
      const pad = freePad(
        s,
        (i) => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i],
      )
      return pad < 0
        ? [null, '先腾一块杯垫寄放这杯，再洗手']
        : [pad, hand(dirty) + '先寄放杯子，腾手去洗']
    }
    if (!hands[dirty] && fruitWaste(s.bin) && !delegated)
      return ['扎袋', hand(dirty) + '顺手扎袋，送后场再洗手']
    const other = 1 - dirty
    if (
      continuous &&
      !held &&
      dryRod &&
      // Finish a time-critical drink before detouring for a later ticket.
      (hands[other] || s.rodWasher || !s.book.queue.some(o =>
        o.left === 1 && o.due - s.time <= 15 &&
        !(o.items ?? [o]).some(item =>
          !item.done && recipe(item).fruit && !recipe(item).blended
        )
      )) &&
      !s.clean.hands[other] &&
      !s.clean.cycle &&
      (s.rodWasher || !mainSocket(s)) &&
      !s.partner?.hands.some((c) => c?.tool === '捣棒') &&
      s.book.queue.some((o) =>
        (o.items ?? [o]).some(
          (item) => !item.done && recipe(item).fruit && !recipe(item).blended,
        ),
      )
    ) {
      if (s.rodWasher && (!hands[other] || tool('捣棒') === other))
        return ['原位洗棒', hand(other) + '按洗棒，再去洗手']
      if (!hands[other])
        return ['捣棒', hand(other) + '用干净手带上捣棒，顺路送洗']
      if (tool('捣棒') === other)
        return ['清洗站', hand(other) + '先送洗捣棒，再洗手']
    }
    return ['清洗站', hand(dirty) + '洗手，别把垃圾带回操作台']
  }
  // Intervene at a break in production, not mid-pour or on a hot basket.
  const stalled = s.prep.rinds >= 4 && s.prep.board?.cuts === 1
  const idleCounter =
    earlyCleanup &&
    (upstream || (!mid && !s.open)) &&
    !s.jug?.running &&
    !s.reserve?.flow &&
    !s.reserve?.brew &&
    s.reserve?.steepedAt == null
  const blockedPrep =
    !mid &&
    hands.every((c) => !c) &&
    !s.brew &&
    s.steepedAt == null &&
    needsPeelRun(s)
  if (stalled && delegated)
    return [
      null,
      s.staff?.active && s.staff.collection
        ? '阿满清皮中，给他留条路'
        : '小禾清皮中，给她留条路',
    ]
  if (
    !downstream && !delegated &&
    free >= 0 &&
    (stalled ||
      blockedPrep ||
      (hands.every((x) => !x) &&
        s.steepedAt == null &&
        !s.brew &&
        !s.blender?.mix &&
        !s.blender?.flow &&
        rindHint(s) &&
        (!o || !s.book.accepting || idleCounter)))
  ) {
    const key = hand(free)
    const help = s.prepper?.active
      ? '，或按 G 喊小禾'
      : s.staff?.active
        ? '，或按 G 喊阿满'
        : ''
    return !s.prep.rinds || fill(s.bin) + s.prep.rinds * 2 > binLimit
      ? ['扎袋', key + (rindHint(s) ? '有味了，先扎袋换桶' : '扎袋换桶') + help]
      : [
          '清果皮',
          key +
            (stalled
              ? '皮桶满了，先清果皮'
              : blockedPrep
                ? '皮桶满了，清空让小禾切下一颗'
                : '瓜皮有味了，先清果皮') +
            help,
        ]
  }
  const tip = tool('糖嘴')
  if (tip >= 0)
    return hands[tip].washed
      ? ['糖泵', hand(tip) + '装回净糖嘴']
      : ['洗糖嘴', hand(tip) + '把糖嘴送洗']
  if (o?.sugar && s.clean.tip === 'ready' && free >= 0)
    return s.clean.hands[free]
      ? ['清洗站', hand(free) + '先洗手再拿糖嘴']
      : ['洗糖嘴', hand(free) + '取回净糖嘴']
  if (o?.sugar && s.clean.tip === 'washing')
    return [null, tipHint(s) + '，洗好再取']
  if (o?.sugar && s.clean.tip === 'held')
    return [null, s.staff?.hands[0]?.tool === '糖嘴' ? tipHint(s) + '，让一步' : '搭档正拿着糖嘴']
  const bottle = tool('糖瓶')
  const rack = s.syrup
  const arrived = rack.delivery && rack.delivery.at <= s.time
  if (bottle >= 0) {
    const full = hands[bottle].count
    if (hands[bottle].expired) return ['糖瓶架', hand(bottle) + '退回过期红瓶']
    if ((!rack.left || syrupExpired(s)) && full)
      return ['糖泵', hand(bottle) + '把整瓶装上糖泵']
    if (!full && arrived && (hands[bottle].exchange || (!rack.left && !rack.full)))
      return ['糖浆交接', hand(bottle) + '用空瓶换整瓶']
    return ['糖瓶架', hand(bottle) + (full ? '整瓶归架' : '把空瓶退回下架')]
  }
  const exchange = earlyExchange(s)
  if (exchange)
    return [
      '加急换糖',
      hand(0) + '余签缺糖，叫加急换 ' + exchange.empty + ' 瓶 · 运费 ¥1',
    ]
  const emptyHead = emptyFeed(s, slot)
  const caps = tool('杯盖')
  if (caps >= 0) {
    if (emptyHead != null)
      return [
        feedName(emptyHead),
        hand(caps) + '把杯盖装入' + feedName(emptyHead),
      ]
    return (
      rowLidGuide(s, order, caps, hand) ?? [
        '封杯',
        hand(caps) + '把剩盖放回封杯台',
      ]
    )
  }
  const changing =
    s.staff?.task === '换卷膜' &&
    emptyHead != null &&
    s.staff.target === feedName(emptyHead)
  const reload =
    emptyHead != null && free >= 0 && !changing
      ? s.shaker.feed.film?.spare &&
        !hands[1] &&
        !s.clean.hands[1] &&
        !r?.hot &&
        !s.partner
        ? ['压盖开关', '右键拿架上卷膜，补空的' + feedName(emptyHead)]
        : ['封杯', hand(free) + '取五盖，补空的' + feedName(emptyHead)]
      : null
  if (s.time >= cutoff && !o) return ['打烊', '今天截单了，按 C 逐步收尾']
  if (
    !o &&
    !s.hands.some(Boolean) &&
    !s.brew &&
    s.steepedAt == null
  ) {
    const block = menuBlock(s)
    if (block)
      return [block.target, block.status + ' · ' + block.action +
        (s.phase === 'service' ? '，或按 C 收尾' : '')]
  }
  if (s.served && !o) return betweenOrders(s, continuous, idleCounter)
  if (o && !o.id) return [null, '按住 Tab 查单，R 对配方。按签制作']
  if (o && s.book.accepting && !continuous) {
    if (free < 0) {
      for (const id of ['抹布', '捣棒'])
        if (tool(id) >= 0)
          return [id, hand(tool(id)) + '先归还' + id + '，腾手暂停新单']
    }
    return [
      '接单开关',
      (free === 1 ? '右键' : '左键') +
        '点绿屏暂停新单，手头这杯照做 · Shift+H 连续跟单',
    ]
  }
  // The pending paper roll is visible even while finishing another drink.
  // Expired cartons still occupy the shelf but needn't delay dispatch.
  if (
    continuous &&
    earlyMilk &&
    !(s.prepper?.active && s.prepper.milkOrders) &&
    free >= 0 &&
    !s.open &&
    !s.jug?.running &&
    !s.partner &&
    tool('奶盒') < 0 &&
    !receivingMilk(s) &&
    s.money >= smallMilkPrice &&
    s.dairy.eta === null &&
    !s.dairy.dock.length &&
    (!s.kitchen.milk ||
      s.time >= s.kitchen.milkUntil ||
      (queuePrep(s) && s.kitchen.milk <= milkBuffer)) &&
    !s.dairy.shelf.some((c) => c.through >= s.day)
  ) {
    const left = s.time >= s.kitchen.milkUntil ? 0 : s.kitchen.milk
    const pending = s.printer.roll.filter(
      (l) =>
        !l.void &&
        recipe(l)?.milk &&
        s.book.queue.some(
          (q) =>
            q.id === l.id &&
            q.due > s.time + milkLead &&
            ((!left && q.qty === 1) ||
              (queuePrep(s) && q.pickupAt != null && q.qty > 1)),
        ),
    )
    const nextMilk =
      pending.reduce((ml, l) => ml + recipe(l).milk, 0) > left &&
      openMilkGap(s, s.book.queue) > 0 && pending[0]
    if (nextMilk && s.money < milkPrice)
      return [
        '订小奶',
        hand(free) +
          '提前订两小盒奶 ¥' +
          smallMilkPrice +
          ' · #' +
          nextMilk.id +
          ' 要鲜奶',
      ]
    if (nextMilk)
      return [
        '订奶',
        hand(free) +
          '提前订两盒奶 ¥' +
          milkPrice +
          ' · #' +
          nextMilk.id +
          ' 要鲜奶，配送要 ' +
          milkLead +
          ' 秒',
      ]
  }
  const sweep = rowStep(s, order, layoutRow) ?? fruitRow(s, order, layoutRow)
  if (sweep) return sweep
  const stripHand = tool('标签')
  if (stripHand >= 0) {
    const first = hands[stripHand].strip[0]
    const ready =
      first &&
      !first.void &&
      first.id === order?.id &&
      (!ticket || ticket === nextLabel(s) || ticket.n === first.n)
    if (ready && free >= 0 && !s.clean.hands.some(Boolean) && availableCups(s))
      return ['取杯', hand(free) + '取空杯，另一手的签先拿着', first]
    if (ready && !handLabelBlock(s, stripHand) && blank(hands[1 - stripHand]))
      return [
        null,
        (stripHand ? 'E' : 'Q') +
          ' 贴到手中杯 · ' +
          first.n +
          ' 号 ' +
          description(first),
        first,
      ]
    return [
      '标签机',
      hand(stripHand) + (first?.void ? '退回废签' : '放回余签，腾手做茶'),
    ]
  }
  if (o && s.bagScale && hands.every((c) => !c)) {
    for (const [key, bag] of Object.entries(s.bays)) {
      const hold = weightHold(bag)
      if (
        hold &&
        bag.cups[0]?.label.id === o.id &&
        !bag.cups.some((c) => flagged(s, c))
      ) {
        const target = s.staff?.target
        if (
          s.staff?.task?.startsWith('抽杯补') &&
          repairPlan(s, target)?.cup.label.n === hold.n &&
          target.startsWith('抽' + key)
        )
          return [key, '阿满来抽 ' + hold.n + ' 号杯' + (s.staff.task === '抽杯补珠' ? '补珍珠' : s.staff.task.slice(2)) + '，给取餐位让条路']
        const freeHand = hands.indexOf(null)
        const advice = hold.sugarDelta > 0 ? '多糖须重做' :
          hold.sugarDelta < 0 ? '揭盖后读签补糖' : '检查杯签和配料'
        return [key, weightText(hold) + (freeHand < 0 ? ' · 先腾一只手再抽橙盖' :
          ' · 对准橙盖按 ' + (freeHand ? 'E' : 'Q') + ' 单取，' + advice)]
      }
    }
  }
  if (
    !ticket &&
    o &&
    s.staff?.rushBay &&
    s.staff.hands.some(
      (b) => b?.cups?.[0]?.label.id === o.id && b.cups.length === o.left,
    )
  )
    return [null, '阿满正提最后一袋，给出餐口留条路']
  const bag = tool('打包袋')
  if (bag >= 0) {
    const direct = carryOut(s, bag, hand)
    if (direct) return direct
  }
  const packing =
    o && ((downstream && bulk(o)) || o.riderAt != null || o.pickupAt != null) ? packingTarget(s, o) : null
  if (packing) {
    for (const [h, c] of hands.entries()) {
      const advice = expiryAdvice(s, c, order)
      if (advice)
        return [advice[0], hand(h) + '第 ' + c.label.n + ' 杯 · ' + advice[1]]
    }
  }
  if (packing?.wait) return packing.wait
  const cooking = potJob(s, s.prepper)
  const nextBatch = cooking ? null : pearlBatch(s, order)
  if (nextBatch) return nextBatch
  const alternating = slushRelay(s, order, packing?.bay, hand)
  if (alternating) return alternating
  const double = pairedPickup(s, order, packing?.bay, stage)
  if (double) return double
  if (
    bag >= 0 &&
    free >= 0 &&
    packing &&
    hands[bag].cups[0]?.label.id === o.id
  ) {
    const pick = handPick(s, hands[bag])
    if (pick?.kind)
      return [
        null,
        '按 ' +
          (bag ? 'E' : 'Q') +
          ' 取出第 ' +
          pick.cup.label.n +
          ' 杯' +
          (hands[bag].sealed ? '（会撕封签）' : '') +
          (pick.kind === 'foam'
            ? '，放回袋子再重摇'
            : pick.kind === 'heat'
              ? '，放回袋子再揭盖回温'
              : '，检查后补做'),
        pick.cup.label,
      ]
  }
  if (
    bag >= 0 &&
    packing?.bay &&
    !s.bays[packing.bay] &&
    (!hands[bag].cups.length || hands[bag].cups[0].label.id === o.id)
  )
    return [
      packing.bay,
      hand(bag) +
        '在' +
        packing.bay +
        '放好袋子' +
        (!hands[bag].used && slushLabel(o) && o.left > 1
          ? ' · 怕化可先点制冰机加冰袋 ¥0.50'
          : ''),
    ]
  if (bag >= 0 && hands[bag].cups.length)
    return [null, '袋里还有茶，先核对订单和窗口空位']
  if (row && s.staff.bagging && !ticket) {
    const check = packingTarget(s, order).wait
    if (check) return check
  }
  if (
    row &&
    !ticket &&
    !s.printer.roll.some((l) => l.id === order.id) &&
    (row.some((i) => canStage(s, s.slots[i], order)) ||
      s.staff.hands.some((c) => canStage(s, c, order)))
  )
    return [row[0] === 3 ? '取瓜' : '取杯', '往这边让开杯排，不用点，等阿满交完尾单']
  if (o && !ticket && o.qty > 1)
    return s.printer.roll.some((l) => l.id === o.id)
      ? ['标签机', '等纸签印好']
      : [null, '查一下剩下的杯签在谁手上，或检查装好的袋子']
  if (tool('捣棒') >= 0 && dryRod)
    return [
      s.rodWasher ? '原位洗棒' : '清洗站',
      hand(tool('捣棒')) + '棒上残留到期，送洗',
    ]
  if (tool('捣棒') >= 0) {
    const rod = tool('捣棒')
    const h = 1 - rod
    const cup = hands[h]
    if (!gripStrikeBlock(s, h) && !recipe(cup.label)?.blended &&
        (!cup.lemon || cup.ice)) {
      const edge = !!hands[rod].edge
      const left = strikesLeft(cup, edge)
      if (left) return [null, '按住 ' + (h ? 'E' : 'Q') +
        (edge ? ' 沿壁捶皮' : ' 中心捣果') + '，还差 ' + left + ' 下']
      if (strikesLeft(cup, !edge)) return [null, '点 ' + (rod ? 'E' : 'Q') +
        (edge ? ' 换中心' : ' 换沿壁')]
    }
    return ['捣棒', hand(rod) + '还棒，腾手做下一步']
  }
  const catchHand = hands.findIndex((c) => c?.catchTray)
  if (catchHand >= 0)
    return hands[catchHand].count && hands[catchHand].dates[0] > s.time
      ? ['加瓜', hand(catchHand) + '把接瓜盒里的瓜补进加瓜台']
      : ['接瓜盒', hand(catchHand) + '归还砧板右侧的接瓜盒']
  const basin = tool('瓜盆')
  if (
    basin >= 0 &&
    !hands[basin].count &&
    !s.clean.hands[basin] &&
    !s.melon &&
    r?.fruit &&
    order &&
    s.prep.catchDates[0] > s.time &&
    (!s.prep.board || s.prep.catchDates.length === 5)
  )
    return ['接瓜盒', hand(basin) + '拿空盆换瓜，下一批可以接着切']
  if (basin >= 0 && hands[basin].count && !fruitDocked(s))
    return ['加瓜', hand(basin) + '余瓜倒回加瓜台']
  const scoopHand = tool('冰斗')
  if (scoopHand >= 0) {
    if (spentDoser(hands[scoopHand], s.time))
      return ['冰斗', 'Shift + ' + hand(scoopHand) + '点挂架排水，留住剩冰']
    const sweep = sweepGuide(s, order, scoopHand, hand(scoopHand))
    if (sweep) return sweep
  }
  const receiver = hands[1 - scoopHand]
  if (
    scoopHand >= 0 &&
    hands[scoopHand].count &&
    receiver?.label &&
    !receiver.lid &&
    !receiver.atBlender &&
    receiver.tea &&
    receiver.sugar >= receiver.label.sugar &&
    Number(receiver.ice || 0) < iceNeeded(receiver.label)
  )
    return [null, (scoopHand ? 'E' : 'Q') + ' 把冰倒进另一手的杯子']
  for (const name of ['冰斗', '五连杯', '瓜盆', '抹布', '打包袋']) {
    if (tool(name) >= 0) return [name, hand(tool(name)) + '先归还' + name]
  }
  if (!mid && !s.open && !locked(s, 1) && free < 0 && order &&
      hands.every(c => c?.black && c.label?.id === order.id &&
        recipe(c.label)?.infusion && !c.lid && !flagged(s, c) &&
        !ingredientError(c, c.label))) {
    const next = hands.findIndex(c => !hotEnough(c, s.time))
    if (next >= 0 && hotEnough(hands[1 - next], s.time))
      return [1, hand(next) + '把凉的那杯换上热垫，另一手去封杯']
  }
  if (continuous && !packing) {
    const paired = pairFinish(s, order, slot, hand)
    if (paired) return paired
  }
  const reuse = useMilkCup(s, ticket, r, slot, signed, free, hand)
  if (reuse) return reuse
  const rescue = saveExcess(s, ticket, r, source, hand, tilted)
  if (rescue) return rescue
  // Keep the focused cup in hand. A different order can wait on a
  // passive pad without starting a valve or a shaking cycle.
  const otherOrder = (c) =>
    o && c?.label && !c.label.void && c.label.id !== o.id
  const otherHand = hands.findIndex(otherOrder)
  if (otherHand >= 0) {
    const pad = freePad(
      s,
      (i) => i !== 1 && !locked(s, i) && !(s.shaker && shakerPads.includes(i)),
    )
    if (pad < 0) {
      const ready = hands[signed]
      if (
        !packing &&
        ready?.lid &&
        !flagged(s, ready) &&
        !errorFor(ready, ready.label, s.time)
      )
        return ['出餐', hand(signed) + '先交 #' + o.id + '，另一手端稳']
      return [
        null,
        '另一单 #' +
          hands[otherHand].label.id +
          ' · 先腾一块空垫，避开茶阀和摇茶机',
      ]
    }
    return [
      pad,
      hand(otherHand) +
        '寄放另一单 #' +
        hands[otherHand].label.id +
        '，接着做 #' +
        o.id,
    ]
  }
  if (
    free >= 0 &&
    !parallelTap && otherOrder(mid) &&
    (!hands[cup] || (hands[cup].tea < r.tea - r.tolerance && !r.layered))
  )
    return [1, hand(free) + '取出阀下另一单 #' + mid.label.id + '，先腾出茶阀']
  if (free < 0) {
    const ready = ticket ? hands.findIndex((c) => c?.label === ticket) : -1
    if (
      ready >= 0 &&
      o?.drink === 'jasmine' &&
      source(hands[1 - ready]) &&
      !packing
    ) {
      const tea = hands[ready],
        key = hand(ready)
      if (
        Math.abs(tea.tea - r.tea) <= r.tolerance &&
        !tea.tainted &&
        !tea.stale &&
        !cupExpired(s, tea)
      ) {
        if (!tea.lid && o.ice && !tea.ice)
          return [s.ice.bin ? '加冰' : '制冰机', key + '按杯签加冰']
        if (!tea.lid) return ['封杯', key + '压紧杯盖']
        if (!errorFor(tea, o, s.time))
          return ['出餐', key + '递出纯茶，另一手留着余茶']
      }
    }
    // A cancelled pour can leave a jug in one hand and the next cup
    // in the other. Parking the cup would make it the next pickup again.
    if (pitcher >= 0 && jug && !jug.dock && cup >= 0)
      return ['壶座', hand(pitcher) + '放回分茶壶，另一手留杯']
    const pad = freePad(s, (i) => i > 2)
    if (cup >= 0 && pad >= 0) {
      const park =
        (signed === cup && !hands[1 - cup]?.label && blank(hands[1 - cup])) ||
        (hands[cup] === mixReceiver(s) && !hands[1 - cup]?.tool)
          ? 1 - cup
          : cup
      return [pad, hand(park) + '点空圆垫寄放杯子，腾出一只手']
    }
    if (tool('茶包') >= 0)
      return ['茶包', hand(tool('茶包')) + '把茶包放回架上']
    if (book >= 0) return hangBook()
    return [null, '两手都占着，先放下手里的东西']
  }
  // The red pot can fill a second infusion while the centre pad stays hot.
  // Leave an empty hand to finish the first cup and stage only one ahead.
  if (
    !s.partner && !s.wings && !s.open && !s.moving &&
    order && mid?.label?.id === order.id && mid.black && heating(mid, s.time) &&
    recipe(mid.label)?.infusion && !s.clean.hands.some(Boolean) &&
    !s.slots.some((c, i) => i !== 1 && c?.label?.id === order.id) &&
    free >= 0 && !locked(s, 1)
  ) {
    const second = hands[1 - free]
    const label = second?.label ?? nextLabel(s)
    const brew = recipe(label)
    const pouring = blackStage(s) === '可接茶' &&
      s.blackPot.until > Math.max(s.time + 18, checkAt(s, order)) &&
      s.blackPot.ml >= brew?.tea
    const slices = s.citrus?.ready
    const ready = slices?.length
      ? slices[0].until > Math.max(s.time + 18, checkAt(s, order))
      : !s.sliceMotor && !s.citrus?.motor
    if (label?.id === order.id && label.n !== mid.label.n && !hotEnough(second, s.time) &&
        brew?.black && brew.infusion && !label.void &&
        (second?.lemon || ready) && (pouring || second?.black)) {
      const key = hand(1 - free)
      if (!second && !atTemperature(mid, s.time) && availableCups(s))
        return ['取杯', hand(free) + '趁热浸拿下一只杯，先别动热垫']
      if (blank(second) && !second.label)
        return ['标签机', key + '第一杯留垫，先贴下一张热饮签']
      if (second?.label && !second.lid && !flagged(s, second)) {
        if (blank(second)) return ['柠檬片', key + '下一杯也夹七片，不捶']
        if (second.lemon && !second.tea)
          return ['接红茶', key + '趁第一杯保温，接足下一杯红茶']
        if (second.black && !ingredientError(second, label))
          return atTemperature(mid, s.time)
            ? [1, hand(free) + '空手取绿灯杯，另一手准备接上热垫']
            : [null, '等热浸绿灯，两手接换，别开阀']
      }
    }
  }
  // A second ticket under the tap must keep its own recipe. Park the
  // unfinished cup before focusing on the one blocking the valve.
  if (
    !parallelTap && mid &&
    o &&
    hands[cup]?.label?.id === o.id &&
    hands[cup].tea < r.tea - r.tolerance &&
    !r.layered
  ) {
    const pad = freePad(s, (i) => i !== 1)
    return pad < 0
      ? [null, '腾个空杯垫，先处理阀下那杯']
      : [pad, hand(cup) + '寄放手里这杯，先腾出茶阀']
  }
  const backup = s.reserve
  const lift = !upstream && !parallelTap && lane !== '备瓜' && liftTea()
  if (lift) return lift
  const current = slot >= 0 ? s.slots[slot] : hands[cup]
  const saved =
    !current && ticket && !r.layered && !r.black
      ? s.slots.findIndex(
          (x, i) =>
            i !== 1 &&
            (source(x) ||
              (x?.label?.void &&
                inPlannedRow(order, layoutRow, i) &&
                bareTea(x) &&
                x.until != null &&
                !warmth(x, s.time) &&
                !x.blended)) &&
            x.tea > 0 &&
            x.tea <= r.tea + r.tolerance &&
            !locked(s, i) &&
            !s.shaker?.jobs[i] &&
            !pickupRisk(s, { label: ticket }, x.until),
        )
      : -1
  const docked = s.blender?.cup
  if (docked && (r.blended || docked.label?.void)) {
    // Only mark actions as targets. Following a wait marker used to pull
    // the receiver off the stand again while the motor was still running.
    if (
      s.blender.mix && s.blender.until > s.time + 1 && !flagged(s, docked) &&
      docked.label?.id === o?.id && packing?.bay && !s.bays[packing.bay] &&
      !s.opener?.left && !s.staff?.bagging && hands.every((c) => !c) &&
      !s.clean.hands.some(Boolean)
    )
      return ['打包袋', hand(free) + '趁搅打先拿空袋，绿灯再取杯']
    if (s.blender.flow?.stand) return [null, '自动接料中，绿灯取杯']
    if (s.blender.until && s.blender.mix && !flagged(s, docked))
      return [null, '等停机自动接杯，两手可以备下一杯']
    if (standOrder(s))
      return [null, '阿满会取杯，给他留出走道，也可以自己接手']
    if (free < 0) return [null, '腾一只手取架上的杯子']
    return [
      '接杯架',
      hand(free) +
        (flagged(s, docked) ? '取下异常杯检查' : '取回接杯架上的杯子'),
    ]
  }
  if (r.blended && s.blender?.mix && !current?.blended) {
    if (s.blender.flow)
      return [
        null,
        s.blender.flow.out ? '等接杯完毕再封杯' :
          s.blender.flow.dock ? '倒完顺手挂杯，绿灯再取' : '倒完自动合盖搅打',
      ]
    if (cupExpired(s, s.blender.mix) && !s.blender.until)
      return ['冲洗搅拌机', '缸内到期，空手弃料冲洗']
    const receiver = mixReceiver(s)
    if (receiver) {
      if (s.partner?.hands.includes(receiver))
        return [null, '搭档拿着接料杯，留出搅拌机口']
      const pad = s.slots.indexOf(receiver)
      if (pad >= 0) {
        if (free < 0) return [null, '腾一只手取回接料杯']
        return [pad, hand(free) + '取回 ' + receiver.label.n + ' 号接料杯']
      }
    }
    const receivingHand = receiver ? hands.indexOf(receiver) : cup
    const targetRecipe = receiver ? recipe(receiver.label) : r
    if (
      targetRecipe.pearls &&
      hands[receivingHand]?.pearls > targetRecipe.pearls
    )
      return [null, '珍珠多了，先放下这杯，换空杯接回']
    if (
      targetRecipe.pearls &&
      hands[receivingHand] &&
      volume(hands[receivingHand]) ===
        (hands[receivingHand].pearls || 0) * 45 &&
      (hands[receivingHand].pearls || 0) < targetRecipe.pearls &&
      !hands[receivingHand].lid &&
      !flagged(s, hands[receivingHand])
    ) {
      const receiverCup = hands[receivingHand]
      if (
        s.blender.stand &&
        s.blender.until &&
        receiverCup.label &&
        s.staff?.portionDuty &&
        s.staff.collectStand
      ) {
        const order = s.book.queue.find((o) => o.id === receiverCup.label.id)
        const blender = { ...s.blender, cup: receiverCup }
        if (order && canLeaveStand({ ...s, blender }, order))
          return ['接杯架', hand(receivingHand) + '放上架，阿满接走后按签补珍珠']
      }
      const { source } = selectPearls(
        s,
        receiverCup,
        targetRecipe.pearls - (receiverCup.pearls || 0),
      )
      if (source)
        return [
          source,
          hand(receivingHand) +
            (hands[receivingHand].pearls
              ? '接料杯再铺一勺珍珠'
              : targetRecipe.pearls === 2
                ? '趁搅打给接料杯铺两勺珍珠'
                : '趁搅打给接料杯铺一勺珍珠'),
        ]
    }
    if (
      s.blender.stand &&
      s.blender.until &&
      hands[receivingHand] &&
      !flagged(s, hands[receivingHand]) &&
      volume(hands[receivingHand]) ===
        (hands[receivingHand].pearls || 0) * 45 &&
      !hands[receivingHand].lid
    )
      return ['接杯架', hand(receivingHand) + '放上接杯架，停稳自动接']
    if (s.blender.until) return ['搅拌机', '自动搅打中，停稳再接']
    if (s.blender.mix.slushUntil && !slushLeft(s.blender.mix, s.time))
      return ['冲洗搅拌机', '冰沙化了，空手弃料重做']
    if (!receiver && slot >= 0) return [slot, hand(free) + '取回空杯']
    return hands[receivingHand]
      ? [
          '搅拌机',
          hand(receivingHand) +
            (hands[receivingHand].pearls ? '用珍珠底杯接回' : '用空杯接回') +
            targetRecipe.name,
        ]
      : ['取杯', '取空杯接' + targetRecipe.name]
  }
  // The last tea may already be in the separate pouring cup.
  const enoughForLayer =
    base &&
    [mid, hands[cup]].some((c) => source(c) && c.tea >= need - r.tolerance)
  const milkWindows = []
  const openingDemand = s.phase === 'prep' && s.prepPage ? prepDemand(s, milkWindows) : null
  if (
    openingDemand && continuous && earlyMilk && queuePrep(s) &&
    s.boiler.on && !s.partner && !s.open && !s.brew &&
    !s.leaves.spent && hands.every((c) => !c) &&
    !(s.prepper?.active && s.prepper.morningMilk)
  ) {
    const plan = morningMilk(s, milkWindows)
    if (plan?.price && !s.dairy.dock.length)
      return [plan.id, '左键订两' + (plan.id === '订小奶' ? '小' : '大') +
        '盒奶 ¥' + plan.price + ' · 预订缺 ' + plan.gap + ' ml，先别开盒 · J 暂缓']
    if (plan && !(s.prepper?.active && s.prepper.milkDuty)) {
      if (plan.id === '奶架') return ['奶架', '左键撤过期奶，腾位收货 · J 暂缓']
      if (plan.id === '收奶') return ['收奶', '左键先清收奶柜，入柜后再算缺口 · J 暂缓']
    }
  }
  if (continuous && r.black && order) {
    const parallel = redInterval(s, order, current, free, earlyMilk, earlyFruit)
    if (parallel) return parallel
  }
  const redOnly = openingDemand?.black && !openingDemand.tea
  if (
    openingDemand?.black &&
    (redOnly || s.brew || s.tea) &&
    !s.open &&
    hands.every((c) => !c) &&
    blackStage(s) === '空壶'
  ) {
    const nextRed = blackGuide(s, free, cup, r, hand)
    if (nextRed[0] || !s.prepper?.redOrder) return nextRed
  }
  const needsTea =
    !redOnly &&
    !r.black &&
    !enoughForLayer &&
    !((current ?? s.slots[saved])?.tea >= r.tea - r.tolerance)
  if (
    r.black &&
    !s.open &&
    !s.jug?.running &&
    !current?.tea &&
    !s.slots[saved]?.tea
  ) {
    const step = blackGuide(s, free, cup, r, hand)
    if (step && step[0]) return step
    if (step && signed >= 0 && blackStage(s) !== '浸泡中') return step
  }
  const packet = tool('茶包')
  const assignedBatch = s.prepper?.active && s.prepper.startTea ? openingLitres(s) : 0
  const staffPacket = s.prepper?.hands[0]
  const openingStock = teaLitres(s.leaves) + (staffPacket?.tool === '茶包' ? staffPacket.litres : 0)
  const teaWork =
    packet < 0 && s.prepper?.active ? teaJob(s, s.prepper)?.[0] : null
  if (needsTea && !s.brew && (!s.tea || teaExpired(s)) && readyReserve(s)) {
    if (s.jug?.running) return ['大口阀', hand(free) + '先关大口阀']
    if (teaWork === '换过期茶') return [null, '小禾来下放备茶，给黄牌让个位']
    if (!s.tea && s.autoFeed) return [null, '等备茶自动下放']
    return ['备茶下放', hand(free) + '点黄牌，把备茶放到主桶']
  }
  const fetching = teaWork === '叫茶盒' || teaWork === '搬茶盒'
  const loading = ['取干茶', '添小袋', '续泡等水', '手动续泡', '装预投仓', '泡备茶'].includes(teaWork)
  const waitingTea = teaWork === '排过期茶'
    ? '小禾排过期茶，给主桶让个位'
    : loading && !s.tea && !s.brew
      ? '等小禾投茶，给茶架和茶桶留条路'
      : backup?.flow && !s.tea
        ? '等备茶流入主桶就能接茶'
        : backup?.brew && (!s.tea || teaExpired(s))
          ? backup.autoLift
            ? '备桶浸泡中，到点自动提篮'
            : '备桶浸泡中，绿灯后提篮'
          : null
  const needFruit = downstream ? false : o ? r.fruit : s.phase === 'prep' && firstBatch(s).fruit
  // For consecutive full rows, one jug (1.5 L) is the last draw.
  // Keep the ordinary 1 L trigger for single cups and mixed recipes.
  const pumpRows =
    layoutRow === 'left' &&
    s.press?.pump &&
    s.auto &&
    order?.admin &&
    order.drink === 'melon' &&
    !order.items &&
    !s.partner &&
    order.left >= 10
  const replenish = !upstream && !parallelTap && needsTea && !waitingTea && (!s.tea || teaExpired(s))
  if (lane && continuous && earlyFruit && hands.every(c => !c)) {
    const purchase = openingSupplies(s, lane)
    if (purchase) return purchase
  }
  if (lane === '备瓜' && s.melon && !s.prep.board && !s.prep.sink && melon < 0)
    return s.tea
      ? ['接单开关', '左键点绿屏开门，搭档在茶桶边接应']
      : [null, '瓜备好了，等搭档提篮再去绿屏开门']
  if (lane !== '备瓜' && !s.boiler.on && replenish)
    return [
      '烧水机',
      hand(free) +
        (lane === '泡茶' ? '开烧水机，瓜交给搭档' : s.loader?.packet
          ? '打开烧水机，预投仓已放好茶包'
          : !teaLitres(s.leaves) && s.leaves.eta === 0
            ? '开烧水机，趁烧水去后场收茶'
            : needFruit
              ? '开烧水机，先去切瓜，别在这儿站岗'
              : '开烧水机，顺手拿茶包'),
    ]
  // Use only visible bookings. Start the two deliveries during opening
  // work, without opening milk or cooking pearls before they are needed.
  if (
    s.phase === 'prep' &&
    continuous &&
    earlyFruit &&
    queuePrep(s) &&
    !s.partner &&
    hands.every((c) => !c) &&
    !s.open &&
    !s.brew &&
    !s.leaves.spent
  ) {
    const demand = prepDemand(s)
    if (
      demand.pearls &&
      !s.dry.count &&
      s.dry.eta === null &&
      s.money >= boxPrice &&
      s.kitchen.pot.stage === 'empty' &&
      !s.kitchen.tray?.left
    )
      return [
        '订干珠',
        '左键订干珠 ¥' +
          boxPrice +
          ' · 预订要 ' +
          demand.pearls +
          ' 勺，送货时继续备料 · J 暂缓',
      ]
  }
  if (continuous && alternate && earlyFruit) {
    const dry = dryPlan(s)
    if (dry) return dry
  }
  if (continuous && earlyFruit && !cooking) {
    const nextPot = pearlPlan(s)
    if (nextPot) return nextPot
  }
  // Start delivery while there is still other prep to do. Open the carton
  // only when the labelled cup is ready for milk.
  const ahead =
    order?.left >= 6 &&
    hands.every((c) => !c) &&
    !s.partner &&
    !s.slots.some((c) => c?.label?.id === order.id && !blank(c))
  const remaining = ahead ? pendingLabels(s, order) : []
  if (
    ahead &&
    !(continuous && alternate && queuePrep(s)) &&
    order.due > s.time + dryLead &&
    !s.prepper?.dryDuty && s.prepper?.hands[0]?.tool!=='干珠盒' &&
    s.money >= boxPrice &&
    !s.dry.count &&
    s.dry.eta === null &&
    remaining.reduce((sum, l) => sum + (recipe(l)?.pearls || 0), 0) > 6
  )
    return ['订干珠', '左键提前订干珠，趁送货先做下一杯']
  const needsMilk =
    o &&
    r.milk &&
    !current?.milk &&
    (!s.kitchen.milk || s.time >= s.kitchen.milkUntil)
  const dairy = s.dairy
  if (
    (needsMilk ||
      (ahead &&
        order.due > s.time + milkLead &&
        s.money >= smallMilkPrice &&
        s.kitchen.milk <= milkBuffer &&
        remaining.reduce((sum, l) => sum + (recipe(l)?.milk || 0), 0) >
          s.kitchen.milk)) &&
    !dairy.shelf.length &&
    openMilkGap(s, s.book.queue) > 0 &&
    dairy.eta === null &&
    !dairy.dock.length &&
    !receivingMilk(s) &&
    !s.partner?.hands.some((c) => c?.tool === '奶盒')
  ) {
    if (s.prepper?.active && s.prepper.milkOrders) {
      const purchase = milkPurchase(s)
      if (purchase === '缺款') return [null, '小禾代订奶款不够 · 查账或自行订货']
      if (purchase) return [null, '小禾负责订奶 · ' + (s.prepper.target === purchase ? '给订奶牌让个位' : '可先做别杯')]
    }
    if (s.money >= smallMilkPrice && s.money < milkPrice)
      return [
        '订小奶',
        hand(free) + '订两小盒奶 ¥' + smallMilkPrice + ' · 24 秒送达',
      ]
    return canBorrow(s)
      ? ['奶架', hand(free) + '空柜赊两盒奶 ¥14 · 24 秒送达']
      : ['订奶', hand(free) + '订两盒奶 ¥10 · 24 秒送达']
  }
  if (lane === '泡茶') {
    if (!s.brew && !s.tea && packet < 0 && !teaLitres(s.leaves) && !s.leaves.spent)
      return s.leaves.eta === null
        ? ['订茶', hand(free) + '茶架空了，点黄牌订一盒']
        : ['收茶', s.leaves.eta ? '等茶盒到后场' : hand(free) + '取茶盒，带回前台茶包架']
    if (s.brew) return ['泡茶', '浸泡中，听见两声再提篮 · 搭档负责开门']
    if (s.tea && packet < 0)
      return [null, s.melon ? '茶和瓜齐了，搭档去绿屏开门' : '茶好了，搭档还在备瓜']
    if (packet >= 0 || teaLitres(s.leaves) || s.leaves.spent || s.leaves.rinse)
      return startTea()
  }
  if (melon >= 0)
    return hands[melon].washed
      ? [
          '切瓜',
          hand(melon) +
            (s.prep.cutter?.on
              ? '放到切配机'
              : hands[melon].mini
                ? '按住砧板，切到两份'
                : '按住砧板，切到五份'),
        ]
      : ['洗瓜', hand(melon) + '把整瓜放进洗瓜池']
  const fruitWorker = s.prepper ?? s.staff
  const receiving =
    s.prepper?.active && s.prepper.receive && s.prepper.fruitPrep && !!order
  const workerName = s.prepper ? '小禾' : '阿满'
  if (
    !receiving &&
    fruitWorker?.fruitPrep &&
    fruitWorker.active &&
    needFruit &&
    !s.melon &&
    ['取整瓜', '放瓜冲洗', '等冲洗', '取净瓜', '上砧板', '手切西瓜'].includes(
      fruitWorker.task,
    )
  )
    return [null, workerName + '正在' + fruitWorker.task + '，左边留条路']
  if (fruitWorker?.task === '端瓜' && s.prep.catchDates[0] > s.time)
    return [null, workerName + '来端瓜，砧板右侧留个空位']
  if (
    fruitWorker?.hands[0]?.catchTray &&
    fruitWorker.hands[0].count &&
    !s.melon &&
    needFruit
  )
    return [null, workerName + '在送瓜，先让开加瓜台']
  if (
    !downstream && s.prep.catchDates.length &&
    (!s.prep.board ||
      s.prep.catchDates.length === 5 ||
      s.prep.catchDates[0] <= s.time)
  )
    return [
      '接瓜盒',
      hand(free) +
        (s.prep.catchDates[0] <= s.time
          ? '清理盒内过期瓜'
          : '到砧板右侧端接瓜盒补台'),
    ]
  const boardFull = s.prep.board?.cuts >= 2 && storedPortions(s) >= 10 &&
    s.prep.board.until > s.time && !!order
  if (!downstream && s.prep.board && !boardFull && (!receiving || s.prep.board.until <= s.time))
    return s.prep.board.until <= s.time
      ? ['弃板瓜', '板上的瓜过期了，先弃掉']
      : s.prep.cutter?.on
        ? ['切配机', '自动切配中，留意皮桶和瓜盒']
        : ['切瓜', hand(free) + '按住砧板，切完这颗瓜']
  if (
    s.citrusStock?.place === 'sink' &&
    free >= 0 &&
    !rinsing(s, s.citrusStock)
  )
    return ['洗瓜', hand(free) + '取出净柠檬筐']
  if (!downstream && s.prep.sink && !receiving)
    return [
      '洗瓜',
      s.prep.sink.remaining
        ? '等绿灯亮，按住池里的瓜拖到砧板'
        : hand(free) + '按住净瓜拖上砧板',
    ]
  if (fruitExpired(s)) return ['加瓜', hand(free) + '清掉过期的瓜']
  if (
    continuous &&
    earlyFruit &&
    s.citrusStock &&
    !s.brew &&
    !receiving &&
    !s.slots[1] &&
    hands.every((c) => !c) &&
    ((s.phase === 'prep' && citrusListed(s)) ||
      (r.lemon && !s.citrus?.ready.length))
  ) {
    const collect = collectBasket(s, free)
    if (collect) return collect
  }
  function startTea() {
    if (s.prepper?.active && (s.prepper.liftOpening || s.prepper.liftRefill) && s.steepedAt != null)
      return [null, '等小禾提篮，给茶桶留个位']
    if (assignedBatch) {
      if (packet >= 0) return ['茶包', hand(packet) + '退回干茶，让小禾按预订取料']
      if (s.boiler.hold && s.boiler.litres < assignedBatch)
        return ['补水开关', hand(free) + '恢复补水，小禾首桶要 ' + assignedBatch + ' 升']
      if (openingStock < assignedBatch && !s.prepper.teaSupply && !teaInTransit(s)) {
        if (s.leaves.eta === null) return ['订茶', '首桶还差茶包，点黄牌订一盒']
        if (s.leaves.eta === 0) return ['收茶', '首桶缺茶包，去后场取茶盒']
      }
      if (!s.leaves.spent) return [null, '小禾按预订泡首桶，给茶架和主桶留条路']
    }
    if (teaWork === '取主桶茶渣') return [null, '等小禾取主桶茶渣']
    if (s.leaves.spent) return ['取茶渣', hand(free) + '取出湿茶包，再泡新茶']
    if (s.leaves.rinse) return ['泡茶', '滤篮正在冲洗']
    if (s.loader?.packet) {
      if (s.tea) return ['排茶', '按住排掉过期茶，预投仓等空桶']
      if (s.boiler.hold && s.boiler.litres < s.loader.packet.litres)
        return ['补水开关', refillAdvice(s, s.loader.packet.litres, '恢复补水，预投仓等热水')]
      return [null, '热水够了自动投茶，无需再拿茶包']
    }
    const take = packetGuide(s, packet < 0 ? free : packet)
    if (take) return take
    if (packet < 0) return ['收茶', '等茶盒到货']
    if (s.boiler.hold && s.boiler.litres < (hands[packet].litres ?? 3))
      return ['补水开关', hand(free) + refillAdvice(s, hands[packet].litres ?? 3, '恢复自动补水泡茶')]
    return [
      '泡茶',
      s.boiler.litres < (hands[packet].litres ?? 3)
        ? (hands[packet].litres ?? 3) === 3
          ? '等三格绿灯，热水要三升'
          : '等绿灯，热水要 ' + hands[packet].litres + ' 升'
        : hand(packet) + '把茶包投入茶桶',
    ]
  }
  // Use the last cut batch while the next delivery travels. Never count
  // unseen future arrivals, or interrupt a handoff to suggest a purchase.
  const opening =
    s.phase === 'prep' && !s.book.off?.melon ? visibleOffer(s)?.take : 0
  const group = bulk(order) || opening >= 5
  const advance =
    continuous &&
    earlyFruit &&
    order &&
    (!needFruit || s.melon || s.slots[slot]?.fruit)
  if ((group || advance) && hands.every((c) => !c) && !mid) {
    const anticipate = group && s.rack && s.prepPage === 'shortage'
    const whole = (s.supply.stock || 0) + (s.supply.spare || 0)
    const last = s.supply.stock ? s.supply.stockLots?.[0] : s.supply.spareLots?.[0]
    if (
      !downstream && !melonPurchase(s) && s.supply.eta === null &&
      (!whole || (anticipate && whole === 1 && last?.through >= s.day)) &&
      s.money >= cratePrice &&
      ![s.partner, s.staff, s.prepper].some((w) =>
        w?.hands.some((c) => c?.tool === '整瓜' || c?.tool === '瓜箱'),
      )
    ) {
      const staged =
        (whole ? yieldOf(last) : 0) +
        (s.prep.sink ? yieldOf(s.prep.sink) : 0) +
        (s.supply.mini && !(s.supply.mini.through < s.day) ? 2 : 0) +
        boardLeft(s.prep.board)
      const missing = (opening ? opening - s.melon : fruitShortfall(s)) - staged
      if (missing > 20 && s.money >= 3 * cratePrice)
        return ['订三箱', '缺 ' + missing + ' 份瓜，点上牌订三箱 ¥24']
      if (missing > 0)
        return [
          '订瓜',
          '缺 ' +
            missing +
            ' 份瓜，先订一箱 ¥' +
            cratePrice +
            ' · ' +
            leadTime +
            ' 秒到' +
            (!group ? ' · J 暂缓' : ''),
        ]
    }
    const dry = teaLitres(s.leaves)
    if (
      !upstream && lane !== '备瓜' && group &&
      (!dry || (anticipate && dry < 3)) &&
      s.leaves.eta === null &&
      !fetching &&
      !loading &&
      !teaInTransit(s) &&
      !s.partner?.hands.some((c) => c?.tool === '茶盒' || c?.tool === '茶包')
    ) {
      const stock =
        dry * 1000 +
        (anticipate && s.jug?.dock && !cupExpired(s, s.jug.dock) ? s.jug.dock.tea : 0) +
        (teaExpired(s) ? 0 : s.tea) +
        (s.brew ? s.batch : 0) +
        (s.loader?.packet?.litres ?? 0) * 1000 +
        (backup?.brew
          ? backup.batch
          : readyReserve(s) || backup?.flow
            ? backup.tea
            : 0)
      if (teaPlan(s).ml > stock + r.tolerance)
        return ['订茶', (dry ? '架上只够泡 ' + dry + ' 升' : '茶架空了') + '，提前叫一盒，投茶再扣钱']
    }
  }
  // One bucket avoids a round trip per cup. Leave the tail to direct scooping.
  if (
    recipe(o)?.foam &&
    order?.pickupAt != null &&
    (order.items
      ? order.items.filter((line) => !line.done && recipe(line)?.foam).length
      : order.left) >= 4 &&
    !s.ice.bin &&
    !s.ice.wash &&
    s.ice.reserve >= 4 &&
    !s.slots[1] &&
    s.hands.every((c) => !c) &&
    !bucketHeld(s) &&
    !s.slots.some((c) => c?.label?.id === order.id && c.ice)
  )
    return ['四份冰', '左键提四份冰回前台，别让泡沫等你跑后门']
  // A five-cup draw empties the last 1.5 L in one pass. Fetch a
  // delivered box while that tea is still available to the pump.
  if (
    pumpRows &&
    backup &&
    s.leaves.eta === 0 &&
    !teaLitres(s.leaves) &&
    !mid &&
    !s.open &&
    !s.jug?.running &&
    !s.brew &&
    !backup.flow &&
    !backup.brew &&
    !backup.tea &&
    !s.loader?.packet &&
    s.tea > 0 &&
    s.tea <= jugCapacity + 1e-7 &&
    !fetching &&
    !loading &&
    !teaInTransit(s) &&
    hands.every((c) => !c) &&
    !s.clean.hands.some(Boolean) &&
    teaPlan(s).ml > s.tea + (s.jug?.dock?.tea || 0) + r.tolerance
  ) return ['收茶', '茶架空了，趁主桶还有茶，去后场取茶盒']
  if (!upstream && shouldFetchIce(s, order, downstream))
    return ['制冰机', '左键空手提一桶冰，回前台补十二份']
  if (
    lane !== '备瓜' &&
    replenish &&
    !s.brew &&
    !s.loader?.packet &&
    packet < 0 &&
    !teaLitres(s.leaves)
  ) {
    if (fetching)
      return [null, teaWork === '叫茶盒' ? '等小禾订茶' : '等小禾去后场搬茶盒']
    if (teaInTransit(s)) return [null, '小禾正在搬茶盒，给茶架留条路']
    if (s.partner?.hands.some((c) => c?.tool === '茶盒'))
      return s.supply.eta === 0 &&
        !s.supply.stock &&
        needFruit &&
        hands.every((c) => !c)
        ? ['收货', '搭档正在搬茶，空着双手去后门搬瓜']
        : [null, '搭档在搬茶盒，先备别的料']
    if (s.leaves.eta === 0)
      return ['收茶', hand(free) + '拿后场茶盒，带回前台茶包架']
    if (s.leaves.eta === null)
      return ['订茶', hand(free) + '茶架空了，点黄牌订一盒']
    if (!needFruit || s.melon)
      return ['收茶', '等茶盒到货 · 还有 ' + Math.ceil(s.leaves.eta) + ' 秒']
  }
  // The first tea box lands beside the tank. Start the infusion here
  // if the boiler will be ready by the time the packet reaches the tank.
  // Otherwise a brief "fetch fruit" cue sends the player around twice.
  function readyForPacket() {
    const need = Math.max(
      teaPlan(s).litres,
      packet < 0 ? 0 : (hands[packet].litres ?? 3),
    )
    const b = s.boiler
    if (b.litres >= need) return true
    if (
      !b.on ||
      b.hold ||
      (b.limit != null && b.limit - (s.ledger.water ?? 0) < need)
    )
      return false
    return (need - b.litres) * secondsPerLitre - b.progress <= 1
  }
  if (
    s.phase === 'prep' &&
    s.day === 1 &&
    !s.partner &&
    !s.supply.stock &&
    s.supply.eta === 0 &&
    needFruit &&
    !s.melon &&
    replenish &&
    !s.brew &&
    !s.loader?.packet &&
    !s.leaves.spent &&
    !s.leaves.rinse &&
    (packet >= 0 || (hands.every((c) => !c) && teaLitres(s.leaves))) &&
    readyForPacket()
  )
    return startTea()
  if (
    lane !== '备瓜' && group &&
    replenish &&
    !s.brew &&
    (packet >= 0 || (s.supply.eta > 0 && !s.melon && teaLitres(s.leaves)))
  )
    return startTea()
  // While the current cup is waiting under the closed tap, wash and
  // cut for the rest of this row. No extra crate purchase or split task.
  if (
    continuous &&
    earlyFruit &&
    needFruit &&
    !s.melon &&
    s.brew > 4 &&
    mid?.fruit &&
    !s.open &&
    !s.partner &&
    !receiving &&
    !(fruitWorker?.active && fruitWorker.fruitPrep) &&
    hands.every((c) => !c) &&
    s.citrusStock?.place !== 'sink' &&
    s.prep.rinds < 4 &&
    nextShelf(s, true) === '取瓜' &&
    !shortForConsignment(s) &&
    fruitShortfall(s) > 0
  )
    return ['取瓜', '趁浸泡，左键按住瓜拖到洗瓜池']
  if (needFruit && !s.melon && !s.slots[slot]?.fruit && !hands[cup]?.fruit) {
    const usable = nextShelf(s, true)
    if (free >= 0 && !usable && nextShelf(s))
      return [nextShelf(s), hand(free) + '拿走过期瓜，送后场厨余桶']
    if (
      receiving &&
      ((usable && !(usable === '取瓜' && shortForConsignment(s))) ||
        melonPurchase(s) ||
        (s.supply.mini && !(s.supply.mini.through < s.day)) ||
        s.prep.board ||
        s.prep.sink ||
        s.prepper.hands[0]?.tool === '整瓜' ||
        s.prepper.hands[0]?.tool === '瓜箱' ||
        (s.supply.eta === 0 && !(s.supply.dockThrough < s.day)))
    ) {
      if (replenish && !s.brew && (packet >= 0 || teaLitres(s.leaves)))
        return startTea()
      return ['茶阀', '等小禾备瓜，留出后门到砧板的过道']
    }
    if (
      free >= 0 &&
      s.supply.mini &&
      preferBasket(s, usable, fruitShortfall(s))
    )
      return s.supply.mini.eta
        ? [null, '等瓜到后门黄篮']
        : ['取小瓜', hand(free) + '去后门黄篮取小瓜，两份']
    if (usable === '存瓜' && free >= 0)
      return ['存瓜', hand(free) + '去后门收货台下层取整瓜']
    if (!s.supply.stock && s.partner?.hands.some((c) => c?.tool === '瓜箱'))
      return [null, '搭档正在搬瓜']
    if (!s.supply.stock && s.supply.eta === 0 && book >= 0) return hangBook()
    if (!s.supply.stock && s.supply.eta === 0 && packet >= 0)
      return ['茶包', hand(packet) + '先放回茶包，腾双手搬瓜']
    if (!s.supply.stock && s.supply.eta === 0 && free >= 0 && cup >= 0) {
      const pad = freePad(s, (i) => i > 2)
      return pad < 0
        ? [null, '搬瓜要两只手，先腾一块杯垫']
        : [pad, hand(cup) + '寄放杯子，搬瓜要双手']
    }
    if (!s.supply.stock && s.supply.eta === 0 && s.supply.dockThrough < s.day)
      return ['收货', '整箱已过期 · 双手腾空退箱']
    if (
      !s.supply.stock &&
      s.supply.eta === null &&
      !s.supply.spare &&
      s.money < cratePrice
    )
      return ['取瓜', hand(free) + '点空瓜筐，向邻店赊一颗 ¥6']
    if (!s.supply.stock)
      return s.supply.eta === null
        ? ['订瓜', '瓜用完了，点订瓜牌补货']
        : [
            '收货',
            s.supply.eta
              ? receiving
                ? '等瓜到后门，小禾搬箱'
                : '等瓜到后门，双手搬箱'
              : s.brew && !s.autoLift
                ? '后门有一箱瓜，双手点收货 · 听见两声回去提篮'
                : '后门有一箱瓜，空着双手点收货',
          ]
    if (shortForConsignment(s))
      return ['取瓜', hand(free) + '亲自取寄售瓜 · 扣 ¥5，余额会欠款']
    return ['取瓜', '往左走，' + hand(free) + '按住瓜拖到洗瓜池']
  }
  const held = hands[cup]
  const { pot } = s.kitchen
  const tray = s.partner?.hands.some((c) => c?.tool === '端珠盒')
    ? null
    : s.kitchen.tray
  const pearls =
    (r.pearls || 0) - ((slot >= 0 ? s.slots[slot] : held)?.pearls || 0)
  // Use the free hand after the last scoop, or the heating interval.
  // Only act on a visible ticket, without shopping or waiting for water.
  const following =
    continuous &&
    !s.open &&
    free >= 0 &&
    !s.clean.hands.some(Boolean) &&
    r.hot &&
    ((held?.pearls && !held.tea && pearls === 0) ||
      (slot >= 0 && heating(s.slots[slot], s.time) &&
        !atTemperature(s.slots[slot], s.time))) &&
    nextLabel(s)
  const litres = s.halfPot ? 1 : 2
  const preheatPearls =
    following &&
    following.id === order.id &&
    recipe(following)?.pearls &&
    (pot.stage === 'boiling' ||
      (['dirty', 'empty'].includes(pot.stage) &&
        s.boiler.on &&
        s.boiler.litres >= litres &&
        !dryShortage(s, litres)))
  if (o && (pearls > 0 || preheatPearls) && tray?.stage !== 'ready' && !cooking) {
    if (pot.stage === 'empty') {
      const shortage = dryShortage(s, s.halfPot ? 1 : 2)
      if (shortage && s.dry.count)
        return ['珍珠份量', hand(free) + '只剩一袋，切换半锅']
      if (shortage && s.prepper?.hands[0]?.tool==='干珠盒')return [null,'等小禾把干珠搬到锅旁']
      if (shortage && s.partner?.hands.some((c) => c?.tool === '干珠盒'))
        return [null, '搭档在搬干珠盒']
      if (shortage && s.dry.eta === null)
        return [
          dryCredit(s) ? '赊干珠' : '订干珠',
          hand(free) + '点牌 · ' + shortage,
        ]
      if (shortage && s.dry.eta === 0)
        return ['收干珠', hand(free) + '到制冰机旁拿干珠盒']
      if (shortage && (!replenish || s.brew))
        return [null, '等干珠送到 · ' + Math.ceil(s.dry.eta) + ' 秒']
      if (!shortage) {
        if (!s.boiler.on) return ['烧水机', hand(free) + '烧水煮珍珠']
        if (s.boiler.litres >= (s.halfPot ? 1 : 2))
          return ['珍珠锅', hand(free) + (preheatPearls ? '下一签也要珍珠，先开锅' : '开锅煮珍珠')]
        if (s.boiler.hold)
          return ['补水开关', hand(free) + refillAdvice(s, s.halfPot ? 1 : 2, '恢复自动补水煮珍珠')]
        if (packet >= 0 && s.boiler.litres < (hands[packet].litres ?? 3))
          return [
            '烧水机',
            s.halfPot ? '等绿灯，一升先开半锅珍珠' : '等绿灯，两升先开珍珠锅',
          ]
      }
    }
    if (pot.stage === 'boiling' && !s.stirrer && pot.stirs < 3)
      return [
        '珍珠锅',
        hand(free) + '按住搅开珍珠，还差 ' + (3 - pot.stirs) + ' 下',
      ]
    if (pot.stage === 'drain')
      return ['珍珠锅', hand(free) + '提篮沥水，可以离手']
    if (pot.stage === 'coating' && !s.stirrer)
      return [
        '珍珠锅',
        hand(free) + '按住拌糖，还差 ' + (2 - pot.folds) + ' 下',
      ]
    if (['clumped', 'expired', 'dirty'].includes(pot.stage))
      return ['清锅', hand(free) + (preheatPearls ? '下一签也要珍珠，先洗锅' : '洗锅再煮')]
  }
  const prepareBackup =
    loading || teaWork === '取备桶茶渣'
      ? null
      : planBackup(s, packet, pumpRows ? jugCapacity : undefined)
  if (prepareBackup) return prepareBackup
  if (assignedBatch && !s.brew) return startTea()
  if (!s.brew && replenish) return startTea()
  if (packet >= 0) return ['茶包', hand(packet) + '把多拿的茶包放回去']
  // Don't point across the counter just as the manual basket comes due.
  if (s.phase === 'prep' && !s.autoLift && !(s.prepper?.active && s.prepper.liftOpening) && s.brew > 0 && s.brew <= 1)
    return ['泡茶', '浸泡中，听见两声点桶提篮，再去开门']
  if (openingDemand?.sugar && s.clean.tip === 'ready' && firstBatch(s).sugar && free >= 0 &&
      !(s.staff?.active && s.staff.openCartons) && !s.partner &&
      !(blackStage(s) === '浸泡中' && s.blackPot.ready - s.time < 2))
    return s.clean.hands[free]
      ? ['清洗站', hand(free) + '洗手再拿净糖嘴']
      : ['洗糖嘴', hand(free) + '开门有糖单，先从净架取糖嘴']
  if (s.phase === 'prep') return ['接单开关', doorHint(s)]
  if (!o)
    return s.book.accepting
      ? [null, '接单中，等客上门 · Tab 看订单，R 查配方']
      : ['接单开关', '点绿屏恢复接单']
  if (
    base &&
    slot !== 1 &&
    floatBase(base) &&
    !pearls &&
    !brokenLayers(base) &&
    !base.lid &&
    !cupExpired(s, base)
  ) {
    if (need > r.tolerance) {
      if (source(held)) {
        if (held.tea)
          return [
            slot,
            '按住 ' +
              (cup ? 'E' : 'Q') +
              ' 沿冰缓倒，到 ' +
              r.tea +
              ' ml 松开 · 已倒 ' +
              Math.round(base.tea),
          ]
        if (!mid) return [1, hand(cup) + '把空杯放在阀下，单独接茶']
      }
      if (!mid) return ['取杯', hand(free) + '另拿空杯接纯茶，奶底留在台上']
      if (!source(mid) || mid.tea >= need - r.tolerance)
        return [1, hand(free) + '拿起阀下杯']
      if (waitingTea) return [null, waitingTea]
      if (s.brew)
        return [
          '泡茶',
          tankStage(s, s.time) ? tankStage(s, s.time) + "，排净后自动泡茶" : s.autoLift ? '浸泡中，到点自动提篮' : '浸泡中，响两声后点桶提篮',
        ]
      return [
        '茶阀',
        s.auto
          ? '点红阀定量接纯茶'
          : '点红阀接纯茶，接近 ' + Math.round(need) + ' ml 关阀',
      ]
    }
    if (source(held)) {
      const pad = freePad(s, (i) => i > 2)
      return pad < 0
        ? [null, '先腾一块杯垫放分茶杯']
        : [pad, hand(cup) + '松开倒茶键，寄放分茶杯']
    }
  }
  if (
    continuous &&
    reload &&
    slot >= 0 &&
    !s.slots[slot].lid &&
    (r.foam || (r.milk && !r.hot && !r.layered)) &&
    !feedBlock(s, s.slots[slot]) &&
    !feedStation(s, s.slots[slot]) &&
    !s.shaker.jobs[slot]
  )
    return reload
  const wake = waitingFor(s, slot)
  if (wake != null && !s.shaker.jobs[slot]) {
    if (packing?.bay && !s.bays[packing.bay] && !s.opener?.left && free >= 0)
      return ['打包袋', hand(free) + '趁蓝灯亮，先拿空袋']
    return [
      null,
      '等冰摇开做 · 蓝灯还剩 ' + Math.ceil(wake - s.time) + ' 秒，绿灯再取',
    ]
  }
  if (s.shaker?.jobs[slot]) {
    if (
      continuous &&
      packing?.bay &&
      !s.bays[packing.bay] &&
      !s.opener?.left &&
      free >= 0
    )
      return ['打包袋', hand(free) + '趁机器忙，先拿空袋']
    if (
      reload &&
      continuous &&
      (s.book.accepting || o.left > 1 || s.book.queue.length > 1)
    )
      return reload
    return [null, '等夹具松开，绿灯后取杯']
  }
  if (changing && emptyHead === slot) return [null, '阿满正在续膜，留杯等松夹']
  if (reload && emptyHead === slot) return reload
  if (
    slot >= 0 &&
    foamPrep(s, o, s.slots[slot]) &&
    foamWait(s, o) > 0 &&
    bookingPad(s, o) == null
  ) {
    if (packing?.bay && !s.bays[packing.bay] && !s.opener?.left && free >= 0)
      return ['打包袋', hand(free) + '趁茶底在等，先拿空袋']
    return [
      null,
      '等冰摇开做 · ' +
        foamWait(s, o) +
        (r.lemon ? ' 秒后封杯再摇' : ' 秒后加冰，先别摇'),
    ]
  }
  if (slot >= 0 && slot !== 1 && iceBase(s, order, s.slots[slot])) {
    if (packing?.bay && !s.bays[packing.bay] && !s.opener?.left && free >= 0)
      return ['打包袋', hand(free) + '趁茶底在等，先拿空袋']
    return icePause(s, order, s.slots[slot])
  }
  if (slot === 2 && !s.staff?.warmPrep && trainedWing(s, o) && !locked(s, 2)) {
    if (warmPortion(s, s.slots[2])?.source) return [null, '阿满去补珍珠，留好阀右热垫']
    if (canFinish(s, s.slots[2], order)) return [null, '阿满来接热饮，留出阀旁']
  }
  if (s.wings && wings.includes(slot) && heating(s.slots[slot], s.time)) {
    const c = s.slots[slot]
    if (!atTemperature(c, s.time)) return [null, warmHint(c, s.time, true)]
    if (
      (o.pickupAt ?? o.riderAt) != null &&
      checkAt(s, o) > s.time + warmSeconds(c, s.time) * 2 - 5
    )
      return [null, '侧热垫保温中，等客人快到再取']
    return [slot, hand(free) + '侧热垫绿灯，取杯压盖']
  }
  if (slot >= 0 && slot !== 1)
    return [
      slot,
      hand(free) +
        (rawSlush(s, s.slots[slot])
          ? '取右排备好的冰沙原料，接着打'
          : foamPrep(s, o, s.slots[slot])
            ? '拿起 ' +
              ticket.n +
              (r.lemon ? ' 号，封杯再摇' : ' 号，加冰封杯再摇')
            : '拿起贴好签的杯子'),
    ]
  if (!parallelTap && mid && !hands[cup]?.label) {
    if (free >= 0 && mid.label?.id === o.id && spareWing(s, mid, continuous && alternate) != null)
      return [1, hand(free) + '取杯移到侧热垫，腾阀接下一杯']
    if (
      heating(mid, s.time) &&
      mid.label.id === o.id &&
      atTemperature(mid, s.time) &&
      (o.pickupAt ?? o.riderAt) != null &&
      checkAt(s, o) > s.time + warmSeconds(mid, s.time) * 2 - 5
    )
      return [
        null,
        '杯垫保温中，距取餐 ' + Math.ceil((o.pickupAt ?? o.riderAt) - s.time) + ' 秒，先别拿',
      ]
    if (heating(mid, s.time) && mid.label.id === o.id)
      return [
        atTemperature(mid, s.time) ? 1 : null,
        (atTemperature(mid, s.time) ? hand(free) : '') +
          warmHint(mid, s.time, true),
      ]
    if (
      r.black ||
      r.layered ||
      mid.label?.id !== o.id ||
      (r.fruit && (!mid.fruit || (!r.blended && melonHits(mid) < 4))) ||
      mid.tea >= r.tea - r.tolerance ||
      mid.lid ||
      cupExpired(s, mid)
    )
      return [1, hand(free) + '点阀下杯垫取回杯子']
    if (waitingTea) return [null, waitingTea]
    if (s.brew)
      return [
        '泡茶',
        tankStage(s, s.time) ? tankStage(s, s.time) + "，排净后自动泡茶" : s.autoLift ? '浸泡中，到点自动提篮' : '浸泡中，响两声后点桶提篮',
      ]
    return [
      '茶阀',
      s.auto
        ? '点红阀开始定量接茶'
        : manualPrompt(s, mid, r.tea),
    ]
  }
  if (!held) {
    if (saved >= 0)
      return [
        saved,
        hand(free) +
          '取回余茶 ' +
          Math.round(s.slots[saved].tea) +
          (s.slots[saved].label?.void
            ? ' ml，先揭废签腾出整排'
            : ' ml，贴上这杯的签'),
      ]
    const spare = s.slots.findIndex((x) => source(x) && !x.tea)
    if (spare < 0 && !availableCups(s)) return [null, shortage(s, 1)]
    if (spare < 0 && layoutRow && order) {
      const handedOff = (c, i) => row?.includes(i) && canStage(s, c, order)
      const other = layoutRow === 'left' ? 'right' : 'left'
      const shared = row?.some((i) =>
        layoutRow === 'left' ? i >= 3 && i < 8 : i >= 8 && i < 13,
      )
      const advice =
        shared &&
        order?.drink === 'melon' &&
        startRow(s, order, other, handedOff)
          ? ' · 阿满接这排，按' +
            (layoutRow === 'right' ? '一次 N 改左排' : '两次 N 改右排')
          : ''
      if (startRow(s, order, layoutRow, handedOff)) {
        if (rowSize(order) < 5)
          return [
            '标签机',
            '右键先撕 ' + rowSize(order) + ' 张连签，再按签取杯',
          ]
        if (
          layoutRow === 'left' &&
          order.drink === 'melon' &&
          !order.items &&
          s.press?.pump &&
          !s.press.linked &&
          s.jug?.dock &&
          !s.jug.running &&
          !s.clean.hands.some(Boolean) &&
          !mainSocket(s) &&
          washBeforeRow(s, s.jug.dock)
        )
          return ['壶座', '左键取壶，洗掉上一批余茶再接']
        if (layoutRow === 'left' && order.drink === 'melon' && !order.items) {
          const fill = fillRowStep(s)
          if (fill) return fill
        }
        return ['五连杯', '左键取五连杯，把下一排先贴好' + advice]
      }
      if (advice) return ['取杯', hand(free) + '拿单杯' + advice]
    }
    if (r.lemon && s.sliceMotor && free === 0 && spare < 0) {
      const cut = cutPlan(s, free)
      if (cut) return cut
    }
    if (spare < 0 && continuous && alternate && ticket && s.wings && !mid) {
      const right = s.slots[2]
      if (right && incomingScoop(s, right, ticket))
        return ['取杯', hand(free) + '趁阿满来接杯，先拿下一只，留空右垫']
      if (coldAfterHeat(s, ticket) && wings.some(i => heating(s.slots[i], s.time)))
        return ['取杯', hand(free) + '趁侧垫加热，拿杯接下一签的冷茶底']
    }
    return spare >= 0
      ? [spare, hand(free) + '取回杯垫上的杯子']
      : ['取杯', hand(free) + '拿杯，记住是哪只手']
  }
  const key = hand(cup)
  if (
    (held.tea && (held.mixedTea || !!held.black !== !!r.black)) ||
    held.burstPearls ||
    (r.fruit && !r.blended && held.pearls && (!held.fruit || melonHits(held) < 4)) ||
    brokenLayers(held) ||
    held.stale ||
    held.tainted ||
    cupExpired(s, held) ||
    held.tea > r.tea + r.tolerance + 1e-6 ||
    (held.lemon && !r.lemon) ||
    (held.fruit && !r.fruit) ||
    Number(held.ice || 0) > iceNeeded(o) ||
    (held.slushUntil && !slushLeft(held, s.time)) ||
    (r.icePortions &&
      !held.blended &&
      held.ice === 3 &&
      slushLife(held, s.time) < 1) ||
    (held.sugar || 0) > (o.sugar || 0) ||
    (held.milk && held.milk !== r.milk) ||
    (r.layered && pearls > 0 && !canTopUp(held, o)) ||
    pearls < 0
  )
    return [
      '倒掉',
      key +
        (held.tea && (held.mixedTea || !!held.black !== !!r.black)
          ? '茶底串了，'
          : '回收这杯，') +
        (held.tea > r.tea + r.tolerance + 1e-6 && volume(held) > held.tea
          ? '已混料，茶超过 ' + (r.tea + r.tolerance) + ' ml 上限 · 补印签'
          : '杯签会补印'),
    ]
  if (
    r.hot &&
    held.label &&
    !ingredientError(held, o) &&
    (!hotEnough(held, s.time) || coolsBeforeCheck(s, held, o))
  ) {
    if (held.lid)
      return free < 0
        ? [null, '腾出一只手再揭盖']
        : ['封杯', '按住 Shift + ' + key + '揭盖回温 · 换盖 ¥0.05']
    const wing = spareWing(s, held, continuous && alternate)
    if (wing != null) return [wing, key + '放侧热垫，接着做下一杯']
    if (mid) return [1, '先腾空阀下杯垫']
    if (r.black && r.milk) return [1, key + '敞口放热垫旋杯混奶，别开茉莉阀']
    if (r.infusion) return [1, key + (r.black ? '敞口放热垫，别开茉莉阀，等热浸绿灯' : '敞口放回阀下，等热浸绿灯')]
    return [1, key + (r.milk ? '敞口放阀下，旋杯混奶升温' : '放回阀下杯垫复温')]
  }
  if (!r.hot && warmth(held, s.time))
    return [null, '这杯还是热的，等冷却后再做冷饮']
  if (held.lid && ingredientError(held, o)) {
    if (!canTopUp(held, o)) return ['倒掉', key + '这杯补不回来，回收补签']
    if (free < 0) return [null, '先腾出另一只手，再去封杯台揭盖']
    return ['封杯', '按住 Shift + ' + key + '揭盖补料 · 换盖 ¥0.05']
  }
  if (held.label?.void) return ['标签机', key + '揭下过期签']
  if (!held.label) return ['标签机', key + '点标签机，直接贴到杯上']
  if (
    held.slushUntil &&
    packing &&
    projectedSlush(s.bays[packing.bay], held, s.time) <= checkAt(s, o)
  )
    return ['倒掉', key + '交付前冰沙会化，回收补签']
  if (r.blended && !held.blended && held.pearls) {
    if (held.fruit || held.tea || held.milk || held.ice || held.sugar)
      return ['倒掉', key + '珍珠不能和瓜一起打，回收补签']
    return [null, '珍珠留在接料杯，另拿一杯按签装料入机']
  }
  if (r.lemon) {
    if (!held.lemon && staleCitrus(s, s.citrus?.ready[0]))
      return free < 0
        ? [null, '先放下一杯，空手清理过期柠檬']
        : citrusOverflow(s)
          ? ['扎袋', hand(free) + '先扎袋，腾地方装过期柠檬']
          : ['切柠檬', hand(free) + '空手点切片器清掉过期柠檬']
    if (!held.lemon) {
      const wait = citrusWait(s)
      if (s.citrus?.ready.length) {
        const hint = fruitHint(s, held, s.citrus.ready)
        if (hint != null) return ['柠檬片', key + '夹自切七片' + hint]
        if (s.citrus.motor || s.prepper?.task === '切柠檬')
          return [null, '等新切片，盘里这批撑不到核单']
        return cutPlan(s, free, s.citrus.ready.length + 1) ??
          (rushSlices(s,held)
            ? ['柠檬片', '旧片留给早客 · Shift + ' + key + '拆包 ¥1.20']
            : [null, '柠檬撑不到核单，留给早客，换新片'])
      }
      if (s.citrus?.motor) return [null, '等电切入盘 · 先别拆包']
      const cut = cutPlan(s, free)
      if (cut) return cut
      if (wait) return ['柠檬片', wait + ' · 急用 Shift + ' + key + '拆包 ¥1.20']
      return ['柠檬片', key + '暴锤上方拆包 ¥1.20']
    }
    if (!r.infusion && !held.ice)
      return [s.ice.bin ? '加冰' : '制冰机', key + '先加一份冰，帮忙捣出汁']
    if (!r.infusion && lemonHint(held)) {
      if (s.clean.cycle) return [null, '等洗棒完成，捣棒自动归架']
      if (dryRod)
        return s.rodWasher
          ? ['原位洗棒', hand(free) + '按洗棒，清掉到期残留']
          : ['捣棒', hand(free) + '棒上残留到期，拿下送洗']
      return [
        (held.juice || 0) < 2 ? '暴锤' : '捶皮',
        key + '按住' + lemonHint(held),
      ]
    }
  }
  if (r.fruit && !held.fruit) {
    const hint = fruitHint(s, held, s.fruitDates)
    if (alternate && continuous && hint === '') {
      const withdraw = withdrawalStep(s, free, dryRod && !r.blended ? 15 : 10)
      if (withdraw) return withdraw
    }
    if (scoopExpired(s)) {
      if (free >= 0) return ['加瓜', hand(free) + '空手取勺，残留到期要送洗']
      const pad = freePad(s, i => i !== 1 && !locked(s, i) && !s.shaker?.jobs[i])
      return pad >= 0 ? [pad, key + '先放杯，腾手取瓜勺送洗'] : [null, '瓜勺残留到期，腾手送洗或改用瓜盆']
    }
    // The rod and scoop have independent sockets. Use the walk to the
    // main socket while the other actor or side jets have the scoop.
    if ((s.clean.scoopWash || s.clean.scoop === 'held') && dryRod &&
        !r.blended && !s.clean.cycle && free >= 0 && !s.clean.hands[free] &&
        !s.partner?.hands.some(c => c?.tool === '捣棒')) {
      if (s.rodWasher) return ['原位洗棒', hand(free) + '趁洗勺按原位洗棒']
      if (!mainSocket(s)) return ['捣棒', hand(free) + '趁洗勺取下到期捣棒，送主槽']
    }
    if (s.clean.scoopWash) return [null, '等瓜勺洗净归架 · 侧槽' + scoopStage(s.clean)]
    if (s.clean.scoop === 'held') return [null, s.prepper?.hands[0]?.tool === '瓜勺' ? '小禾正送洗瓜勺，可先用瓜盆' : '搭档拿了瓜勺，等送洗或归架']
    if (hint == null) {
      if (free >= 0 && freeFruitSlot(s,free))
        return ['撤临期瓜', hand(free) + ' + Shift 可弃1份腾位，或先做早客']
      if (storedPortions(s) >= 10) return [null,'果料已满，先做早客或腾手撤瓜']
      if (fruitWorker?.active && fruitWorker.fruitPrep && fruitShortfall(s))
        return [null, '旧瓜撑不到核单，留给早客，等' + workerName + '备瓜']
      const shelf = nextShelf(s, true)
      if (shelf && free >= 0 && !s.prep.board)
        return [shelf, hand(free) + '取新瓜，台上这批撑不到核单']
      return [null, '瓜撑不到核单，先放杯换新料']
    }
    return ['加瓜', key + '给杯子加一份瓜' + hint]
  }
  if (r.fruit && !r.blended && melonHits(held) < 4 && (s.clean.cycle || dryRod))
    return s.clean.cycle
      ? [null, '等洗棒完成，捣棒自动归架']
      : s.rodWasher
        ? ['原位洗棒', hand(free) + '按洗棒，清掉到期残留']
        : ['捣棒', hand(free) + '棒上残留到期，拿下送洗']
  if (r.fruit && !r.blended && melonHits(held) < 4)
    return ['暴锤', key + '按住暴锤牌，还差 ' + (4 - melonHits(held)) + (r.pearls ? ' 下，捣完再加珠' : ' 下')]
  const giveWarm = r.hot && pearls > 0 && trainedWing(s, o) &&
    !s.slots[2] && !s.staff.warmPrep && !locked(s, 2) && !s.staff.dirty.some(Boolean) &&
    selectPearls(s, held, pearls, true).source
  if (giveWarm && warmPortion(s, held)?.source)
    return [2, key + '放阀右热垫，阿满补珠后送回加热']
  if (!giveWarm && r.hot && pearls > 0 && (tray?.stage === 'ready' || pot.stage === 'ready'))
    return [
      tray?.stage === 'ready' ? '珍珠盒' : '珍珠锅',
      key + '先铺珍珠，还差 ' + pearls + ' 勺，料齐才升温',
    ]
  // Collect both rear ingredients in one visit. The finished base can
  // stay on the heating pad after the tea valve shuts.
  const needsHotBase =
    r.hot && r.milk && (!held.milk || (held.sugar ?? 0) < o.sugar)
  if (
    r.black &&
    !held.tea &&
    blackStage(s) === '浸泡中' &&
    s.blackPot.ready - s.time > 4
  ) {
    if (
      r.milk &&
      !held.milk &&
      s.kitchen.milk >= 130 &&
      s.kitchen.milkUntil > s.blackPot.ready + 10 &&
      !milkRisk(s, held, s.kitchen.milkUntil)
    )
      return ['鲜奶', key + '趁浸泡先加一份奶，再回红壶']
    if (
      (held.sugar || 0) < o.sugar &&
      s.syrup.left &&
      !syrupExpired(s) &&
      !s.clean.tip
    )
      return ['糖泵', key + '趁浸泡先压糖，再回红壶']
  }
  if (r.black && held.tea < r.tea - r.tolerance)
    return (
      blackGuide(s, free, cup, r, hand) ?? [
        '接红茶',
        key + (held.tea ? '原杯续接红茶 ' : '持杯接红茶 ') + (r.tea - held.tea) + ' ml',
      ]
    )
  if (!r.black && !needsHotBase && !r.layered && held.tea < r.tea - r.tolerance)
    return parallelTap
      ? [null, '端稳 #' + o.id + '，等搭档取走阀下杯']
      : [1, key + '点红阀正下方的圆垫放杯']
  if (r.milk && !held.milk) {
    if (!s.kitchen.milk || s.time >= s.kitchen.milkUntil) {
      if (!dairy.shelf.length) {
        if (dairy.eta !== null)
          return [null, '等鲜奶配送 · 还有 ' + Math.ceil(dairy.eta) + ' 秒']
        if (
          receivingMilk(s) ||
          (s.prepper?.milkDuty &&
            s.prepper.active &&
            s.prepper.task === '搬鲜奶' &&
            dairy.dock.length)
        )
          return [null, '等小禾送奶入柜，也可去收奶柜接手']
        if (dairy.dock.length)
          return [
            '收奶',
            hand(free) +
              (dairy.dock[0].through < s.day
                ? '撤下收奶柜过期盒'
                : '去收茶台下取一盒鲜奶'),
          ]
        if (s.partner?.hands.some(c => looseMilk(s, c) >= milkDose &&
            !pickupRisk(s, held, c.until)))
          return [null, '搭档手里有分好的奶 · 请放到空垫接手']
        return [null, '搭档在搬奶盒，等鲜奶入柜']
      }
      if (s.dairy.shelf[0].through < s.day)
        return ['奶架', hand(free) + '撤掉到期奶']
      const swap = cartonRisk(s, held)
      if (swap)
        return [
          swap.slot ?? null,
          (swap.slot ? hand(free) : '') + swap.message + ' · ' + swap.risk,
        ]
      return ['鲜奶', hand(free) + '空手开一盒鲜奶']
    }
    const risk = milkRisk(s, held, s.kitchen.milkUntil)
    if (risk) {
      if (!canDrainMilk(s)) return [null, risk + ' · ' + milkWaitHint(s)]
      if (free < 0) return [null, risk + ' · 放下一杯腾手撤奶']
      if (s.outlets?.milk > s.time) return [null, '等鲜奶出口停下再撤奶']
      return [
        '撤余奶',
        hand(free) + '可撤余奶 ' + s.kitchen.milk + ' ml · ' + risk,
      ]
    }
    return ['鲜奶', key + '加 130 ml 鲜奶']
  }
  if (
    (held.sugar || 0) < o.sugar &&
    (s.clean.tip === 'ready' || syrupExpired(s)) &&
    free < 0
  ) {
    const pad = freePad(s, (i) => i > 2 && !locked(s, i) && !s.shaker?.jobs[i])
    const reason = syrupExpired(s) ? '换掉过期糖浆' : '取净糖嘴'
    return pad < 0
      ? [null, '腾一只手去' + reason]
      : [pad, key + '先寄放杯子，腾手' + reason]
  }
  if (s.syrup.reader && (held.sugar || 0) < o.sugar &&
      typeof sugarNeed(s, held) === 'number')
    return ['读签头', key + '扫杯签，按糖度补足']
  if ((held.sugar || 0) < o.sugar)
    return s.syrup.left && !syrupExpired(s)
      ? ['糖泵', key + '压糖泵，还差 ' + (o.sugar - (held.sugar || 0)) + ' 泵']
      : free < 0
        ? [null, '糖泵空了，先腾出一只手换瓶']
        : rack.full
          ? [
              '糖瓶架',
              hand(free) +
                (syrupExpired(s)
                  ? '糖浆过期了，取整瓶替换'
                  : '糖泵空了，取整瓶糖浆'),
            ]
          : arrived && rack.empty
            ? ['白糖瓶', hand(free) + '取白色空瓶换糖']
            : rack.delivery
              ? [null, '等换糖配送']
              : rack.empty && s.money >= 1
                ? ['加急换糖', hand(free) + '叫加急换糖，运费 ¥1']
                : [null, '糖浆用完了，明早免费换瓶']
  if (pearls > 0 && (!r.blended || held.blended)) {
    if (tray?.stage === 'ready' || pot.stage === 'ready') {
      const { source, problem } = selectPearls(s, held, pearls)
      return source
        ? [source, key + '舀珍珠，还差 ' + pearls + ' 勺']
        : [null, problem]
    }
    if(cooking)return [null,'小禾在'+cooking[0]+'，给锅前留个位']
    return [
      '珍珠锅',
      pot.stage === 'empty'
        ? '等绿灯，热水够了再开锅'
        : pot.stage === 'straining'
          ? '等珍珠沥干，挂篮能离手'
          : pot.stage === 'coating'
            ? '等珍珠自动拌糖'
            : s.pearlLift
              ? '等珍珠焖好，自动提篮'
              : '等珍珠焖好，再提篮',
    ]
  }
  const timer = bookingPad(s, o)
  if (timer != null && held.lid && !held.foamUntil && !ingredientError(held, o))
    return [timer, key + '放上预订档，蓝灯等取餐，绿灯再拿']
  if (timer == null && foamPrep(s, o, held)) {
    const pad = foamPad(s)
    const next = nextLabel(s)
    // A label is already committed even if the last cup is still empty
    // after a fruit shortage. Finish it before starting the foam clock.
    const queued =
      layoutRow === 'left' &&
      r.lemon &&
      s.press?.rim &&
      !order.items &&
      s.slots.slice(3, 8).some(
        (c) =>
          c?.label?.id === order.id &&
          !flagged(s, c) &&
          c.label.ice &&
          !c.lid &&
          !c.tea &&
          !c.sugar,
      )
    if (
      pad != null &&
      (queued || canPrepNextFoam(s, order, next) || foamWait(s, o) > 0)
    )
      return [
        pad,
        key +
          '把 ' +
          held.label.n +
          ' 号放右排，先备齐这批，' +
          (r.lemon ? '临取再封杯摇' : '临取再加冰摇'),
      ]
  }
  if (
    timer == null &&
    r.foam &&
    o.pickupAt != null &&
    foamWait(s, o) > 0 &&
    !held.foamUntil
  )
    return [null, '等冰摇开做 · ' + foamWait(s, o) + ' 秒后再摇']
  if (r.icePortions && !held.blended) {
    if (
      free >= 0 &&
      s.blender?.dirty &&
      !s.blender.until &&
      !s.blender.mix &&
      !s.blender.flow &&
      !s.blender.cup &&
      Number(held.ice || 0) < 3
    )
      return ['搅拌机', hand(free) + '先开冲洗，趁洗缸给下一杯加冰']
    const pad = batchPad(s, o, held)
    if (pad != null)
      return [
        pad,
        key +
          (held.ice
            ? '放右排，先备齐再连打，留意融冰'
            : '放右排，先备齐茶瓜糖，临打前再加冰'),
      ]
  }
  if (r.icePortions && !held.blended && o.pickupAt > s.time + slushWindow)
    return [null, '预订客还没到，等取餐前再打冰沙']
  if (r.icePortions && !held.blended) {
    if (
      r.pearls &&
      o.pickupAt != null &&
      !held.ice &&
      tray?.stage !== 'ready' &&
      ['boiling', 'rest', 'straining'].includes(pot.stage) &&
      pot.left < o.left * r.pearls &&
      !Object.values(s.bays).some((b) =>
        b?.cups?.some((c) => c.label?.id === o.id),
      )
    )
      return [null, '等这锅分装后再加冰，别让冰沙等珍珠']
    const refresh = refreshSlushIce(s, o, held, free, hand)
    if (refresh) return refresh
  }
  if (o.ice && (!s.ice.bin || r.icePortions)) {
    const dual = twinGuide(s, held)
    if (dual) return dual
  }
  if (r.icePortions && Number(held.ice) < 3)
    return [
      s.ice.bin ? '加冰' : '制冰机',
      key + '冰沙还差 ' + (3 - Number(held.ice)) + ' 份冰',
    ]
  if (iceBase(s, order, held)) {
    const pad = foamPad(s)
    if (pad != null) return [pad, key + '放右排留杯，等取餐前再加冰']
    return icePause(s, order, held)
  }
  if (o.ice && !held.ice)
    return s.ice.bin
      ? ['加冰', key + '按杯签加冰']
      : ['制冰机', key + '在后场制冰机直接加冰']
  if (r.layered && held.tea < r.tea - r.tolerance) {
    const pad = s.slots[2] ? freePad(s, (i) => i !== 1) : 2
    return pad < 0
      ? [null, '阀外腾一块杯垫放奶底']
      : [pad, key + '把奶底放在阀旁，别直接接茶']
  }
  if (r.blended && !held.blended && s.blender?.until)
    return ['搅拌机', '冲洗中，等灯灭再倒料']
  if (r.icePortions && !held.blended && !s.blender?.dirty) {
    const pause = slushTiming(s, o, held)
    if (pause?.[0] && free >= 0) {
      const other = slushPads.find((i) => {
        const c = s.slots[i]
        return (
          c?.label?.id === o.id &&
          rawSlush(s, c) &&
          !locked(s, i) &&
          !s.shaker?.jobs[i] &&
          (!c.ice || !slushTiming(s, o, c))
        )
      })
      if (other != null)
        return [other, hand(free) + '拿另一杯先打，手里这杯冰少，留到后面']
    }
    if (pause) return [pause[0], (pause[0] ? key : '') + pause[1]]
  }
  if (
    r.blended && !held.blended && !r.pearls && s.blender?.stand &&
    !s.blender.dirty && !s.blender.cup && !s.blender.mix
  )
    return ['接杯架', key + '点托架，倒完顺手挂杯']
  if (r.blended && !held.blended)
    return [
      '搅拌机',
      s.blender?.dirty
        ? hand(free) + '空手点机身冲洗'
        : key + '珍珠盒旁倒入搅打',
    ]
  if (
    r.blended &&
    held.blended &&
    !held.lid &&
    s.blender?.dirty &&
    !s.blender.until &&
    o.left > 1 &&
    free >= 0
  )
    return ['搅拌机', hand(free) + '空手启动冲洗，趁洗缸去封杯']
  if (!held.lid) {
    const station = feedStation(s, held)
    if (station != null && (r.foam || (r.milk && !r.hot && !r.layered)))
      return [station, key + '放上压盖机，压好自动摇']
    if (
      reload &&
      (r.foam || (r.milk && !r.hot && !r.layered)) &&
      !feedBlock(s, held)
    )
      return reload
    return ['封杯', key + '压紧杯盖']
  }
  if (
    r.foam &&
    packing &&
    canRefresh(held, s.time) &&
    held.foamUntil <= checkAt(s, o)
  )
    return [null, '按住 ' + (cup ? 'E' : 'Q') + ' 摇出厚泡，核单前会消泡']
  if (errorFor(held, o, s.time))
    return [
      null,
      '按住 ' +
        (cup ? 'E' : 'Q') +
        (r.foam ? ' 摇出泡沫' : ' 摇匀茶奶') +
        '，还差 ' +
        (shakeGoal(held) - shakeCount(held, s.time)) +
        ' 下',
    ]
  if (packing) {
    const { bay } = packing
    if (!bay) return [null, '取餐台已满，先腾出一个袋位']
    if (
      !s.bays[bay] &&
      slushLabel(o) &&
      ['取保冷用袋', '装隔层冰袋', '放冰袋'].includes(s.staff?.task)
    )
      return [null, '阿满正备冰袋，先端稳封杯']
    if (
      !s.bays[bay] &&
      s.staff?.active &&
      s.staff.task === '放袋' &&
      s.staff.target === bay &&
      s.staff.hands.some((x) => x?.tool === '打包袋')
    ) return [null, '阿满正在' + bay + '放袋，端稳这杯就行']
    if (!s.bays[bay] && !s.opener?.left)
      return ['打包袋', hand(free) + '拿空袋，另一手端稳封杯']
    return [
      bay,
      key +
        '把封杯装进' +
        bay +
        '，整袋交给' +
        (o.riderAt != null ? '骑手' : o.admin ? o.guest : '预订客'),
    ]
  }
  if (
    !continuous &&
    ((!s.repeat && o.admin && o.qty === 1) || o.colleague) &&
    windowLine(s)[0]?.id === o.id
  )
    return ['窗口', key + '对准窗口的' + o.guest + '，把这杯递给对方']
  return [
    '出餐',
    key + '点出餐牌交给' + (o.admin && o.qty === 1 ? '小叶' : o.guest),
  ]
}

function pendingLabels(s, order) {
  const pending = new Map()
  for (const label of [
    ...s.printer.roll,
    ...s.slots.filter(blank).map((c) => c.label),
  ]) {
    if (label?.id !== order.id || label.void) continue
    const line = itemFor(order, label.n)
    if (line && !line.done) pending.set(label.n, line)
  }
  return [...pending.values()]
}
function shouldFetchIce(s, order, downstream) {
  if (
    !order ||
    !focusTicket(s)?.ice ||
    (s.staff?.active &&
      ((s.staff.refill && s.staff.forecastIce) ||
        (!order.items && order.drink === 'melon')))
  )
    return false
  const demand = order.items
    ? pendingLabels(s, order).reduce((total, l) => total + iceNeeded(l), 0)
    : order.left * iceNeeded(order) -
      s.slots.reduce(
        (total, c) =>
          total + (c?.label?.id === order.id ? Number(c.ice || 0) : 0),
        0,
      )
  // Mixed tickets already exclude packed cups in pendingLabels.
  const packed = downstream && !order.items
    ? Object.values(s.bays).reduce((n, bag) =>
        n + (bag?.cups.filter(c => c.label?.id === order.id && c.ice).length ?? 0), 0)
    : 0
  return (
    demand - packed >= binSize &&
    !s.ice.bin &&
    !s.ice.wash &&
    s.ice.reserve >= binSize &&
    (downstream ? !s.open && !s.maker?.on : !s.slots[1]) &&
    s.hands.every((c) => !c) &&
    !bucketHeld(s)
  )
}
