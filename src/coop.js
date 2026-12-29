import { supplyIntent, changedSupply } from './supply-intent.js'
import { pressIntent } from './press.js'
import { rackIntent } from './rack-intent.js'
import { cleaningIntent } from './hygiene.js'
import { pearlIntent } from './pearl-source.js'
import { footprint, loadKind, clearance } from './aisle.js'
import { morningMilkStamp } from './opening-milk.js'
import { redRouteStamp } from './prep-screen.js'
import { checkOrderTimes } from './orders.js'
import { bottleIntent } from './syrup.js'
import { pairOutlet, pairDoseStamp } from './paired-dose.js'
import { withdrawalStamp } from './lot-plan.js'
import {filmIntent} from './film.js'
import { emptyMagazine } from './straws.js'
import { fruitTicket, sweepTicket } from './sweep-ticket.js'
import { milkTicket } from './milk-meter.js'
import { menuKey } from './counter-controls.js'
import { printedChoice, isDoubleLabel, labelPairStamp } from './labels.js'
import { strikeMore } from './lemon.js'
import { pearlNeed } from './pearl-pass.js'
import { readyToPound } from './pound-pass.js'
import { makerControl } from './counter-ice.js'
import { twinStamp } from './twin-ice.js'
import { enoughIce, iceTicket } from './ice-doser.js'
import { doseDistanceHint } from './counter-dose.js'
import { clips, clipFor } from './handbook.js'
import { feedPad, lidTicket } from './lid-feed.js'
import { visitStation, breakWalk, trackPad } from './station-walk.js'
import { pocketActions } from './bag-pocket.js'
import { packingIntent, parcelStation } from './packing.js'
import { pairStart, inPairReach } from './paired.js'
import { pourPad, handPour, pourObstruction, stoppedPour } from './decant.js'
import { fresh, restore, operate, holdTap } from './shop.js'
import { moveStation, outOfReach, moduleLocation } from './layout.js'
import { pads, refillPad, stackIntent, stripIntent } from './prep.js'
import { teaRackIntent } from './tea-stock.js'
export function room(saved) {
  const s = saved ? restore(saved) : fresh()
  checkOrderTimes(s.book)
  s.partner ??= { hands: [null, null], dirty: [false, false] }
  s.positions ??= [
    { x: -0.65, z: 1.54, yaw: 0 },
    { x: 0.65, z: 1.54, yaw: 0 },
  ]
  delete s.slide
  s.moving = null
  s.mover = null
  return s
}
export function asSeat(s, seat, run) {
  if (!seat) return run()
  const flip = () => {
    const p = s.partner
    ;[s.hands, p.hands] = [p.hands, s.hands]
    ;[s.clean.hands, p.dirty] = [p.dirty, s.clean.hands]
  }
  flip()
  try {
    return run()
  } finally {
    flip()
  }
}
export function command(
  s,
  seat,
  {
    id,
    h,
    move,
    slide,
    foreAft,
    station,
    afterIce,
    tapDown,
    twinStamp: expectedTwin,
    icePass,
    lidPass,
    milkPass,
    milkLoad,
    jugFill,
    drainBatch,
    emptyStraws,
    filmAction,
    bottleAction,
    expectedTool,
    cartonStage,
    pearlBatch,
    clipRemake,
    morningOrder,
    redRoute,
    teaHalf,
    teaRack,
    rosterDay,
    rackHeld,
    pressStamp,
    teaHeld,
    fruitLot,
    cleaningPass,
    supplyPass,
    rackPass,
    bagIntent,
    stripTail,
    stackCount,
    repeatStrike,
    rodEdge,
    fruitOnly,
    pearlPass,
    melonPass,
    pearlNeed: expectedPearls,
    contact,
  },
  peerActive = true,
) {
  if (![0, 1].includes(h)) return '无效操作'
  if (/^(改冰|改糖|加杯|换茶)[0-9]+$/.test(id)) {
    const { x, z } = s.positions[seat]
    if (Math.hypot(Math.max(0, Math.abs(x - 3.77) - 0.59), z + 0.495) > 2.22)
      return '到窗口确认' + id.slice(0, 2)
  }
  const clip = clipFor(id)
  if (clip) {
    const [x, , z] = clips[clip],
      p = s.positions[seat]
    if (Math.hypot(p.x - x, p.z - z) > 2.22) return '离配方夹太远'
  }
  const pocket = pocketActions.get(id)
  if (pocket) {
    const pos = s.positions[seat]
    if (Math.hypot(pos.x - pocket.x, pos.z - pocket.z) > 2.22)
      return '离袋口太远'
  }
  const pair = pairStart(id)
  if (pair != null && !inPairReach(s.positions[seat], pair, 2.22))
    return '离双杯太远'
  const pad =
    pourPad(id) ??
    refillPad(id) ??
    (Object.hasOwn(feedPad, id) ? feedPad[id] : id)
  if (typeof pad === 'number') {
    if (!Number.isInteger(pad) || !pads[pad]) return '无效杯位'
    const [x, z] = pads[pad],
      p = s.positions[seat]
    if (Math.hypot(p.x - x, p.z - z) > 2.22) return '离杯位太远'
  } else if (
    typeof id !== 'string' ||
    (id.length > 16 && (id.length > 32 || !menuKey(id)))
  )
    return '请对准工位'
  if (pearlBatch !== undefined && pearlBatch !== pearlIntent(s, id))
    return '珍珠锅或盒子变了，核对后再点'
  if (cartonStage !== undefined && cartonStage !== (s.cartons?.[id] ?? 0))
    return '搭档已经动过箱子，重新看一眼'
  if (move && s.moving && s.mover !== seat) return '搭档正搬台'
  if (station !== undefined && station !== moduleLocation(s, id))
    return id === '定时洗锤' ? '自洗开关已变，重新看牌' : id === '单杯感应' ? '感应开关已变，重新看牌' : menuKey(id)
      ? '菜单已变，重新看牌'
      : makerControl(id)
        ? '制冰机状态已变，重新确认'
        : '工位挪过了，重新瞄准'
  if (outOfReach(s, s.positions[seat], id, move))
    return move && s.moving ? '离落点太远，靠近黄牌' : '离工位太远，走近再试'
  // Once lifted, the case must have a clear footprint even if both clients
  // walked to the dock on the same snapshot.
  if (
    peerActive && id === '收货' && s.supply.eta === 0 &&
    !(seat ? s.partner : s).hands.some(Boolean) &&
    !(s.supply.dockThrough < s.day)
  ) {
    const peer = 1 - seat
    const load = loadKind(peer ? s.partner : s, s.mover === peer)
    const occupied = footprint(s.positions[peer], load)
    const box = footprint(s.positions[seat], 'crate').slice(1)
    if (box.some((p) => occupied.some((q) =>
      Math.hypot(p.x - q.x, p.z - q.z) < clearance - 1e-8)))
      return '搭档挡住瓜箱了，先让出后门再抬'
  }
  return asSeat(s, seat, () => {
    if (cleaningPass !== undefined && cleaningPass !== (cleaningIntent(s, id, h) ?? null)) return '清洁工具状态变了，重新瞄准'
    if (supplyPass !== undefined && supplyPass !== supplyIntent(s, id, h))
      return changedSupply(s, id, h)
    if (rackPass !== undefined && rackPass !== rackIntent(s, id, h))
      return '手里有变化，重新看工具和余料'
    if (morningOrder !== morningMilkStamp(s,id)) return '奶款或缺口已变，重新看奶架'
    if (redRoute !== redRouteStamp(s,id,h))
      return '预订或签序已变，重新看备料屏'
    if (isDoubleLabel(id) && expectedTwin !== labelPairStamp(s,id))
      return '两张签有变，重新对杯'
    if (pairOutlet(id) && expectedTwin !== pairDoseStamp(s,id))
      return '杯签或用量变了，重新对杯'
    if (id === '双口出冰' && expectedTwin !== twinStamp(s))
      return '杯签或冰量变了，重新对杯'
    if (id === '取杯' && rackHeld !== undefined && rackHeld !== (s.hands[h]?.tool || !!s.hands[h]))
      return '手里有变化，重新看杯架'
    if (pressStamp !== undefined && pressStamp !== pressIntent(s, id))
      return '锤头状态已变，重新看牌'
    if (id === '退半升' && teaHeld !== (s.hands[h]?.litres ?? 3))
      return '手中茶量已变，重新核对'
    if (teaRack !== undefined && teaRack !== teaRackIntent(s, id, h))
      return '茶架或手里有变化，重新核对茶量'
    if (id === '小茶包' && teaHalf !== undefined && teaHalf !== !!s.leaves.half)
      return '取茶档位已变，重新取袋'
    if (id === '撤临期瓜' && fruitLot !== withdrawalStamp(s,h))
      return '首批瓜已换，重新核对'
    if (typeof id === 'string' && /^(排签|签瓜)/.test(id) &&
        (!stripTail || stripTail !== stripIntent(s, h)))
      return '手中连签已换，重新瞄准'
    if (
      id === '五连杯' &&
      stackCount !== undefined &&
      stackCount !== stackIntent(s, h)
    )
      return '手中杯签或杯数变了，重新核对'
    if (id === '双杯回收' && bagIntent !== packingIntent(s, id, h))
      return '两手的杯子有变化，这次没倒'
    if (bagIntent !== undefined && bagIntent !== packingIntent(s, id, h)) {
      if (parcelStation(id)) return '包材换手了，重新核对后再点'
      return id === '倒掉' || String(id).startsWith('清废袋')
        ? '手里有变化，这次没倒 · 看清末杯再点'
        : id === '出餐' || id === '窗口'
          ? '手里有变化，这次没交 · 核对杯号再递'
          : '手里或袋内变了，重新看袋'
    }
    if (
      clipRemake != null &&
      typeof id === 'string' &&
      id.startsWith('选签') &&
      !!printedChoice(s, id)?.first.remake !== clipRemake
    )
      return '这组签有变，重新看夹子'
    if (bottleAction !== undefined && bottleAction !== bottleIntent(s, id, h))
      return '糖瓶有变，重新看架和手里'
    if(filmAction!==undefined&&filmAction!==filmIntent(s,id,h))return '卷膜或手上物品有变，重新看牌'
    if (emptyStraws !== undefined && emptyStraws !== emptyMagazine(s, id))
      return '吸管盒已变，重新看余量'
    if (expectedTool && s.hands[h]?.tool !== expectedTool)
      return '手里工具已换，重新瞄准'
    if (id === '撤余奶' && drainBatch !== undefined && (
      drainBatch?.[0] !== s.day ||
      drainBatch?.[1] !== (s.kitchen.milkBatch ?? 0) ||
      drainBatch?.[2] !== s.kitchen.milk
    )) return '奶盒或余量已变，重新看柜再撤奶'
    if (id === '按签装奶' && (
      s.hands[h]?.tool !== '定量奶壶' ||
      jugFill?.[0] !== s.hands[h].count ||
      jugFill?.[1] !== (s.kitchen.milkBatch ?? 0) ||
      milkLoad !== (s.meter?.load ?? 0)
    )) return '壶内份数或奶盒已换，重新装奶'
    if (milkLoad !== undefined && (s.meter?.load ?? 0) !== milkLoad)
      return '奶壶已重新装料，重新扫杯'
    if (
      milkPass !== undefined &&
      (!milkPass ||
        !Number.isInteger(id) ||
        expectedTool !== '定量奶壶' ||
        milkTicket(s, s.slots[id]) !== milkPass)
    )
      return '杯签或奶量有变，重新扫杯'
    if (
      lidPass !== undefined &&
      (expectedTool !== '杯盖' ||
        !Number.isInteger(id) ||
        !lidPass ||
        lidTicket(s, s.slots[id]) !== lidPass)
    )
      return '杯签或配料有变，杯盖留在手里'
    if (icePass !== undefined) {
      const cup = s.slots[id]
      if (!Number.isInteger(id) || !icePass || iceTicket(s, cup) !== icePass)
        return '杯签或冰量有变，重新扫杯'
      if (expectedTool === '冰斗' && !cup.label.ice) return '去冰杯，留在斗里'
    }
    if (
      afterIce &&
      expectedTool === '杯盖' &&
      Number.isInteger(id) &&
      !(icePass && !s.slots[id].label.ice) &&
      !enoughIce(s.slots[id])
    )
      return '冰没加够，杯盖留在手里'
    if (
      melonPass !== undefined &&
      (!melonPass ||
        expectedTool !== '瓜盆' ||
        !Number.isInteger(id) ||
        fruitTicket(s, s.slots[id]) !== melonPass)
    )
      return '杯签或瓜量有变，重新扫杯'
    if (
      (expectedPearls !== undefined || pearlPass !== undefined) &&
      (!expectedPearls ||
        !pearlPass ||
        expectedTool !== '端珠盒' ||
        !Number.isInteger(id) ||
        sweepTicket(s, s.slots[id]) !== pearlPass ||
        pearlNeed(s, s.slots[id]) !== expectedPearls)
    )
      return '杯签或珍珠份量已变，重新扫杯'
    if (
      rodEdge !== undefined &&
      (!Number.isInteger(id) ||
        s.hands[h]?.tool !== '捣棒' ||
        !!s.hands[h].edge !== rodEdge)
    )
      return '捣棒落点已变，连捣已停'
    if (fruitOnly && !readyToPound(s, id, h)) return '杯里变了，连捣已停'
    if (repeatStrike) {
      const cup = id === '暴锤' || id === '捶皮' ? s.hands[h] : s.slots[id]
      if (
        !strikeMore(cup, Number.isInteger(id) && s.hands[h]?.edge ? '捶皮' : id)
      )
        return '连捣已停'
    }
    if (move) {
      breakWalk(s, seat)
      const result = moveStation(s, id, slide, foreAft === true)
      s.mover = s.moving ? seat : null
      return result
    }
    const reachHint = doseDistanceHint(s.hands[h], id, s.positions[seat])
    if (reachHint) return reachHint
    visitStation(s, seat, id)
    const previous = s.prep.stroke
    const stir = s.kitchen.pot.stroke
    const timed = contact !== undefined && (handPour(id) || pourPad(id) != null)
    if (timed && (!Number.isFinite(contact) || contact <= 0 || contact > 0.1))
      return '分茶时长无效'
    const finishPad = trackPad(s, seat, id, h)
    const oldCup = s.hands[h]
    const priorDrop = oldCup?.dropFruit
    const openingTap = !s.open && (id === '茶阀' || id === '小流量')
    const result = tapDown && (id === '茶阀' || id === '小流量')
      ? holdTap(s, seat, h, id === '小流量')
      : operate(
          s,
          id,
          h,
          timed ? contact : 0.1,
          s.mover !== seat,
          timed,
          rosterDay,
        )
    if (id === 1 && oldCup && s.slots[1] === oldCup && !s.open)
      s.tapStart = { seat, until: s.time + 1.5 }
    if (id === 1 && !s.slots[1]) delete s.tapStart
    if (openingTap && s.open) {
      delete s.tapStart
      if (!s.auto) s.tapSeat = seat
    }
    if (id === '加瓜' && oldCup?.dropFruit && oldCup.dropFruit !== priorDrop)
      oldCup.dropFruit.seat = seat
    finishPad?.()
    if (id === '切瓜' && s.prep.stroke && previous !== s.prep.stroke)
      s.prep.stroke.seat = seat
    if (s.kitchen.pot.stroke && s.kitchen.pot.stroke !== stir)
      s.kitchen.pot.stroke.seat = seat
    return result
  })
}

// Keep object identity only for the lifetime of a connection. A new cup
// placed on the same pad must never inherit the previous cup's stream.
export function pourSignals() {
  const pulses = [null, null]
  // Ordered per connection. Only a successful pickup can authorize a
  // placement, and only its own new board can receive continued strokes.
  const melons = [null, null]
  return {
    run(s, seat, data, now, peer) {
      const i = handPour(data.id) ? '手中' : pourPad(data.id),
        h = data.h
      const from = (seat ? s.partner : s).hands[h]
      if (i != null && i !== '手中') {
        const obstruction = pourObstruction(
          s.positions[seat],
          pads[i],
          peer,
          s.staff,
          s.prepper,
        )
        if (obstruction) {
          pulses[h] = null
          return obstruction
        }
      }
      const { melonStep, melonPress, id } = data
      const grip = melons[h]
      const board = s.prep.board
      if (
        melonStep &&
        (![0, 1].includes(h) || !Number.isSafeInteger(melonPress))
      )
        return '重新拿瓜'
      if (melonStep === 'pick') {
        melons[h] = null
        if (from || (id === '洗瓜' && s.prep.sink?.remaining !== 0))
          return '瓜已不在原位'
      } else if (melonStep === 'place') {
        melons[h] = null
        if (
          grip?.press !== melonPress ||
          !grip.fruit ||
          grip.fruit !== from ||
          id !== (from.washed ? '切瓜' : '洗瓜')
        )
          return '没接到这颗瓜'
        // A continuous drag may leave the client before its pickup echo.
        // Only the very same fruit in the same grip can bridge that gap.
        // Still compare today's sink contents against the original frame.
        if (id === '洗瓜' && data.supplyPass === supplyIntent(s, id, h, true))
          data = { ...data, supplyPass: asSeat(s, seat, () => supplyIntent(s, id, h)) }
      } else if (melonStep === 'cut') {
        if (
          grip?.press !== melonPress ||
          !board ||
          grip.board !== board ||
          from ||
          id !== '切瓜'
        )
          return '板上的瓜换了，重新按住'
      }
      const before = from?.tea || from?.milk
      const msg = command(s, seat, data, peer !== null)
      if (melonStep === 'pick') {
        const fruit = (seat ? s.partner : s).hands[h]
        if (fruit?.tool === '整瓜') melons[h] = { press: melonPress, fruit }
      } else if (
        melonStep === 'place' &&
        id === '切瓜' &&
        !board &&
        s.prep.board
      ) {
        melons[h] = { press: melonPress, board: s.prep.board }
      }
      if (i != null && (from?.tea || from?.milk || 0) < before) {
        if (i === '手中' || pulses[1 - h]?.i === '手中') pulses[1 - h] = null
        pulses[h] = {
          from,
          to: i === '手中' ? (seat ? s.partner : s).hands[1 - h] : s.slots[i],
          i,
          end: now + 210,
        }
      }
      return msg
    },
    read(s, now, actor = s.partner) {
      return pulses.map((p, h) => {
        if (!p) return null
        if (
          now >= p.end ||
          actor.hands[h] !== p.from ||
          (p.i === '手中' ? actor.hands[1 - h] : s.slots[p.i]) !== p.to ||
          stoppedPour(s, p.from, p.to) ||
          p.from.lid ||
          p.to.lid
        ) {
          pulses[h] = null
          return null
        }
        return p.i
      })
    },
  }
}
