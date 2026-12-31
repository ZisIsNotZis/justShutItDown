import { redSummary } from './red-route.js'
import { heldIdentity } from './grip-contact.js'
import { nearDeadline } from './deadline-readings.js'
import { potClick } from './pearl-source.js'
import { adaptiveResolution } from './adaptive-resolution.js'
import { pearlWarning } from './drinks.js'
import { tapView } from './tap-view.js'
import { tableEvent, tableSlips } from './regular-table.js'
import { morningMilkStamp } from './opening-milk.js'
import { fixedBlocks } from './shop-shell.js'
import { openingTeaHint } from './opening-tea.js'
import { hostHint, reunion, guestSlips } from './reunion.js'
import { lotHint, withdrawalStamp } from './lot-plan.js'
import { bottlePairTarget, bottleIntent, bottleName } from './syrup.js'
import { pairOutlet, pairDoseStamp } from './paired-dose.js'
import { riskHint } from './ingredient-value.js'
import { cupLook, liftCup } from './cup-look.js'
import { coolingHint, coolingLeft } from './fruit-cooling.js'
import { tapCheck } from './cup-check.js'
import { pressPose, snapLid } from './lid-motion.js'
import { counterPrice, tapFeedback } from './machine-log.js'
import { caseHint } from './case-budget.js'
import { equipmentQuote } from './equipment-quote.js'
import { baseTicket, fruitTicket, sweepTicket } from './sweep-ticket.js'
import { heldRodWarning, washHint } from './wash-station.js'
import { orderFace, tapFace, sensorFace } from './counter-controls.js'
import { outletNote } from './dock-alignment.js'
import { cartonView } from './unpack-view.js'
import { packed, unpackHint } from './unpack.js'
import { lessonCue } from './lesson-cue.js'
import { training } from './school.js'
import { orderFinder, finderLine, reconcileTickets, wristNumbers } from './order-finder.js'
import {
  guestCall,
  callCaption,
  callListener,
  expressNumber,
} from './guest-call.js'
import { iceListener } from './ice-fall.js'
import { carryingCups, passingGrip, tuckCup, meetingGrip, meetCup, restingCup } from './passing-grip.js'
import { readyBags, bagDockHint, bagStockHint, sleeveSize } from './bag-stock.js'
import { bagDockPoint, cupDockPoint } from './layout.js'
import {
  cupDockHint,
  rackHint,
  columnCount,
  availableCups,
  looseLeft,
  shortage,
  unusedCup,
} from './cup-stock.js'
import { basketLabel, stockHint, isBasket } from './citrus-stock.js'
import { citrusStockView } from './citrus-stock-view.js'
import {
  trayHint,
  slicePeriod,
  citrusHint,
  citrusIntent,
  motorIntent,
  motorHint,
  citrusWait,
  staleCitrus,
} from './citrus-prep.js'
import { lemonBench } from './lemon-view.js'
import { citrusStrike, strikeTone, melonHits, strikeMore } from './lemon.js'
import { sealStations } from './bag-seal.js'
import {
  strawStations,
  strawHint,
  strawPrice,
  beginStraws,
  nextStraw,
  emptyMagazine,
} from './straws.js'
import { reliefHint } from './relief.js'
import { handoffHint, reach as passReach } from './handoff.js'
import { scaleInfo } from './bag-scale.js'
import { staffSpace, doseLane } from './staff-space.js'
import { shakeSound } from './shake-audio.js'
import { dailyStatus, menuBlock, remainingFor } from './daily-limit.js'
import { makerView } from './counter-ice-view.js'
import { makerHint, iceKey } from './counter-ice.js'
import { doseStatus, doseRails, doseStep, doseDistanceHint } from './counter-dose.js'
import { counterDoseView } from './counter-dose-view.js'
import { handbookView, paperSound } from './handbook-view.js'
import { quickReference, clipFor, dock } from './handbook.js'
import {filmIntent} from './film.js'
import { filmRoll,coverShape } from './film-view.js'
import { feedHint, lidTicket } from './lid-feed.js'
import { checkoutHint } from './closing-guide.js'
import { cupScale } from './cup-scale.js'
import { mopCapacity, trayCapacity, jugTrayCapacity } from './runoff.js'
import { visitStation, breakWalk, trackPad } from './station-walk.js'
import { yieldOf, melonDate, oldest, throughDay } from './melon-lots.js'
import { iceHintForCup, meltHint } from './cup-ice.js'
import { deliveryView } from './delivery.js'
import { rackPrice, quoteLines } from './rack.js'
import { availableSuggestion, declinedNote, concession } from './suggestions.js'
import { blenderGrip, blenderView } from './blender-view.js'
import { blenderHint, cleanHint, rinseHint, standHint } from './blender.js'
import { streetPlaque } from './plaque-view.js'
import { batchTool, tipBasin, receiveFruit } from './batch-view.js'
import {
  prepReport,
  openingPressure,
  prepKeyHint,
  redRouteStamp,
  compareOrders,
  batchLines,
  plannedWater,
} from './prep-screen.js'
import { prepKeys, drawPrep } from './prep-screen-view.js'
import { impactAge, thump } from './pulp-view.js'
import { milkFraction } from './meter-motion.js'
import { milkRisk } from './pickup.js'
import { meterLimit, meterHint, heldMeter, milkTicket } from './milk-meter.js'
import { bookingHint, limitKeys, deadlinePlan, deliveryReadout, intakeStatus, pressureLine, waitingNote } from './intake.js'
import { platform, impact } from './reputation.js'
import { cupContents, strokeLift } from './cup-contents.js'
import { wasteDrops } from './waste-drop.js'
import { bagTransfer, wasteTransfer, transfer } from './transfer.js'
import { pairAt, inPairReach, pourPairAt, sameReceiver } from './paired.js'
import { transfers } from './transfer-view.js'
import { handView } from './grip-view.js'
import { sensorPrice } from './valve-sensor.js'
import { stride, dwell, bandPrice } from './bands.js'
import { openingPanel } from './opening-note.js'
import { motionView } from './motion-view.js'
import {
  footprint,
  pouringLane,
  carryStep,
  passStep,
  staffPassDelay,
  trayReach,
  loadKind,
  loadLimit,
  trayLift,
  pacedYaw,
} from './aisle.js'
import { cashNote, balance } from './cash.js'
import {
  visibleOffer,
  summary,
  invitation,
  officeReply,
  officeClock,
  replyTitle,
  nextVisit,
} from './office.js'
import { officeView } from './office-view.js'
import { bulk, groupStatus } from './pickup.js'
import { jugView, jugOutlet } from './jug-view.js'
import { dialHint, nozzleHint, scaleHint, scaleError } from './jug-meter.js'
import { jugHint, jugWatch } from './jug.js'
import {
  enoughIce,
  iceTicket,
  doserHint,
  doserMelt,
  spentDoser,
  doserPrice,
  cellCount,
  hasDoser,
  singleCellActions,
} from './ice-doser.js'
import { lidStack, lidHint } from './lids.js'
import { cartonHint } from './milk-stock.js'
import {
  festival,
  reservations,
  hostOverflow,
  pendingRemakes,
  reviewText,
  guestHistory,
} from './orders.js'
import { shakerView } from './shaker-view.js'
import { motorStroke, shakerHeight, shakerHint } from './shaker.js'
import { dropView, pearlSound } from './ladle-view.js'
import { blocked, pouringMilk, pourObstruction, stoppedPour } from './decant.js'
import { tiltView, receiveTea } from './decant-view.js'
import { wasteView } from './waste-view.js'
import { fill, binLimit, rindHint, collectionHint, linerHint } from './waste.js'
import { glance, faceCounter, orient } from './wayfinding.js'
import { coaching } from './guide-view.js'
import { boilerView } from './boiler-view.js'
import { boilerAudio } from './boiler-audio.js'
import { waterHint, waterBill, centsPerLitre, waterPlanHint } from './boiler.js'
import { teaStockView } from './tea-stock-view.js'
import { cartonBags, teaHint, teaAmount, teaRackIntent } from './tea-stock.js'
import { brewView } from './brew-view.js'
import { reserveView } from './reserve-view.js'
import { reserveHint, reserveKeys } from './reserve.js'
import { stirWarning, potRelay } from './pot-alert.js'
import { brewAudio, redAudio } from './brew-audio.js'
import {
  basketAlert,
  brewStatus,
  liftHint,
  loaderKeys,
  loaderHint,
} from './brew.js'
import { iceView, doserModel, iceClip, showStoredIce } from './ice-view.js'
import { bucketHint } from './ice-batches.js'
import { twinHint, twinStamp } from './twin-ice.js'
import { iceHint } from './ice.js'
import {
  recipe,
  brokenLayers,
  heating,
  warmHint,
  wingPrice,
  wings,
  warmth,
  atTemperature,
  hotEnough,
  snowHint,
  floatBase,
  iceNeeded,
  foamHint,
  volume,
  shakeable,
  canRefresh,
  handReady,
  menu,
  transferBlock,
  ladleTime,
} from './drinks.js'
import { paperTrayHint } from './paper-marks.js'
import { streetWeather } from './street-weather.js'
import { forecast, tomorrow } from './traffic.js'
import { connect, online } from './coop-client.js'
import { allHands, toolOut } from './hands.js'
import { staffView } from './staff-view.js'
import { rehireHint, hiringRole, hiringSlips } from './roster.js'
import { coolingStatus } from './staff-cooling.js'
import { staffHint, staffAlert } from './staff.js'
import { poundPass, sweepPose } from './pound-pass.js'
import { pearlPass, pearlNeed } from './pearl-pass.js'
import { pressIntent, locked, pressHint, pumpHint, triggerHint, pressWashHint } from './press.js'
import { pressView } from './press-view.js'
import { packingView } from './packing-view.js'
import { tailAdvice, urgentPair, earlyHandoff } from './rush-bag.js'
import { tapPickupRisk, teaPlanNote } from './tea-plan.js'
import {
  handPickText,
  insertBlock,
  openerHint,
  bagStatus,
  bayHint,
  sealHint,
  bays,
  flagged,
} from './packing.js'
import { street } from './guests-view.js'
import { line, windowHint, asking, teaSwap, sugarCup, wantsExtra } from './guests.js'
import {
  spots,
  padOpen,
  spareBench,
  worktop,
  benchBlock,
  stationPoint,
  landing,
  initialLayout,
  interactionRange,
  moveStation,
} from './layout.js'
import {
  drinksView,
  focusRecipes,
  recipeSheet,
  rearHint,
} from './drinks-view.js'
import { orderLine, teaTarget, description, partyLines } from './drinks.js'
import { scrapHint } from './scrap-run.js'
import { ruinedBag, disposalHint } from './cup-waste.js'
import {
  condition,
  cupExpired,
  cupWarning,
  shortFruitHint,
} from './freshness.js'
import { tasks, residue, surface } from './hygiene.js'
import { cleaningView } from './cleaning-view.js'
import { wallClock } from './wall-clock.js'
import { closingCall } from './close-call.js'
import { ticketView, wager } from './report.js'
import { cutoff, clock } from './day.js'
import { paperHint } from './cardboard.js'
import { carrying, supplyHint } from './supply.js'
import { produceView } from './produce-view.js'
import { fruitScoop, scoopModel, scoopAge } from './fruit-scoop.js'
import { counterChunk, chunkCount } from './cut-motion.js'
import { chopInterval, cutterHint, fruitHint, cutBlocked } from './melon.js'
import { paper, sticker, cupLabelY, lidNumber, orderFold } from './paper.js'
import { heldCupHints, receiverHint } from './held-cups.js'
import { describe, handLabelBlock, peelId, isDoubleLabel, labelPairStamp, pairLabelHint } from './labels.js'
import { pads, tools, gripStrikeBlock, basinStripHand, stackHand, stackSize, splashAmount, iceAtRim, fruitBlock, emptyPadHint } from './prep.js'
import * as T from 'three'
import { openStore, storage, preference, fileCheckpoint } from './saves.js'
import { practiceMenu, practiceSnapshot } from './practice.js'
import { saveMenu } from './saves-view.js'
import { printerAudio } from './printer-audio.js'
import { stationAudio } from './station-audio.js'
import { tapAudio } from './tap-audio.js'
import { keepInShop, stance, rememberStance } from './stance.js'
import { deliveredShop, tick, operate as act, holdTap, releaseTap, easeTap } from './shop.js'
const snapshot = !online && practiceSnapshot()
const store = online ? null : openStore(storage(), snapshot ? undefined : fileCheckpoint(location, history))
const s = store?.world ?? deliveredShop()
const persist = store && !snapshot ? saveMenu(store, world => practice.startAt(world)) : null
function entryError(text) {
  const note = document.querySelector('#entryError')
  if (!note) return
  note.textContent = text
  note.hidden = false
  note.scrollIntoView({ block: 'nearest' })
}
// WebGL fixes multisampling at context creation. Never tear down a live
// shift (or disconnect a peer) to change it.
const smoothEdges = preference('teaEdges') !== 'off'
const edges = document.querySelector('#edges')
if (snapshot) document.querySelector('#edgeSetting').hidden = true
const edgeNote = document.querySelector('#edgeNote')
edges.checked = smoothEdges
function edgeStatus() {
  edgeNote.textContent = edges.checked === smoothEdges
    ? (smoothEdges ? '转身卡顿时可关闭，重新打开游戏生效' : '已关闭，杯沿和细线可能有锯齿')
    : '下次打开游戏时' + (edges.checked ? '开启' : '关闭') + '，本局不变'
}
edges.onchange = () => {
  const value = edges.checked ? 'on' : 'off'
  preference('teaEdges', value)
  if (preference('teaEdges') !== value) {
    edges.checked = smoothEdges
    edgeNote.textContent = '浏览器无法保存画质设置，本局不变'
    return
  }
  edgeStatus()
}
edgeStatus()
function createRenderer() {
  try {
    return new T.WebGLRenderer({ antialias: smoothEdges })
  } catch (error) {
    document.querySelector('#start').hidden = true
    const retry = document.createElement('button')
    retry.id = 'retryGraphics'
    retry.textContent = '重试启动'
    retry.onclick = () => location.reload()
    document.querySelector('#entryError').after(retry)
    if (online) {
      document.querySelector('#saves').hidden = true
      document.querySelector('#saveStatus').hidden = true
    }
    document.querySelector('#study').hidden = true
    entryError(
      '门店画面启动失败。请用支持 WebGL 2 的桌面浏览器，启用硬件加速后重试。' +
        (online ? '联机存档在主机上。' : '仍可在下方导出存档。'),
    )
    throw error
  }
}
let graphicsState = 'ready'
const freeLook = document.querySelector('#freeLook')
freeLook.checked = preference('teaFreeLook') === 'on'
function showAimHelp() {
  document.querySelector('#aimHelp').textContent = freeLook.checked
    ? '方向键或中键拖动' : '移动鼠标瞄准'
}
freeLook.onchange = () => {
  preference('teaFreeLook', freeLook.checked ? 'on' : 'off')
  showAimHelp()
}
showAimHelp()
let unlocked = false
let drag = null
let lockAttempt = 0
let lockWatchdog
let arrowAge = 0
const keyboardHands = [false, false]
function lockFailed() {
  clearTimeout(lockWatchdog)
  lockWatchdog = undefined
  if (graphicsState !== 'ready' || running || freeLook.checked || document.pointerLockElement) return
  entryError('鼠标没锁住。勾选「免锁鼠标」再进店，方向键或中键拖动瞄准。也可允许锁定后重试。')
  freeLook.focus({ preventScroll: true })
}
document.addEventListener('pointerlockerror', lockFailed)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.01, 50),
  r = createRenderer()
document.body.append(r.domElement)
// Offline menus cover a frozen shop. Repaint after a backing buffer reset,
// a pause transition or returning to the tab, but keep live peers moving.
let frameQueued = true // The first frame is scheduled after scene construction.
function requestShopFrame() {
  if (frameQueued) return
  frameQueued = true
  requestAnimationFrame(frame)
}
let lowResolution = preference('teaQuality') === 'low'
const adaptive = document.querySelector('#adaptive')
const resolution = adaptiveResolution()
adaptive.checked = preference('teaAdaptive') === 'on'
function applyQuality(scale = lowResolution ? 0.75 : 1) {
  requestShopFrame()
  if (r.getPixelRatio() !== scale) r.setPixelRatio(scale)
  document.querySelector('#quality').textContent = adaptive.checked
    ? '自动 · ' + scale * 100 + '%'
    : lowResolution ? '流畅 · 75%' : '清晰 · 100%'
}
adaptive.onchange = () => {
  preference('teaAdaptive', adaptive.checked ? 'on' : 'off')
  resolution.reset(lowResolution ? 0.75 : 1)
  applyQuality()
}
resolution.reset(lowResolution ? 0.75 : 1)
applyQuality()
function resize() {
  resolution.reset(r.getPixelRatio())
  requestShopFrame()
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  r.setSize(innerWidth, innerHeight)
}
onresize = resize
resize()
cam.position.set(0, 1.57, 1.54)
cam.rotation.order = 'YXZ'
cam.rotation.x = -0.43
const savedPose = !online && stance(s)
if (savedPose) {
  const { x, z, yaw, pitch } = savedPose
  cam.position.set(x, 1.57, z)
  cam.rotation.set(pitch, yaw, 0, 'YXZ')
}
scene.add(cam, new T.HemisphereLight(0xfff8ed, 0xc9ded6, 2.05))
const light = new T.DirectionalLight(0xfff1d8, 1.65)
light.position.set(3, 5, 4)
scene.add(light)
const green = 0x096557,
  red = 0xe43935,
  cream = 0xfff0cf,
  steel = 0xb2c8c8,
  ink = 0x173932
const targets = []
function shape(geo, color, x, y, z, id, parent = scene) {
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color }))
  parent.add(m)
  m.position.set(x, y, z)
  if (id != null) {
    targets.push(m)
    m.userData.id = id
  }
  return m
}
// Immutable geometry lives as long as the shop. A deforming surface takes
// its own copy before writing vertices. Object transforms stay independent.
const shapes = new Map()
function sharedShape(Type, ...args) {
  if (!shapes.has(Type)) shapes.set(Type, new Map())
  const variants = shapes.get(Type)
  const key = args.join(',')
  if (!variants.has(key)) variants.set(key, new Type(...args))
  return variants.get(key)
}
function box(x, y, z, w, h, d, color, id, parent) {
  return shape(sharedShape(T.BoxGeometry, w, h, d), color, x, y, z, id, parent)
}
function round(x, y, z, a, h, color, id, parent) {
  return shape(
    sharedShape(T.CylinderGeometry, a, a * 0.95, h, 32),
    color,
    x,
    y,
    z,
    id,
    parent,
  )
}
function wholeHint(s, id) {
  if (carrying(s)) return id === '取瓜' ? '入筐' : '上层退箱'
  const front = id === '取瓜'
  const key = front ? 'stock' : 'spare'
  const n = s.supply[key] ?? 0
  const mark = front ? '取瓜' : '后架存取整瓜'
  if (!n) return mark + ' · 空'
  const date = oldest(s, key)
  const price =
    front && s.supply.stockLots?.[0]?.due && date >= s.day ? ' · ¥5' : ''
  return (
    mark +
    (s.supply[key + 'Lots']?.[0]?.mini ? ' · 先取小瓜' : '') +
    ' · ' +
    n +
    ' / 2 · ' +
    melonDate(s.day, date) +
    price
  )
}
const priceTags = []
let showExpress
function sign(str, x, y, z, w, h, bg = '#07564a', fg = '#fff3d7', id) {
  const c = document.createElement('canvas')
  // Keep the same layout grid for price columns and dynamic stock text.
  // Small shelf tags don't need the pixel budget of a full-width sign.
  const height = Math.round((768 * h) / w)
  c.width = w <= 0.64 ? 384 : w <= 1 ? 512 : 768
  c.height = Math.ceil((c.width * height) / 768)
  const ctx = c.getContext('2d')
  function paint(str, bg, fg) {
    // Printed price labels share a quiet stock, separate from machine controls.
    const price = /^(.+) (¥[0-9]+(?:\.[0-9]+)?)$/.exec(str)
    if (price) {
      ctx.save()
      ctx.scale(c.width / 768, c.height / height)
      ctx.fillStyle = '#839d90'
      ctx.fillRect(0, 0, 768, height)
      ctx.fillStyle = '#f6efd9'
      ctx.fillRect(6, 6, 756, height - 12)
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#20473e'
      ctx.font =
        '800 ' +
        Math.min(height * 0.59, 448 / price[1].length) +
        'px sans-serif'
      ctx.fillText(price[1], 254, height / 2, 450)
      ctx.fillStyle = '#a44120'
      ctx.font = '900 ' + height * 0.56 + 'px sans-serif'
      ctx.fillText(price[2], 619, height / 2, 235)
      ctx.restore()
      return
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font =
      '900 ' + Math.min(c.height * 0.72, (c.width * 0.885) / str.length) + 'px sans-serif'
    ctx.fillText(str, c.width / 2, c.height * 0.5)
  }
  paint(str, bg, fg)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const m = shape(sharedShape(T.PlaneGeometry, w, h), 0xffffff, x, y, z, id)
  m.material = new T.MeshBasicMaterial({ map })
  if (id != null && / ¥[0-9]+(?:\.[0-9]+)?$/.test(str)) priceTags.push(m)
  if (id === '切瓜') {
    let last = str
    m.showBoard = (status) => {
      const next = status?.text ?? str
      if (next === last) return
      last = next
      paint(next, status?.blocked ? '#ac2b1e' : bg, fg)
      map.needsUpdate = true
    }
  }
  if (Object.hasOwn(strawStations, id)) {
    let last
    m.showStock = (n) => {
      if (last === n) return
      last = n
      paint(
        n ? id + ' ×' + n : '换管 ' + strawPrice,
        n ? '#f59336' : '#a72e21',
        n ? '#351709' : '#fff',
      )
      map.needsUpdate = true
    }
  }
  if (id === '出餐') {
    let last
    showExpress = (number) => {
      if (last === number) return
      last = number
      paint(number ? '出餐 #' + number : str, bg, number ? '#fff095' : fg)
      map.needsUpdate = true
    }
  }
  if (typeof id === 'string' && id.startsWith('下架')) {
    const key = id.slice(2)
    let last
    m.showRemaining = (single) => {
      const n = remainingFor(s.book, key)
      const shared = n != null && n !== single
      const pearl = menu[key].pearls && s.book.pearlLimit != null
      const stamp = pearl ? n + '/' + s.book.pearlLimit : shared ? 'milk' + n : n
      if (stamp === last) return
      last = stamp
      if (n == null) paint(str, bg, fg)
      else
        paint(
          menu[key].name + (n
            ? pearl ? ' ' + s.book.pearlLimit + '勺·限' + n + '杯'
              : (shared ? ' · 共余 ' : ' · 余 ') + n + ' 杯'
            : ' · 今日售罄'),
          n ? '#ffca56' : '#653c55',
          n ? '#193d34' : '#fff2dd',
        )
      map.needsUpdate = true
    }
  }
  return m
}
fixedBlocks(scene, (box) => {
  box(0, -0.05, 1, 9, 0.1, 7, steel)
  for (let i = -4; i <= 2; i++) box(i, 1.7, -0.77, 0.99, 3.4, 0.1, cream)
  box(2.795, 1.7, -0.77, 0.59, 3.4, 0.1, cream)
})
const hearCall = callListener()
const weather = streetWeather(scene, box, sign)
const showGuests = street(scene, box, round, sign)
fixedBlocks(scene, (box) => {
  for (let i = -1; i <= 1; i += 2) box(i * 4.4, 1.7, 1, 0.1, 3.4, 6, green)
  box(0, 1.7, 3.62, 9, 3.4, 0.1, cream)
  box(0, 3.4, 1, 9, 0.1, 6, cream)
})
fixedBlocks(scene, (box) => {
  for (let i = -18; i <= 12; i++)
    box(i * 0.24, 1.31, -0.69, 0.232, 0.94, 0.04, 0x9ecdc0)
})
fixedBlocks(scene, (box) => {
  box(0, 0.44, 0, 8.6, 0.87, 1.02, green)
  box(0, 0.88, 0, 8.7, 0.08, 1.12, steel)
  for (let i = -8; i <= 8; i++) {
    box(i * 0.5, 0.43, 0.52, 0.49, 0.76, 0.03, 0xd6e6dd)
    box(i * 0.5, 0.72, 0.55, 0.18, 0.03, 0.03, ink)
  }
})
const showPlaque = streetPlaque(scene, box, sign, shape)
sign('西瓜茉莉   7 元    ·    现切现捣', -2.78, 1.98, -0.65, 1.83, 0.32)
const updateClock = wallClock(scene, box, shape, sign, light)
const meterHands = [],
  ladles = [],
  milkHands = [],
  bottleHands = [],
  dryHands = [],
  trayHandles = []
const rearView = drinksView(
    scene,
    box,
    round,
    sign,
    cam,
    meterHands,
    ladles,
    trayHandles,
    milkHands,
    dryHands,
    bottleHands,
  ),
  recipes = recipeSheet()
const liveTap = recipes.querySelector('output')
let recipeSource, previousRecipe
const isTapTarget = (key) => key === 1 || key === '茶阀' || key === '小流量'
const receipt = document.querySelector('#receipt')
const screen = document.createElement('canvas')
screen.width = 960
screen.height = 450
const panel = shape(
  sharedShape(T.PlaneGeometry, 1.48, 0.694),
  ink,
  ...orderFace,
  '接单开关',
)
const panelMap = new T.CanvasTexture(screen)
panelMap.colorSpace = T.SRGBColorSpace
panel.material = new T.MeshBasicMaterial({ map: panelMap })
box(2.34, 1.68, -0.32, 1.53, 0.75, 0.048, ink, '接单开关')
let stamp = '',
  page = 0,
  weekly = false
const ticket = ticketView(s)
const callPanel = closingCall(s)
const showOffice = officeView(scene, sign)
const showLimits = limitKeys(sign)
const showPrepKeys = prepKeys(sign, box)
const showDelivery = deliveryView(box)
const finder = orderFinder()
function orders(focus) {
  const rows = finder.display(s, keys.Tab)
  const locating = finderLine(s, focus, net?.seat)
  const deadline = keys.Tab && rows.length ? nearDeadline(s,focus, net?.seat) : ''
  const reconciliation = keys.Tab ? reconcileTickets(s, focus, net?.seat) : ''
  showLimits(s.book)
  showPrepKeys(s)
  const report = prepReport(s)
  const plan = s.prepPage && s.book.queue.length && (keys.Tab || s.book.secondsPerCup) ? deadlinePlan(s) : undefined
  const pace = plan && deliveryReadout(s,plan)
  const relayAdvice = keys.Tab && pace?.warning ? coach.relayAdvice() : ''
  const pressure = keys.Tab ? pressureLine(s,plan) : ''
  const intake = [intakeStatus(s,plan), dailyStatus(s.book)]
    .filter(Boolean)
    .join('\n')
  const proposal = visibleOffer(s)
  const reply = officeReply(s)
  const clockCard = officeClock(s)
  showOffice(s, proposal, reply, clockCard)
  const cash = cashNote(s)
  const offer = clockCard ? [clockCard.title, clockCard.note] : proposal
    ? invitation(s, proposal)
    : reply
      ? [replyTitle(reply), reply.text + ' · ' + nextVisit(reply)]
      : []
  const b = s.book,
    lines = b.queue.map(
      (o) =>
        '#' +
        o.id +
        ' ' +
        (o.riderAt == null
          ? o.guest +
            (o.pickupAt == null
              ? ''
              : s.time >= o.pickupAt
                ? '·已到店'
                : '·预订' + clock(o.pickupAt) + '取')
          : (s.time >= o.riderAt
              ? '骑手到店'
              : '骑手' + Math.ceil(o.riderAt - s.time) + '秒到') +
            '·整袋放甲乙位') +
        (o.items && o.qty <= 4 ? '\n' : '　') +
        orderLine(o) +
        '　' +
        Math.ceil(o.due - s.time) +
        '秒',
    )
  const block = s.phase === 'service' && s.time < cutoff && menuBlock(s)
  const label =
    s.time >= cutoff
      ? '21 点停单 · 清尾单'
      : s.phase === 'prep'
        ? '开早中 · 点击开门'
        : block
          ? block.status + (b.accepting ? ' · 点击暂停' : ' · 已停单')
          : b.accepting
            ? '接单中 · 点击暂停'
            : '已停单 · 点击恢复'
  const off = Object.keys(menu)
    .filter((key) => b.off?.[key])
    .map((key) => {
      const to = availableSuggestion(s, key)
      return (
        menu[key].name +
        (to
          ? '→' +
            menu[to].name +
            (concession(s, key) ? '减' + concession(s, key) / 100 + '元' : '')
          : '')
      )
    })
    .join('、')
  const morning = !report && s.phase === 'prep' && s.time < cutoff && !lines.length
    ? openingPanel(s) : null
  const outlook = forecast(s) + (off ? ' · 有下架' : '')
  const bookings = reservations(s).map(
    ({ guest, p, off, flavours, copies }) =>
      (p === festival(s)
        ? (p.confirmed ? '已接' : '待回复') +
          ' · Shift 点接单屏' +
          (p.confirmed ? '暂缓' : '接百杯') +
          ' · '
        : '') +
      (p.event && p.back <= s.day
        ? s.phase !== 'prep'
          ? '错过开门，已另订'
          : off
            ? '今日开门前须上架' +
              [
                ...new Set(
                  flavours
                    .filter((l) => b.off?.[l.drink])
                    .map((l) => menu[l.drink].name),
                ),
              ].join('、')
            : p === s.book.host && hostOverflow(s) ? '开门预订已满，梁叔改天来' : '仅限今日开门'
        : (p.event === '对账日' || p.event === '交班') && p.back > s.day
          ? '第' + p.back + '天开门' + (off ? '前须上架' : ' · 续订')
          : off
            ? '下架暂缓'
            : p.back > s.day
              ? '明日预订'
              : s.phase === 'prep'
                ? '开门预订'
                : '下次开门再接') +
      ' · ' +
      guest +
      (p.event ? ' · ' + p.event + ' ' : ' ') +
      (p.event === tableEvent
        ? '\n' + tableSlips(p, flavours, description).join('\n')
        : p === b.host
          ? '\n' + guestSlips(s.calls.plaque, flavours, description).join('\n')
          : p.event === '九人接龙'
          ? redSummary(flavours) + ' · ' + (p.groupRed ? '按款出签' : '按接龙出签')
          : flavours
            .map((line) => description(line) + (copies === 1 ? '' : ' ×' + copies))
            .join('、')),
  )
  const groups = b.queue.filter(bulk).map((o) => groupStatus(s, o))
  const pending = pendingRemakes(b)
  const latest = b.reviews[0]
  const tail = waitingNote(s)
  const refusal = declinedNote(s)
  const note =
    tail ||
    refusal ||
    (s.phase === 'prep'
      ? (bookings[0] ?? '先备料，按这里开门。21 点停止接新单。')
      : latest
        ? [
            impact(latest),
            latest.guest + '：' + (latest.outcome ?? latest.reason),
          ]
            .filter(Boolean)
            .join(' · ')
        : groups.length
          ? '团单满袋先取，预订等人到店再核单'
          : '小叶：先给我来一杯尝尝。')
  const work = tasks(s)
  const chores = work.length
    ? '收尾 · C 指路　' +
      work.slice(0, 4).join('、') +
      (work.length > 4 ? '\n' + work.slice(4).join('、') : '')
    : '收尾 · 工位干净' +
      (!b.queue.length && keys.Tab ? '\n' + checkoutHint(s) : '')
  const challenge = wager(s)
  const frontGuest = line(s)[0]
  const windowNote = teaSwap(s, frontGuest)
    ? '#' + frontGuest.id + ' 想换茉莉，少收 ¥1 · 取签前到窗口答复'
    : sugarCup(s, frontGuest)
    ? '#' + frontGuest.id + (frontGuest.askSugar ? ' 想改半糖' : ' 想去掉糖浆') + ' · 带杯去窗口答复'
    : wantsExtra(s, frontGuest) ? '小叶想再带一杯 · 到窗口答复' : ''
  const wasteNote = rindHint(s) || linerHint(s)
  const openingLines = keys.Tab && s.phase === 'prep' ? [
    ...openingPressure(s),
    ...(proposal?.take && !s.book.off?.melon &&
      (proposal.take >= 30 || reply?.outcome === '卫生')
      ? [(reply?.outcome === '卫生'
          ? '小叶上回看到了果蝇，' + reply.qty + ' 杯后改询 ' + reply.next + ' 杯'
          : '小叶这单 ' + proposal.take + ' 杯，开门前先定谁清皮') +
          ' · ' + coach.openingCleanup()]
      : []),
  ] : []
  const state = [
    ...openingLines,
    locating,
    deadline,
    reconciliation,
    pressure,
    keys.Tab ? pace?.detail : pace?.warning,
    relayAdvice,
    rows.length,
    challenge,
    report && JSON.stringify(report),
    ...pending,
    refusal,
    platform(b),
    intake,
    cash,
    ...lines,
    ...groups,
    ...offer,
    ...bookings,
    outlook,
    morning?.join(),
    off,
    label,
    note,
    chores,
    wasteNote, windowNote,
    collectionHint(s),
    s.staff?.assignment,
    s.staff?.nearTap,
    s.staff?.task,
    s.staff?.served,
    s.staff?.packed,
    s.staff?.active,
    !!keys.Tab,
    running,
  ].join('|')
  if (state === stamp) return
  stamp = state
  const ctx = screen.getContext('2d')
  if (report) drawPrep(ctx, report, label)
  else {
    ctx.fillStyle = '#123e36'
    ctx.fillRect(0, 0, 960, 450)
    ctx.fillStyle = '#ffe29c'
    ctx.font = 'bold 46px sans-serif'
    ctx.fillText(outlook + '   ' + label, 32, 62, 900)
    if (morning) {
      ctx.fillStyle = '#1e5246'
      ctx.fillRect(24, 97, 912, 255)
      const names = ['开门首单', '开早检查', '操作帮助']
      morning.forEach((value, i) => {
        const y = 157 + i * 80
        ctx.fillStyle = i ? '#a1ecd2' : '#ffe29c'
        ctx.font = 'bold 32px sans-serif'
        ctx.fillText(names[i], 46, y)
        ctx.fillStyle = '#fff8e1'
        ctx.font = i === 2 ? '32px sans-serif' : 'bold 38px sans-serif'
        ctx.fillText(value, 219, y, 688)
      })
    }
    ctx.fillStyle = '#fff8e1'
    ctx.font = 'bold 40px sans-serif'
    lines.forEach((line, i) => ctx.fillText(line, 32, 130 + i * 58, 900))
    ctx.fillStyle = '#89e6ba'
    ctx.font = '34px sans-serif'
    ctx.fillText(note, 32, 428, 900)
  }
  panelMap.needsUpdate = true
  const expanded = keys.Tab
  receipt.classList.toggle('expanded', !!expanded)
  receipt.classList.toggle('pressure', !!pace?.warning && !expanded)
  receipt.hidden = !running
  receipt.textContent = expanded
    ? [
        outlook + '  /  ' + label,
        ...openingLines,
        ...(block ? [block.action] : []),
        ...(pressure && !pace ? [pressure] : []),
        ...(rows.length
          ? [
              '按括号内数字找单 · 0 清除' + (locating ? '　' + locating : ''),
              ...(deadline ? [deadline] : []),
              ...(reconciliation ? [reconciliation] : []),
              ...lines.map((text, i) => '〔' + rows[i] + '〕' + text),
            ]
          : []),
        platform(b),
        intake,
        ...(tail ? [tail] : []),
        ...(refusal ? [refusal] : []),
        ...pending,
        tomorrow(s.day),
        cash,
        ...(report?.sugarLines ?? []),
        ...batchLines(report?.batch),
        ...(report?.route ?? []),
        ...teaPlanNote(s),
        ...(report?.quote ? quoteLines(report, compareOrders(s)) : []),
        ...(s.staff ? [staffHint(s)] : []),
        ...(off ? ['下架 ' + off + ' · 后台点牌恢复'] : []),
        ...bookings,
        ...(rows.length ? [] : lines),
        ...groups,
        ...offer,
        ...b.queue.filter((o) => o.note).map((o) => o.guest + '：' + o.note),
        ...b.queue.flatMap((o) =>
          o.items && o.qty > 4
            ? o.event === tableEvent
              ? tableSlips(o, o.items, description).map(text => '#' + o.id + ' · ' + text)
              : o.event === reunion
                ? guestSlips(s.calls.plaque, o.items, description).map(text => '#' + o.id + ' · ' + text)
                : partyLines(o)
            : (o.items?.flatMap((line, i) =>
                line.done
                  ? []
                  : ['#' + o.id + '-' + (i + 1) + ' ' + description(line)],
              ) ?? []),
        ),
        '',
        chores,
        ...(collectionHint(s) ? [collectionHint(s)] : []),
        ...(wasteNote ? [wasteNote] : []),
        challenge,
        '',
        '小叶满意到店 ' + b.visits + ' 次 · 完成团单 ' + b.contracts + ' 笔',
        ...(b.historyByGuest
          ? [
              '',
              '熟客来往 · 各记最近六单，取消单显示已收杯数 / 订量',
              ...guestHistory(b),
              '',
            ]
          : []),
        '最近评价 · 口碑影响后续新单，已排订单不变',
        ...b.reviews.map(reviewText),
      ].join('\n')
    : [
        s.phase === 'prep' && s.time < cutoff
          ? ((proposal ? offer[0] : null) ??
            bookings[0] ??
            (net?.peer === '上工' && s.day === 1
              ? '双人开早 · H 看分工'
              : '开早 · 右侧出餐屏开门'))
          : online && lines.length > 1 ? '队首 ' + lines[0] : lines[0] || label,
        windowNote || (!lines.length && block?.action) || (lines.length > 1
            ? '另有 ' + (lines.length - 1) + ' 单 · Tab 展开'
            : s.staff && lines.length
              ? '阿满 · ' +
                s.staff.task +
                ' · 直交 ' +
                s.staff.served +
                ' 杯 · 装袋 ' +
                (s.staff.packed ?? 0) +
                ' 杯'
              : proposal
                ? '绿屏上方回话 · Tab 看备料'
                : !b.accepting && !lines.length && s.phase === 'service'
                  ? s.day === 1 && s.served === 1 && s.time < cutoff
                    ? '按住 B 算账 · 点绿屏接单 · C 收尾'
                    : chores
                  : b.queue[0]?.items && b.queue[0].qty > 4
                    ? '按住 Tab 查杯号和赌约'
                    : 'Tab 查单和赌约'),
        ...(pace?.warning ? [pace.warning] : []),
        ...(locating ? [locating + ' · Tab+0 清除'] : []),
      ].join('\n')
  if (expanded && pace) {
    const strip = document.createElement('div')
    strip.className = pace.warning ? 'pace tight' : 'pace'
    const paceTitle = document.createElement('strong')
    paceTitle.textContent = pressure
    strip.append( paceTitle, '\n', pace.detail)
    if (relayAdvice) strip.append('\n',relayAdvice)
    if (pace.warning && b.accepting)
      strip.append('\n', 'Ctrl 左键点不限杯数牌，循环调整机动时间。已接的单照做。')
    receipt.prepend(strip)
  }
}
fixedBlocks(scene, (box) => {
  for (let i = -8; i <= 8; i++)
    box(i * 0.45, 2.72, -0.48, 0.45, 0.18, 0.58, i % 2 ? cream : red)
})
const looseRims = [],
  cupRims = [],
  counterIce = [],
  showIce = iceView(cam, box, round, sign)
const showMaker = makerView(box, sign)
let poundingHand = -1
const counterRod = [],
  jacketIce = [],
  counterFruit = []
const showDrop = dropView(scene, cam, box, round)
const showCleaning = cleaningView(cam, box, round, sign)
const showProduce = produceView(scene, cam, box, round, shape, sign)
const stations = [
  ...Object.entries(initialLayout).map(([name, key]) => [spots[key][0], name]),
  [-1.1, '暴锤'],
  [2.34, '出餐'],
]
for (const [x, id, y = 0.75] of [
  [0.69, '计件器', 0.35],
  [0.69, '双热垫', 0.51],
  [3.47, '定量阀'],
  [4.04, '打烊'],
]) {
  box(x, y, 0.58, 0.473, 0.11, 0.084, ink, id)
  sign(
    id === '定量阀'
      ? '定量阀 ¥50'
      : id === '双热垫'
        ? '双热垫 ¥' + wingPrice
        : id === '计件器'
          ? '计件器 ¥' + counterPrice
          : id,
    x,
    y,
    0.625,
    0.45,
    0.108,
    id === '打烊' ? '#b32d25' : '#07564a',
    '#fff6dc',
    id,
  )
}
const modules = new Map()
const stationSigns = new Map()
const stationLights = new Map()
const iceHands = [-1, 1].map((side) => doserModel(cam, box, side))
let showDoser
for (const [x, id] of stations) {
  const start = scene.children.length
  const color = id === '加冰' ? 0x75ccf4 : id === '加瓜' ? red : green
  box(x, 0.957, 0, 0.44, 0.074, 0.51, color, id)
  if (id === '加瓜') {
    box(x,.988,.258,.425,.078,.037,0x1d5266,id)
    for(let i=0;i<4;i++)jacketIce.push(box(x+(i-1.5)*.1,.99,.279,.084,.057,.018,0x89ecff,id))
  }
  if (id === '取杯' || id === '封杯')
    for (let j = 0; j < 10; j++) {
      const rim = round(
        x,
        1.01 + j * 0.026,
        id === '取杯' ? 0.14 : 0,
        0.1,
        0.024,
        cream,
        id,
      )
      if (id === '取杯') {
        const right = round(
          x + 0.09,
          1.01 + j * 0.026,
          0.14,
          0.084,
          0.024,
          cream,
          id,
        )
        looseRims.push(
          round(
            x,
            1.01 + j * 0.026,
            -0.095,
            0.087,
            0.024,
            j % 2 ? cream : 0x83cbff,
            id,
          ),
        )
        cupRims.push([rim, right])
      }
    }
  else if (id === '暴锤') {
    counterRod.push(round(x, 1.22, 0, 0.041, 0.46, 0xd69952, id))
    counterRod.push(round(x, 1.04, 0, 0.081, 0.12, ink, id))
  } else if (id === '加瓜' || id === '加冰')
    for (let j = 0; j < (id === '加瓜' ? 24 : 12); j++) {
      const [dx, y, z] = counterChunk(j)
      const chunk = box(x + dx, y, z, 0.1, 0.1, 0.09, color, id)
      chunk.rotation.y = j
      if (id === '加瓜') counterFruit.push(chunk)
      else counterIce.push(chunk)
    }
  else box(x, 1.1, 0, 0.36, 0.23, 0.32, id === '出餐' ? red : steel, id)
  // Keep the working face above a full row, below the yellow tool shelf.
  const raised = ['取杯', '加瓜', '暴锤'].includes(id)
  const faceY = raised ? 1.285 : 1.105
  const title = sign(
    id === '取杯' ? '取空杯' : id,
    x,
    faceY,
    0.272,
    0.44,
    raised ? 0.112 : 0.14,
    id === '出餐' ? '#c52b20' : '#07564a',
    '#fff6dc',
    id,
  )
  const controls = []
  if (raised) {
    const frame = box(x, faceY, 0.258, 0.46, 0.135, 0.024, ink, id)
    stationLights.set(id, frame)
    controls.push(frame)
    for (const side of [-1, 1])
      controls.push(
        box(x + side * 0.194, 1.112, 0.243, 0.025, 0.25, 0.024, steel, id),
      )
    // The original lower face remains a usable part of the rack.
    const guard = box(x, 1.102, 0.257, 0.434, 0.21, 0.014, 0xc1eded, id)
    Object.assign(guard.material, {
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    })
    controls.push(guard)
  }
  if (id === '封杯') {
    controls.push(
      box(x, 1.17, -0.15, 0.032, 0.42, 0.035, steel, id),
      sign('空手取五盖', x, 1.36, -0.125, 0.46, 0.12, '#ffd162', '#163d33', id),
    )
  }
  if (id === '加冰') {
    controls.push(box(x, 1.29, -0.19, 0.035, 0.61, 0.04, steel, id))
    const plate = (text, bg) =>
      sign(text, x, 1.56, -0.14, 0.46, 0.127, bg, '#ffffff', '冰斗')
    controls.push(
      sign(
        '加冰 / 装冰',
        x,
        1.386,
        0.272,
        0.425,
        0.112,
        '#176286',
        '#ffffff',
        id,
      ),
    )
    const hook = new T.Group()
    scene.add(hook)
    hook.position.set(x + 0.194, 1.297, 0.036)
    hook.rotation.y = Math.PI / 2
    hook.scale.setScalar(0.86)
    const onHook = doserModel(hook, box)
    const spare = iceClip(hook, box)
    spare.position.set(0, 0, -0.59)
    const empty = { tool: '冰斗', count: 0 }
    const buy = plate('冰斗 ¥' + doserPrice, '#aa4a24')
    const grab = plate('取四格冰斗', '#116183')
    const five = plate('取五格冰斗', '#116183')
    const back = plate('挂回冰斗', '#116183')
    showDoser = () => {
      const parked = s.moving !== '加冰' && peerStation !== '加冰'
      buy.visible = parked && !s.doser
      const free = parked && !!s.doser && !hasDoser(s)
      spare.visible = s.doserClip === '挂架'
      empty.extra = s.doserClip === '装好'
      grab.visible = free && !empty.extra
      five.visible = free && empty.extra
      back.visible = parked && !!s.doser && !free
      onHook(s.doser && !hasDoser(s) ? empty : null, s.time)
      iceHands.forEach((draw, h) =>
        draw(s.hands[h], s.time, s.hands[1 - h], passReach(s, h, true)),
      )
    }
  }
  if (id === '加冰')
    controls.push(
      sign(
        '撤冰清洗',
        x,
        1.257,
        0.272,
        0.38,
        0.115,
        '#993321',
        '#fff6dc',
        '撤冰清洗',
      ),
    )
  if (Object.hasOwn(initialLayout, id)) {
    const group = new T.Group()
    group.position.set(x, 0, 0)
    for (const m of scene.children.slice(start)) group.attach(m)
    scene.add(group)
    modules.set(id, group)
    stationSigns.set(id, (carried) => {
      title.position.y = carried ? 0.958 : faceY
      for (const m of controls) m.visible = !carried
    })
  }
}
const rackScoop = scoopModel(modules.get('加瓜'), box, round)
rackScoop.model.position.set(0.113, 1.23, 0.041)
rackScoop.model.rotation.set(1.12, Math.PI, 0)
const showLemon = lemonBench(scene, box, sign)
const showCitrusStock = citrusStockView(scene, cam, box, sign)
const vacancies = Object.entries(spots).map(([key, [x, z]]) => {
  const pad = box(x, 0.943, z, 0.44, 0.046, 0.51, 0xffbf28, key)
  const plate = sign(
    'F 放下',
    x,
    1.2,
    z + (z ? -0.272 : 0.272),
    0.44,
    0.34,
    '#ffcb38',
    '#183a33',
    key,
  )
  if (z) plate.rotation.y = Math.PI
  return { key, pad, plate }
})
const peerTray = new T.Group()
const heldStation = new T.Group()
cam.add(heldStation)
const stationGrips = [-1, 1].map((side) => {
  const bar = round(
    side * 0.246,
    0.966,
    0.033,
    0.017,
    0.17,
    0x21463d,
    null,
    heldStation,
  )
  bar.rotation.x = Math.PI / 2
  for (const end of [-1, 1])
    box(
      side * 0.224,
      0.963,
      0.033 + end * 0.078,
      0.066,
      0.028,
      0.028,
      steel,
      null,
      heldStation,
    )
  return bar
})
let peerStation = null
function arrange() {
  heldStation.visible = !!s.moving
  for (const [name, g] of modules) {
    const [x, z] = stationPoint(s, name)
    stationSigns.get(name)(peerStation === name || s.moving === name)
    if (peerStation === name) {
      peerTray.add(g)
      g.position.set(0, trayLift, -trayReach)
      g.rotation.y = 0
    } else if (s.moving === name) {
      heldStation.add(g)
      g.position.set(0, 0, 0)
      g.rotation.y = 0
    } else {
      if (g.parent !== scene) scene.add(g)
      g.position.set(x, 0, z)
      g.rotation.y = z > 2 ? Math.PI : 0
    }
    g.updateMatrixWorld()
  }
  for (const { key, pad, plate } of vacancies) {
    const p = landing(s, key)
    pad.visible = plate.visible = !!p
    if (p) {
      pad.position.x = plate.position.x = p.x
      pad.position.z = p.z
      plate.position.z = p.z + (p.rear ? -0.272 : 0.272)
      const outlet = outletNote(s, key, p)
      const block = benchBlock(s, key)
      if (
        plate.userData.cm !== p.cm ||
        plate.userData.block !== block ||
        plate.userData.depth !== p.depth ||
        plate.userData.outlet !== outlet
      ) {
        plate.userData.depth = p.depth
        plate.userData.outlet = outlet
        plate.userData.block = block
        plate.userData.cm = p.cm
        const map = plate.material.map,
          c = map.image,
          ctx = c.getContext('2d')
        ctx.fillStyle = block ? '#ff9276' : '#ffcb38'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.fillStyle = '#183a33'
        ctx.font = '900 ' + (c.width * 152) / 768 + 'px sans-serif'
        ctx.fillText(
          block
            ? '先清台'
            : p.cm
              ? 'F · ' + (p.cm > 0 ? '+' : '') + p.cm + ' cm'
              : 'F 放下',
          c.width / 2,
          c.height * 0.23,
          c.width * 0.94,
        )
        if (!block) {
          ctx.font = '800 ' + c.width / 8 + 'px sans-serif'
          ctx.fillText(
            p.depth
              ? (p.depth > 0 ? '拉近 ' : '推远 ') + Math.abs(p.depth) + ' cm'
              : '前后居中',
            c.width / 2,
            c.height * 0.53,
            c.width * 0.91,
          )
          ctx.fillStyle =
            outlet.includes('暂停') || outlet.includes('盒')
              ? '#a82915'
              : '#125440'
          ctx.fillText(
            outlet || key,
            c.width / 2,
            c.height * 0.78,
            c.width * 0.91,
          )
        }
        map.needsUpdate = true
      }
      pad.updateMatrixWorld()
      plate.updateMatrixWorld()
    }
  }
}
arrange()
round(0, 1.48, -0.24, 0.305, 0.79, green, '泡茶')
const showTeaStock = teaStockView(cam, box, sign)
const showWaste = wasteView(cam, box, round, sign)
let lastOdor = '',
  odorUntil = 0
const showBoiler = boilerView(box, sign)
const hearBoiler = boilerAudio()
const showReserve = reserveView(box, round, sign)
const mainBell = brewAudio(),
  reserveBell = brewAudio(true),
  redBell = redAudio()
const showBrew = brewView(box, round, sign)
box(0, 1.37, 0.16, 0.09, 0.07, 0.27, steel, '茶阀')
const sensorSigns = [
  '感应 ¥' + sensorPrice,
  '感应关',
  '感应开',
  '镜头脏',
  '脏 · 已关',
  '续接中',
].map((label, i) =>
  sign(
    label,
    ...sensorFace,
    0.25,
    0.103,
    ['#934720', '#374d50', '#047b59', '#b3291d', '#733620', '#145daf'][i],
    '#fffbe3',
    '杯签感应',
  ),
)
const sensorEye = box(0.137, 1.252, 0.156, 0.037, 0.034, 0.028, ink, '杯签感应')
const splashes = [
  [-0.015, 0.012, 0.022],
  [0.009, -0.013, 0.014],
  [0.048, 0.003, 0.01],
  [0.071, -0.016, 0.008],
].map(([dx, dy, r]) =>
  box(0.137 + dx, 1.251 + dy, 0.176, r, r, 0.006, 0xb16823, '杯签感应'),
)
const warmerLamp = box(0, 1.337, 0.304, 0.17, 0.021, 0.016, 0x111111, '茶阀')
const valve = box(0, 1.43, 0.267, 0.225, 0.056, 0.08, red, '茶阀')
sign('茶阀', ...tapFace, 0.19, 0.085, '#d63224', undefined, '茶阀')
sign('按住排茶', -0.219, 1.313, 0.1, 0.217, 0.091, '#922b24', '#fff4ca', '排茶')
const drainPipe = box(-0.222, 1.109, 0.06, 0.038, 0.36, 0.05, steel)
const tapJet = tapView(scene)

const rackModels = []
{
  const [x, y, z] = cupDockPoint
  box(x, y, 3.15, 0.73, 0.05, 0.41, ink, '收杯')
  for (const side of [-1, 1])
    box(x + side * 0.34, 1.05, 3.27, 0.035, 0.4, 0.04, steel, '收杯')
  const label = sign(
    '收杯 · 三包 ¥6.30',
    x,
    y,
    z,
    0.69,
    0.13,
    '#116457',
    '#fff7cf',
    '收杯',
  )
  label.rotation.y = Math.PI
  const packs = Array.from({ length: 3 }, (_, i) =>
    batchTool(box, round, scene, '整包杯', x + (i - 1) * 0.21, y + 0.03, 3.11),
  )
  const hits = packs.map((m) => {
    const hit = box(
      m.g.position.x,
      1.45,
      3.11,
      0.18,
      0.425,
      0.18,
      cream,
      '收杯',
    )
    hit.material.colorWrite = hit.material.depthWrite = false
    return hit
  })
  rackModels.push(() =>
    packs.forEach((m, i) => {
      hits[i].visible = !s.cupDock?.eta && i < s.cupDock?.packs
      m.show(hits[i].visible ? 10 : null)
    }),
  )
}
{
  const [x, y, z] = bagDockPoint
  box(x, y, 3.15, 0.73, 0.04, 0.41, ink, '收袋')
  for (const side of [-1, 1])
    box(x + side * 0.35, 1.485, 3.28, 0.025, 0.55, 0.036, steel, '收袋')
  sign(
    '收袋 · 二十只 ¥3',
    x,
    y - 0.032,
    z,
    0.69,
    0.098,
    '#1859a3',
    '#fff7cf',
    '收袋',
  ).rotation.y = Math.PI
  const stacks = [-1, 1].map((side, i) => {
    const cx = x + side * 0.16
    const folds = Array.from({ length: 10 }, (_, j) =>
      box(
        cx,
        y + 0.024 + j * 0.008,
        3.026,
        0.29,
        0.007,
        0.18,
        j % 2 ? 0xf3c574 : 0xb67b3a,
        '收袋',
      ),
    )
    const band = box(cx, y + 0.06, 3.026, 0.06, 0.084, 0.188, 0x3574d3, '收袋')
    return (n) => {
      const count = Math.max(0, Math.min(10, n - 10 * i))
      folds.forEach((m, j) => (m.visible = j < count))
      band.visible = count > 0
      band.scale.y = count / 10
      band.position.y = y + 0.02 + 0.004 * count
    }
  })
  rackModels.push(() => stacks.forEach((draw) => draw(readyBags(s))))
}
const padsView = []
const wingLights = wings.map((i) => {
  const [x, z] = pads[i]
  return box(x, 0.955, z + 0.13, 0.137, 0.012, 0.024, ink, i)
})
const nearDecal = sign(
  '阿满',
  pads[2][0],
  0.954,
  pads[2][1],
  0.21,
  0.12,
  '#137952',
  '#fff9dc',
)
nearDecal.rotation.x = -Math.PI / 2
const toolModel = (...args) => batchTool(box, round, ...args)
box(-1.54, 1.355, -0.14, 1.93, 0.045, 0.34, ink)
for (const [i, id] of tools.entries()) {
  const x = -2.16 + i * 0.62
  const model = id === '捣棒' ? null : toolModel(scene, id, x, 1.38, -0.14)
  sign(id, x, 1.44, 0.045, 0.49, 0.13, '#fccc55', '#163d33', id)
  const hit = box(x, 1.54, -0.13, 0.45, 0.31, 0.28, cream, id)
  hit.material.colorWrite = hit.material.depthWrite = false
  if (model)
    rackModels.push(() =>
      model.show(
        id === '五连杯'
          ? Math.min(5, availableCups(s)) || null
          : toolOut(s, id)
            ? null
            : 0,
      ),
    )
}
const capHands = []
const caps = [-1, 1].map((side, h) => {
  const g = new T.Group()
  cam.add(g)
  g.position.set(side * 0.22, -0.185, -0.49)
  capHands[h] = g
  const draw = lidStack(g, round)
  let lastCount = 0,
    pressedAt = -1
  return (count) => {
    if (count && lastCount > count) pressedAt = s.time
    lastCount = count
    const t = Math.min(1, Math.max(0, (s.time - pressedAt) / 0.16))
    const travel = Math.sin(Math.PI * t)
    g.position.x = side * 0.22
    g.position.y = -0.185 - 0.035 * travel
    g.position.z = -0.49 - 0.085 * travel
    g.rotation.x = -0.19 * travel
    draw(count)
  }
})
const films=[-1,1].map(side=>filmRoll(cam,round,side*.226,-.229,-.54))
const handTools = [...tools, '整包杯']
const handModels = [-1, 1].map((side) =>
  handTools.map((id) => toolModel(cam, id, side * 0.224, -0.32, -0.54)),
)
const peerCups = []
const peerBags = []
let peerDrops
const reliefTag = online
  ? sign('离线 · 接班点', 0, 1.94, 0, 0.72, 0.154, '#26507e', '#fff9db')
  : null
if (reliefTag) reliefTag.visible = false
const showPeer = online
  ? staffView(scene, box, round, sign, peerTray, peerCups, false, peerBags, cam)
  : null
const badgeScreen = document.createElement('canvas')
const showMotion = motionView(shape, box, sign, badgeScreen)
// Show the very same canvas used by the physical terminal. Never capture
// input or keep a copy of data after the player looks away.
let readingScreen
function readPanel(canvas) {
  if (canvas === readingScreen) return
  readingScreen?.remove()
  readingScreen = canvas
  if (canvas) {
    canvas.className = 'deviceLens'
    document.body.append(canvas)
  }
}
const showStaff = staffView(scene, box, round, sign)
const showPrepper = staffView(scene, box, round, sign, null, [], true)
const jugHands = []
const showJug = jugView(scene, cam, box, round, sign, jugHands)
const showPress = pressView(scene, box, round, sign)
const showBag = packingView(scene, cam, box, round, sign)
const heldCups = []
const drops = wasteDrops(scene, round, showBag.handles, false, heldCups)
function showTransfer(event) {
  if (event?.id === '回收落杯') drops.start(event)
  else travel.start(event)
}
const printer = paper(scene, cam, box, sign)
const travel = transfers()
const peerTravel = online ? transfers() : null
const dispenser = counterDoseView(cam, box, round)
let pours = []
let raised = 0
const showBook = handbookView(scene, cam, box, round, sign)
const grips = [-1, 1].map((side) => handView(cam, side))
const pitchAxis = new T.Vector3(1, 0, 0)
const showScoop = fruitScoop(cam, box, round)
// Last rendered pose survives the server clearing either player's hand.
const atWindow = Array.from({ length: online ? 4 : 2 }, () => ({
  point: new T.Vector3(),
}))
const cups = [],
  pourContact = [null, null],
  keyGrip = {},
  tilted = [null, null],
  lastSent = [-Infinity, -Infinity]
let nextDrop = 0,
  activeScoop = null
function finePour() {
  return keys.ShiftLeft || keys.ShiftRight
}
function pourDrop(now, ml) {
  if (!audio || now < nextDrop) return
  nextDrop = now + (finePour() ? 145 : 90)
  const pitch = 220 + ml * 0.72
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  osc.frequency.setValueAtTime(pitch + Math.sin(now) * 14, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.48, t + 0.066)
  gain.gain.setValueAtTime(finePour() ? 0.015 : 0.028, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
  osc.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + 0.1)
}
for (let i = 0; i < pads.length + 2; i++) {
  const hand = i >= pads.length
  const [x, z] = hand ? [i === pads.length ? -0.23 : 0.23, -0.58] : pads[i]
  if (!hand) {
    const pad = round(x, 0.938, z, i < 3 ? 0.151 : 0.128, 0.03, ink, i)
    padsView.push(pad)
  }
  const tab =
    !hand && worktop(i) && z < 2
      ? sign('暂放', x, 1.237, -0.126, 0.227, 0.101, '#28595b', '#fff4cd', i)
      : null
  const relayTab = tab && sign('阿满', x, 1.237, -0.126, 0.227, 0.101, '#087545', '#fff4cd', i)
  const stand = tab && box(x, 1.06, -0.14, 0.024, 0.28, 0.024, ink)
  const g = new T.Group()
  ;(hand ? cam : scene).add(g)
  if (hand) heldCups.push(g)
  g.position.set(x, hand ? -0.34 : 0.953, z)
  const body = round(0, 0.14, 0, 0.098, 0.28, 0xe0f7ff, null, g)
  // The fixed hit cylinder stays on the pad even while the visible cup moves.
  const hit = hand ? null : body.clone()
  if (hit) {
    hit.layers.set(1)
    hit.userData.id = i
    hit.position.set(x, 1.093, z)
    scene.add(hit)
    targets.push(hit)
  }
  body.material.transparent = true
  body.material.opacity = 0.23
  // Keep the label and fill visible through the front, catch light on the
  // curved sidewalls even when a closed cup has lots of empty headspace.
  body.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimLight = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
       outgoingLight = mix(outgoingLight, vec3(1.0, 1.0, 0.94), rimLight);
       diffuseColor.a += rimLight * 0.75;
       #include <opaque_fragment>`,
    )
  }
  const meniscus = cupScale(g, hand)
  body.material.depthWrite = false
  const restPoint = new T.Vector3()
  const benchRod = hand ? toolModel(g, '捣棒', 0, 0, 0).g : null
  const lid = snapLid(round(0, 0.29, 0, 0.107, 0.022, cream, null, g))
  let capTicket, sleeve
  const { liquid, head, fluid, fill } = cupContents(g, hand, box, round, cam)
  // Set the cup down label to the right at the tap so the lower
  // graduations face the operator. Keep the ticket facing out on other pads.
  const ticketSide = i === 1 ? new T.Group() : g
  if (ticketSide !== g) {
    ticketSide.rotation.y = 1.38
    g.add(ticketSide)
  }
  const showFold = orderFold(ticketSide)
  const showLabel = sticker(ticketSide, 0, cupLabelY, 0.101, 0.145)
  const tilt = hand ? tiltView(cam, g, i - pads.length, liquid, round) : null
  const blenderPose = hand && blenderGrip(g, i - pads.length)
  cups.push((c, carried, dt, move, meter) => {
    if (hit && worktop(i)) {
      const exposed = padOpen(s, i)
      padsView[i].visible = exposed
      const relay = !!(exposed && s.staff?.active && s.staff.benchDuty && spareBench(s)?.includes(i))
      if (tab) {
        stand.visible = exposed
        tab.visible = exposed && !relay
        relayTab.visible = relay
      }
      if (!exposed) {
        hit.visible = g.visible = false
        return
      }
      g.rotation.y = z > 2 ? Math.PI : 0
    }
    if (hit) {
      hit.visible = !!c
      hit.position.y = 1.093 + shakerHeight(s, i)
    }
    if (hand) tilt(null, null)
    g.visible = !carried && !!c && !c.tool
    if (!g.visible) return fluid(null)
    if (!hand) g.position.y = 0.953 + shakerHeight(s, i)
    const job = hand && pours[i - pads.length]
    const press = hand && !job && !move && !raised && tilted.every(v => v == null)
      && printer.pairPose(s, c, i - pads.length)
    const ticket = press?.hide || (hand && printer.peeling(s, c, i - pads.length)) ? null : c.label
    showLabel(ticket)
    if (recipe(ticket)?.hot || warmth(c, s.time)) {
      sleeve ??= round(0, 0.247, 0, 0.107, 0.029, 0xd34323, null, g)
      sleeve.visible = true
      sleeve.material.color.setHex(hotEnough(c, s.time) ? 0xd34323 : 0xb68855)
    } else if (sleeve) sleeve.visible = false
    showFold(ticket, c.lid)
    const age = impactAge(s, c)
    if (hand) {
      benchRod.visible = i - pads.length === poundingHand
      if (benchRod.visible) {
        const repeat =
          presses[poundingHand]?.start === (c.impact.edge ? '捶皮' : '暴锤') &&
          strikeMore(c, presses[poundingHand].start) &&
          aim() === presses[poundingHand].start
        const lift = repeat
          ? 0.14 * Math.sin(Math.PI * Math.min(1, age / 0.24))
          : 0.28 * Math.sin(Math.PI * 0.5 * Math.min(1, age / 0.15))
        benchRod.position.set(
          c.impact.edge ? (c.zest === 1 ? -0.033 : 0.033) : 0,
          0.022 + lift,
          0,
        )
        if (!repeat) {
          const back = T.MathUtils.smoothstep(age, 0.15, 0.32)
          restPoint.set(-1.1, 0.995, 0)
          benchRod.position.lerp(g.worldToLocal(restPoint), back)
          benchRod.quaternion
            .copy(g.getWorldQuaternion(new T.Quaternion()).invert())
            .slerp(new T.Quaternion(), 1 - back)
        } else benchRod.quaternion.identity()
      }
    }
    if (hand) {
      const displacement = strokeLift(c, s.time)
      g.position.y =
        -0.31 +
        displacement -
        (age < 0.18 ? 0.014 * Math.sin((age * Math.PI) / 0.18) : 0)
      g.rotation.z = displacement * 2
    }
    if (i === 1 || (s.wings && wings.includes(i))) {
      // Orbital motion stays within the fixed hit cylinder. Ease in and
      // return to the pad centre as the milk programme finishes.
      const radius =
        (i !== 1 || !s.open) && c.milk && heating(c, s.time) && c.heatMix < 1
          ? 0.019 * Math.sin(Math.PI * c.heatMix)
          : 0
      g.position.x = x + radius * Math.cos(12 * s.time)
      g.position.z = z + radius * Math.sin(12 * s.time)
    }
    const milk =
      c.meterDose && !hand ? c.milk * milkFraction(s, meter, i) : c.milk
    const { base, depth } = fill(
      s,
      c,
      job,
      running ? audio : null,
      hand ? 0 : motorStroke(s, i),
      milk,
    )
    if (meniscus) {
      meniscus.visible = c.tea > 0 && !head.visible && !c.lid
      meniscus.position.y = base + depth
      if (i === 1) tapJet.level(base + depth)
    }
    const peel =
      hand && !c.lid && c.openedLidAt != null
        ? (s.time - c.openedLidAt) / 0.32
        : 1
    lid.visible = !!c.lid || peel < 1
    if(lid.visible)coverShape(lid,c,cream,peel<1)
    if (lid.visible && c.label?.qty > 1) capTicket ??= lidNumber(lid, 0.012)
    capTicket?.(lid.visible && c.label?.qty > 1 ? c.label : null)
    if (c.lid) pressPose(lid, c, s.time)
    else if (hand) {
      const side = i === pads.length ? 1 : -1
      const t = peel < 1 ? Math.max(0, peel) : 0
      lid.position.set(
        side * 0.245 * t * t,
        0.29 + 0.108 * Math.sin(Math.PI * t),
        -0.08 * t,
      )
      lid.rotation.z = side * t * 1.4
    }
    if (hand && tilted[i - pads.length] != null)
      tilt(c, tilted[i - pads.length], finePour())
    if (
      hand &&
      (tilted[1 - (i - pads.length)] === '手中' ||
        s.hands[1 - (i - pads.length)]?.tool === '珍珠勺')
    )
      receiveTea(cam, g, i - pads.length)
    else if (
      hand &&
      tilted[i - pads.length] == null &&
      !receiveFruit(cam, g, c, i - pads.length, s)
    )
      travel.pose(cam, g, move, s, showBag.handles)
    if (press) g.position.lerp(press.target, press.t)
    if (job) dispenser.pose(g, job, base + depth, running ? audio : null)
    if (hand) blenderPose(s, c)
    if (hand && raised) liftCup(g, i - pads.length, raised, cam.aspect)
    fluid(
      hand && tilted[i - pads.length] != null ? null : c,
      base,
      depth,
      dt,
      s.time,
    )
  })
}
const showBlender = blenderView(box, round, sign)
const showShaker = shakerView(scene, box, round, sign, padsView)
const keys = {},
  ray = new T.Raycaster(),
  intro = document.querySelector('#intro'),
  info = document.querySelector('#info'),
  tips = document.querySelector('#tips')
let running = false,
  msg = '',
  until = 0,
  audio
ray.layers.enable(1)
// Taking a cup can expose the ice, sealing or tool station behind it.
// Keep the empty pad selected for a same-hand return until the aim moves.
let returnSpot
function aim(hand) {
  ray.setFromCamera({ x: 0, y: 0 }, cam)
  if (returnSpot) {
    const { h, id, from } = returnSpot
    if (
      s.moving ||
      from.origin.distanceTo(ray.ray.origin) > 0.015 ||
      from.direction.distanceTo(ray.ray.direction) > 0.012
    )
      returnSpot = null
    else if (
      (hand == null || hand === h) &&
      s.hands[h] &&
      !s.hands[h].tool &&
      !s.slots[id]
    )
      return id
  }
  return targetOn(ray)
}
function checkoutPrompt(s) {
  if (s.book.queue.length) return '还有订单，先交齐再打烊'
  const todo = tasks(s)
  return todo.length ? '收尾 · ' + todo.slice(0, 3).join('、') : checkoutHint(s)
}
function targetOn(probe) {
  probe.far = interactionRange
  return probe
    .intersectObjects(targets, false)
    .find(
      (hit) =>
        (!s.moving || Object.hasOwn(spots, hit.object.userData.id)) &&
        hit.object.parent.parent !== peerTray &&
        hit.object.visible &&
        hit.object.parent.visible,
    )?.object.userData.id
}
const showCartons = cartonView(box, sign, cam, matchMedia('(prefers-reduced-motion: reduce)'))
const coach = coaching(s, cam, targets, online, targetOn, () =>
  net?.peer === '上工' ? net.seat : null,
  showOffice.bounds,
  () => net?.seat,
)
const practice = store && practiceMenu(s, snapshot, save, cam)
const strikeBuses = new Map()
function playStrike(hits, edge, pad, machine = false) {
  if (!running || !audio) return
  const hand = Array.isArray(pad) ? pad :
    pad === '手中捣果' || pad === '手中捶皮' ? [cam.position.x, cam.position.z] : null
  const key = hand ? 'grip' : Number.isInteger(pad) ? pad : 'bench'
  const [x, z] = hand ?? pads[key] ?? [-1.1, 0]
  if (!strikeBuses.has(key)) strikeBuses.set(key, stationAudio(audio))
  const bus = strikeBuses.get(key)
  bus.locate(cam, x, z)
  thump(audio, hits, machine, edge, bus.input)
}
let holdingTap = false
function letGoTap() {
  if (!holdingTap) return
  holdingTap = false
  if (net) net.send({ tapUp: true })
  else if (releaseTap(s, 0)) {
    const review = practice?.sample()
    msg = review ? '已关阀 · ' + review : '松手关阀'
    until = last + 1000
  }
}
const presses = [null, null]
const rodAim = (h) => (net ? net.rodAim(h) : !!s.hands[h]?.edge)
let melonSequence = 0
function rearIceHint(s, id) {
  if (id === '制冰机' && s.hands.some((c) => c?.tool === '打包袋' && !c.used))
    return '拿新空袋点制冰机 · 隔层冰袋 ¥0.50 + 两份冰 · 减慢冰沙融化'
  if (id === '装双口') return twinHint(s)
  const base = iceHint(s, id)
  return id === '制冰机' && s.twinIce ? base + '\n' + twinHint(s) : base
}
const slips = hiringSlips()
function use(h, id = aim(), repeatStrike = false, melonStep, tapDown = false) {
  if (holdingTap && !tapDown) {
    letGoTap()
    if (id === '茶阀' || id === '小流量') return
  }
  if (id == null) return
  if (id === '五杯锤' && finePour() && s.press) id = '偏心锤头'
  if (id === '柠檬片') id = citrusIntent(s, finePour(), h)
  if (id === '压盖开关' && h === 1 && finePour() && !s.hands[h])
    id = s.shaker?.feed?.film ? '另买卷膜' : '改装封膜'
  const cartonBefore = packed(s, id)
  if (id === '倒掉' && !s.hands.some(Boolean) && finePour()) id = '店员收废杯'
  if (id === '店员清皮' && finePour() && h === 0) id = '等客擦台'
  if (id === '店员补冰' && finePour()) id = '店员保冷'
  if (id === '四份冰' && finePour()) id = '保冷冰'
  if (id === '茶包' && finePour() && s.hands[h]?.tool === '茶包') id = '退半升'
  if (id === '小茶包' && finePour()) id = s.leaves.half ? '整升档' : '半升档'
  if (id === '加瓜' && !s.hands[h] && finePour()) id = '撤临期瓜'
  if (id === '珍珠搅拌器' && s.stirrer && finePour()) id = '珍珠提篮器'
  if (id === '待交限0' && (keys.ControlLeft || keys.ControlRight))
    id = h === 1 ? '保口碑' : '预留机动'
  if (id === '待交限0' && finePour()) id = h === 1 ? '快档接单' : '按时接单'
  if (/^待交限[248]$/.test(id) && finePour()) id = '团交限' + id.slice(3)
  if (id === '接单开关' && finePour() && festival(s))
    id = festival(s).confirmed ? '推校庆' : '接校庆'
  if (id === '窗口' && finePour()) {
    const o = line(s)[0]
    if (wantsExtra(s, o)) id = '加杯' + o.id
    else if (teaSwap(s, o)) id = '换茶' + o.id
    else if (sugarCup(s, o)) id = '改糖' + o.id
    else if (asking(s, o)) id = '改冰' + o.id
  }
  if (id === '洗糖嘴' && finePour() && !s.hands[h])
    id = s.clean.tip === 'dirty' ? '派洗糖嘴' : '派装糖嘴'
  if (id === '店员奶糖' && finePour()) id = '店员珍珠'
  if (id === '店员装袋' && finePour()) id = h ? '店员冰袋' : '临期先递'
  if (id === '接杯区域' && finePour()) id = h === 0 ? '阀旁接杯' : '空台接杯'
  if (id === '珍珠份量' && finePour() && !s.hands[h]) id = '店员煮珠'
  if (id === '奶架' && finePour() && !s.hands[h] && s.phase === 'prep' && s.prepper && s.prepPage) id = '开早订奶'
  if (id === '订奶' && finePour() && !s.hands[h]) id = '店员订奶'
  if (id === '干珠架' && finePour() && !s.hands[h]) id = '店员干珠'
  if (id === '接红茶' && finePour()) id = s.hands[h] ? '接红尾茶' : '店员接红茶'
  if (id === '泡红茶' && finePour() && !s.hands[h]) id = '店员红壶'
  if (id === '店员管茶' && finePour()) id = h === 1 ? '茶单范围' : '开早首桶'
  if (id === '封杯' && finePour()) {
    if (!s.hands[h]) id = '按袋取盖'
    else if (s.hands[h].lid) id = '揭盖'
  }
  if (id === '联动泵' && finePour()) id = '整排自启'
  if (id === '店员补瓜' && finePour()) id = '店员分瓜'
  if (id === '订瓜' && finePour()) id = '店员订瓜'
  if (id === '店员备瓜' && finePour()) id = '店员收奶'
  if (id === '请店员' && finePour()) id = '代订留款'
  if (id === '请备料员' && finePour()) id = '店员补杯'
  if (id === '收袋' && finePour()) id = '订袋'
  if (id === '补水开关' && finePour())
    id = s.phase === 'service' ? (h ? '补到三升' : '续烧一升') : '按单烧水'
  if (id === '收杯' && finePour()) id = '订杯'
  if (id === '取杯' && finePour() && !s.hands[h]) id = '整包杯'
  if (id === '茶阀' && !s.auto && finePour() && s.hands[h]?.tool !== '抹布')
    id = '小流量'
  if (typeof id === 'string' && id.startsWith('下架') && h === 1 &&
      !finePour() && menu[id.slice(2)]?.pearls && s.phase === 'service')
    id = '共珠' + id.slice(2)
  if (typeof id === 'string' && id.startsWith('下架') && finePour())
    id = (h === 1 && menu[id.slice(2)]?.milk ? '共奶' : '限售') + id.slice(2)
  if (typeof id === 'string' && id.startsWith('上架') && finePour()) {
    const from = id.slice(2)
    id =
      h === 1
        ? '让价' + from + '>' + (availableSuggestion(s, from) ?? '')
        : '推荐' + from
  }
  const clipRemake = id === '选签夹' ? printer.remake() : undefined
  if (id === '选签夹') {
    id = printer.command(keys.ShiftLeft || keys.ShiftRight)
    if (!id) return
  }
  id = potClick(s, id, h)
  const target =
    id === '手中加冰'
      ? s.hands[1 - h]
      : typeof id === 'number'
        ? s.slots[id]
        : s.hands[h]
  const priorFruit = target?.dropFruit
  const sealing =
    target && !target.lid && (id === '封杯' || s.hands[h]?.tool === '杯盖')
  const scooping =
    id === '桶内装冰' &&
    target?.count < cellCount(target) &&
    !s.clean.hands.some(Boolean)
  if (
    finePour() &&
    s.hands[h]?.tool === '冰斗' &&
    singleCellActions.includes(id)
  )
    id = '单格' + id
  if (id === '冰斗' && finePour() && s.hands[h]?.tool === '冰斗')
    id = spentDoser(s.hands[h], s.time) ? '冰斗排水' : '冰斗扩格'
  if (id === '鲜奶' && presses[h]?.fillByLabel && s.hands[h]?.tool === '定量奶壶')
    id = '按签装奶'
  const reachHint = doseDistanceHint(s.hands[h], id, cam.position)
  if (reachHint) {
    msg = reachHint
    until = last + 850
    return
  }
  const role = hiringRole(id)
  const rosterDay = role && h === 1 ? slips.selected(s, role) : undefined
  const previousShake = target?.shakenAt
  const iced = target?.ice
  const previousCount = target?.count
  const before = target?.hits
  const previousCut = s.prep.lastCut
  if (net) {
    const tool = s.hands[h]?.tool
    net.send({
      id,
      h,
      tapDown: tapDown || undefined,
      bottleAction: bottleIntent(s, id, h),
      filmAction:filmIntent(s,id,h),
      emptyStraws: emptyMagazine(s, id),
      twinStamp: isDoubleLabel(id) ? labelPairStamp(s,id) : id === '双口出冰' ? twinStamp(s) : pairOutlet(id) ? pairDoseStamp(s,id) : undefined,
      repeatStrike: repeatStrike || undefined,
      clipRemake,
      morningOrder: morningMilkStamp(s,id),
      redRoute: redRouteStamp(s,id,h),
      rackHeld: id === "取杯" ? (s.hands[h]?.tool || !!s.hands[h]) : undefined,
      pressStamp: pressIntent(s, id),
      teaHeld: id === '退半升' ? (s.hands[h].litres ?? 3) : undefined,
      rosterDay,
      teaRack: teaRackIntent(s, id, h),
      teaHalf: id === '小茶包' ? !!s.leaves.half : undefined,
      fruitLot: id === '撤临期瓜' ? withdrawalStamp(s,h) : undefined,
      melonStep,
      melonPress: melonStep ? presses[h].melonPress : undefined,
      rodEdge: tool === '捣棒' && Number.isInteger(id) ? rodAim(h) : undefined,
      milkPass:
        presses[h]?.milkPass && tool === '定量奶壶' && Number.isInteger(id)
          ? (milkTicket(s, target) ?? '')
          : undefined,
      drainBatch: id === '撤余奶' ? [s.day, s.kitchen.milkBatch ?? 0, s.kitchen.milk] : undefined,
      jugFill: id === '按签装奶' ? [s.hands[h].count, s.kitchen.milkBatch ?? 0] : undefined,
      milkLoad:
        tool === '定量奶壶' && (Number.isInteger(id) || id === '按签装奶')
          ? (s.meter?.load ?? 0)
          : undefined,
      lidPass:
        presses[h]?.lidPass && tool === '杯盖' && Number.isInteger(id)
          ? (baseTicket(s, target) ?? '')
          : undefined,
      icePass:
        Number.isInteger(id) &&
        ((tool === '冰斗' && presses[h]?.icePass) ||
          (tool === '杯盖' && presses[1 - h]?.icePass))
          ? iceTicket(s, target)
          : undefined,
      pearlPass:
        presses[h]?.byLabel && Number.isInteger(id)
          ? (sweepTicket(s, target) ?? '')
          : undefined,
      melonPass:
        presses[h]?.melonPass && Number.isInteger(id)
          ? (fruitTicket(s, target) ?? '')
          : undefined,
      pearlNeed:
        presses[h]?.byLabel && typeof id === 'number'
          ? pearlNeed(s, s.slots[id])
          : undefined,
      fruitOnly: (repeatStrike && !!presses[h]?.row) || undefined,
      afterIce:
        (tool === '杯盖' &&
          typeof id === 'number' &&
          presses[1 - h]?.tool === '冰斗') ||
        undefined,
      expectedTool:
        (tool === '整瓜' && (id === '洗瓜' || id === '切瓜')) ||
        (id === '接瓜盒' && tool === '瓜盆') ||
        id === '手中贴签' ||
        tool === '配方册' ||
        (typeof id === 'number' &&
          (finishingTools.has(tool) ||
            ['五连杯', '瓜盆', '标签', '端珠盒', '捣棒', '定量奶壶'].includes(
              tool,
            )))
          ? tool
          : undefined,
    })
  } else {
    const finishPad = trackPad(s, 0, id, h)
    const old = s.hands[h]
    const exchange = bagTransfer(id, h, s.hands)
    const drop = wasteTransfer(id, h, old, s.hands)
    const stock = s.cupStock || 0
    practice?.before?.(id)
    visitStation(s, 0, id)
    msg = tapDown ? holdTap(s, 0, h, id === '小流量')
      : act(s, id, h, undefined, false, false, rosterDay)
    if (tapDown && !s.tapGrip) holdingTap = false
    const review = practice?.sample()
    if (review) msg = msg === '关阀' ? '已关阀 · ' + review : msg + ' · ' + review
    finishPad?.()
    showTransfer(
      exchange?.() ?? drop?.() ?? transfer(id, h, old, s.hands[h], s, stock),
    )
  }
  if (s.phase === 'closed') {
    page = 0
    weekly = false
    save()
  }

  const strike = target?.hits > before
  until = last + 1250
  if (
    net &&
    (id === '捶皮' ||
      id === '手中捣果' || id === '手中捶皮' ||
      id === '暴锤' ||
      (typeof id === 'number' && s.hands[h]?.tool === '捣棒'))
  )
    return
  if (/^清废袋[1-4]$/.test(id)) return
  if (cartonBefore && packed(s, id) !== cartonBefore) return
  if (isDoubleLabel(id) || id === '手中贴签' || String(id).startsWith('手中揭签') || clipFor(id) || s.hands[h]?.tool === '配方册')
    return paperSound(audio)
  if (id === '摇匀') {
    if (!net && target?.shakenAt !== previousShake) shakeSound(audio, h, target)
    return
  }
  if (strike) return playStrike(strikeTone(target), target.impact?.edge, id)
  if (id === '加瓜' && target?.dropFruit !== priorFruit) return
  if (iced !== target?.ice && target?.ice) return
  if (id === '切柠檬' || id === '续切柠檬') return
  if (id === '切瓜' && (s.prep.lastCut !== previousCut || net)) return
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.value = 550
  if (scooping && target.count > previousCount) {
    for (const [i, hz] of [1850, 2670, 1480].entries()) {
      const clink = audio.createOscillator(),
        amp = audio.createGain(),
        at = audio.currentTime + i * 0.032
      clink.frequency.value = hz
      amp.gain.setValueAtTime(0.063, at)
      amp.gain.exponentialRampToValueAtTime(0.001, at + 0.07)
      clink.connect(amp).connect(audio.destination)
      clink.start(at)
      clink.stop(at + 0.075)
    }
  }
  if (id === '揭盖' && target && !target.lid) {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(270, audio.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1150, audio.currentTime + 0.043)
  }
  if (sealing && target.lid) {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1260, audio.currentTime)
    osc.frequency.exponentialRampToValueAtTime(185, audio.currentTime + 0.035)
  }
  osc.connect(gain).connect(audio.destination)
  gain.gain.setValueAtTime(0.13, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12)
  osc.start()
  osc.stop(audio.currentTime + 0.13)
}
function sweeping() {
  return (keys.ShiftLeft || keys.ShiftRight) && (stackHand(s) >= 0 || basinStripHand(s) >= 0)
}
// Interpolate short sweeps at sub-cup spacing. Large view jumps only
// sample the endpoint. Raycast the same targets as an ordinary click.
const finishingTools = new Set(['打包袋', '冰斗', '杯盖'])
const shiftSweep = { previous: null }
const sentRefill = new Map()
const probe = new T.Raycaster()
probe.layers.enable(1)
function crossedCups(p, ray, id) {
  const hits = []
  const a = p.previous,
    b = ray.ray
  if (a) {
    const span =
      a.origin.distanceTo(b.origin) +
      interactionRange * a.direction.distanceTo(b.direction)
    if (span < 0.85)
      for (let i = 1, n = Math.ceil(span / 0.08); i < n; i++) {
        probe.ray.origin.lerpVectors(a.origin, b.origin, i / n)
        probe.ray.direction
          .lerpVectors(a.direction, b.direction, i / n)
          .normalize()
        const hit = targetOn(probe)
        if (typeof hit === 'number') hits.push(hit)
      }
    a.copy(b)
  } else p.previous = b.clone()
  if (typeof id === 'number') hits.push(id)
  return hits
}
const queuedRim = new T.Vector3()
function rimInReach(i) {
  const [x, z] = pads[i]
  queuedRim.set(x, 1.15, z)
  if (cam.position.distanceTo(queuedRim) > interactionRange) return false
  queuedRim.project(cam)
  return (
    Math.abs(queuedRim.x) < 1 &&
    Math.abs(queuedRim.y) < 1 &&
    Math.abs(queuedRim.z) < 1
  )
}
// A following hand need not wait a round trip. Keep the original
// occupant revision and let the server verify the actual fill.
function waitForIce(h, pad, cup) {
  const ice = presses[1 - h]
  if (presses[h]?.lidPass && !lidTicket(s, cup)) {
    // In co-op the other hand may just have sent the missing ice.
    if (
      !net ||
      ice?.tool !== '冰斗' ||
      ice.sentPads.get(pad) !== s.revisions[pad] ||
      !baseTicket(s, cup)
    )
      return true
  }
  if (ice?.icePass) {
    if (!iceTicket(s, cup)) return true
    if (!cup.label.ice) return false
  }
  if (ice?.tool !== '冰斗' || enoughIce(cup)) return false
  return !net || ice.sentPads.get(pad) !== s.revisions[pad]
}
function repeat(h, id, dt) {
  const p = presses[h]
  if (!p) return
  if (!p.row && p.lastPad !== id) p.lastPad = null
  p.wait -= dt
  if (Math.abs(p.wait) < 1e-8) p.wait = 0
  // A pickup can feed one station. Release before reaching it to keep
  // carrying. Never chain a second pickup when the rinse finishes.
  if (p.melonTarget && (net || s.hands[h]?.tool === '整瓜')) {
    if (id !== p.melonTarget) return
    p.melonTarget = null
    const board = id === '切瓜'
    if (board && !s.prep.board && (net || s.hands[h].washed)) {
      p.start = id
      p.finished = s.prep.finished
      p.wait = 0.24
    }
    use(h, id, false, 'place')
    return
  }
  if (p.straw) {
    if (id !== p.start) {
      presses[h] = null
      return
    }
    if (p.wait > 0) return
    const action = nextStraw(s, p.straw, h)
    if (action === 'stop') presses[h] = null
    if (action === 'insert') {
      p.straw = beginStraws(s, id, h)
      p.wait = 0.32
      use(h, id)
    }
    return
  }
  if (p.waste != null) {
    const bag = s.hands[h]
    if (
      id !== '倒掉' ||
      bag?.tool !== '打包袋' ||
      bag.cups.length > p.waste + 1
    ) {
      presses[h] = null
      return
    }
    if (p.wait > 0 || bag.cups.length !== p.waste) return
    if (p.waste && !ruinedBag(s, bag)) {
      presses[h] = null
      return
    }
    use(h, '清废袋' + p.waste)
    if (!p.waste) presses[h] = null
    else {
      p.waste--
      p.wait = 0.32
    }
    return
  }
  if (p.row) {
    const pad = poundPass(
      s,
      h,
      p,
      crossedCups(p, ray, id),
      rimInReach,
      rodAim(h),
    )
    if (pad != null) use(h, pad, true)
    return
  }
  if (
    (p.tool === '五连杯' || p.tool === '瓜盆' || p.tool === '标签') &&
    s.hands[h]?.tool === p.tool
  ) {
    for (const i of crossedCups(p, ray, id)) {
      const item = s.hands[h],
        cup = s.slots[i]
      if (!item?.count) break
      const other = presses[1 - h]
      const queued = net && other?.tool === '五连杯' && other.seen.has(i)
      if (p.seen.has(i)) continue
      if (p.melonPass && !fruitTicket(s, cup)) continue
      if (p.tool === '五连杯') {
        if (cup) continue
      } else if (!cup) {
        if (!queued) continue
      } else if (p.tool === '标签' ? cup.label : cup.fruit || cup.lid) continue
      p.seen.add(i)
      use(h, i)
    }
    return
  }
  if (p.tool === '端珠盒' && s.hands[h]?.tool === p.tool) {
    // Let the previous landing reach the feedback pass before starting another.
    const pad = pearlPass(
      s,
      h,
      p,
      crossedCups(p, ray, id),
      rimInReach,
      !!activeScoop || net?.scoopPending(),
    )
    if (pad != null) {
      use(h, pad)
    }
    return
  }
  if (p.tool === '定量奶壶' && s.hands[h]?.tool === p.tool) {
    const jug = s.hands[h]
    if (
      id === '鲜奶' &&
      p.start === id &&
      p.wait <= 0 &&
      jug.count < 3 &&
      !jug.used &&
      !s.clean.hands[h] &&
      !(s.outlets?.milk > s.time) &&
      (jug.batch == null || jug.batch === (s.kitchen.milkBatch ?? 0)) &&
      (!p.fillByLabel || jug.count < meterLimit(s, jug)) &&
      s.kitchen.milk &&
      s.time < s.kitchen.milkUntil &&
      !(jug.until <= s.time)
    ) {
      use(h, id)
      p.wait = 0.24
    }
    if (jug.count && p.start !== '鲜奶') {
      for (const pad of crossedCups(p, ray, id)) {
        const c = s.slots[pad]
        if (!jug.count || !c || c.milk || c.lid || p.seen.has(pad)) continue
        if (p.milkPass && !milkTicket(s, c)) continue
        p.seen.add(pad)
        use(h, pad)
      }
    }
    return
  }
  if (p.start === '排茶') {
    if (
      id !== '排茶' ||
      !s.tea ||
      p.deadline !== s.teaDate ||
      p.feedSequence !== s.feedSequence
    ) {
      presses[h] = null
      return
    }
    if (p.wait > 0) return
    if (net) {
      if (last - lastSent[h] >= 80) {
        net.send({ id, h })
        lastSent[h] = last
      }
    } else {
      visitStation(s, 0, id)
      msg = act(s, id, h, dt)
      until = last + 300
    }
    return
  }
  if (
    p.start === '珍珠盒' &&
    id === p.start &&
    !s.hands[h] &&
    !s.clean.hands[h] &&
    p.wait <= 0 &&
    !transferBlock(s)
  ) {
    use(h, id)
    p.wait = ladleTime
  }
  if (p.start === '珍珠锅' && id === '珍珠锅' && !s.hands[h]) {
    if (
      !s.stirrer &&
      ((s.kitchen.pot.stage === 'boiling' && s.kitchen.pot.stirs < 3) ||
        s.kitchen.pot.stage === 'coating') &&
      p.wait <= 0
    ) {
      use(h, id)
      p.wait = 0.24
    }
    return
  }
  if (p.tool === '拖把' && s.hands[h]?.tool === '拖把') {
    if (
      id === '地面积茶' &&
      s.clean.floorTea &&
      p.wait <= 0 &&
      s.hands[h].ml < mopCapacity
    ) {
      use(h, id)
      p.wait = 0.23
    }
    return
  }
  if (p.tool === '抹布' && s.hands[h]?.tool === '抹布') {
    if (
      residue(s, id) &&
      p.wait <= 0 &&
      s.clean.cloth < 12 &&
      !(id === '切瓜' && s.prep.board)
    ) {
      use(h, id)
      p.wait = 0.135
    }
    return
  }
  if (p.start === '切柠檬' && id === p.start && !s.hands[h]) {
    if (p.wait <= 0 && !s.citrus?.motor && s.citrus?.fruit && !staleCitrus(s, s.citrus.fruit)) {
      use(h, '续切柠檬')
      p.wait = slicePeriod
    }
    return
  }
  if (p.start === '切瓜' && id === '切瓜' && s.prep.board && !s.hands[h]) {
    if (
      p.finished !== s.prep.finished ||
      s.prep.cutter?.on ||
      cutBlocked(s, s.time) ||
      s.clean.hands[h]
    ) {
      p.start = null
      return
    }
    if (p.wait <= 0 && s.time - s.prep.lastCut >= chopInterval - 1e-8) {
      use(h, id, false, p.melonPress ? 'cut' : undefined)
      p.wait = chopInterval
      // A network stroke is applied by the host after this frame.
      if (!net && (!s.prep.board || s.prep.lastCut !== s.time)) p.start = null
    }
    return
  }
  if (finishingTools.has(p.tool) && s.hands[h]?.tool === p.tool) {
    for (const pad of crossedCups(p, ray, id)) {
      const cup = s.slots[pad]
      if (!cup || p.seen.has(pad)) continue
      if (p.tool === '打包袋') {
        // WebSocket preserves the order of the two hands. Follow our own
        // cap on this exact occupant even before the next snapshot. The
        // server still checks the lid, label, bag and pad revision.
        const caps = presses[1 - h]
        const following =
          net &&
          caps?.tool === '杯盖' &&
          caps.sentPads.get(pad) === s.revisions[pad]
        if ((!cup.lid && !following) || !cup.label) continue
      } else if (p.tool === '冰斗') {
        if (cup.lid || enoughIce(cup) || !s.hands[h].count) continue
        if (p.icePass && (!iceTicket(s, cup) || !cup.label.ice)) continue
      } else if (
        waitForIce(h, pad, cup) ||
        !cup.tea ||
        cup.lid ||
        (pad === 1 && s.open)
      )
        continue
      p.seen.add(pad)
      if (p.sentPads) p.sentPads.set(pad, s.revisions[pad])
      use(h, pad)
      if (s.hands[h]?.tool !== p.tool) break
    }
    return
  }
  if (p.tool && s.hands[h]?.tool === p.tool && typeof id === 'number') {
    const cup = s.slots[id]
    if (p.tool === '捣棒') {
      if (
        (s.clean.rod && s.time >= s.clean.rodUntil) ||
        p.wait > 0 ||
        !strikeMore(cup, rodAim(h) ? '捶皮' : id)
      )
        return
    } else if (p.seen.has(id) || cup) return
    p.seen.add(id)
  } else if (
    (s.clean.rod && s.time >= s.clean.rodUntil) ||
    (id !== '暴锤' && id !== '捶皮') ||
    p.start !== id ||
    p.wait > 0 ||
    !strikeMore(s.hands[h], id)
  )
    return
  const pounding = p.tool === '捣棒' || p.start === '暴锤' || p.start === '捶皮'
  use(h, id, pounding)
  // Carry sub-frame overshoot only while working on the same cup.
  p.wait = 0.24 + (pounding && p.lastPad === id ? Math.max(-dt, p.wait) : 0)
  p.lastPad = id
}
oncontextmenu = (e) => e.preventDefault()
let twin = null
function stopPourHand(h) {
  if (!twin?.active[h]) return
  twin.active[h] = false
  tilted[h] = null
  net?.flush(h)
}
function stopTwin() {
  if (!twin) return
  twin = null
  pourContact.fill(null)
  net?.flush(0)
  net?.flush(1)
}
function enterShop() {
  if (running || graphicsState !== 'ready' || document.hidden ||
      document.querySelector('#school').open || (net && !net.ready)) return
  // A retry is a new request. Do not leave the previous rejection visible
  // while the browser asks for permission or completes the lock.
  document.querySelector('#entryError').hidden = true
  clearTimeout(lockWatchdog)
  lockWatchdog = undefined
  const attempt = ++lockAttempt
  audio ??= new AudioContext()
  if (freeLook.checked) {
    unlocked = true
    changeShift(true)
    return
  }
  try {
    const request = r.domElement.requestPointerLock()
    if (request && typeof request.then === 'function') {
      request.catch(() => {
        if (attempt === lockAttempt) lockFailed()
      })
    }
    // Either API shape can remain unresolved while a browser prompt is
    // unanswered. Show actionable guidance without calling it a failure.
    lockWatchdog = setTimeout(() => {
      lockWatchdog = undefined
      if (attempt !== lockAttempt || graphicsState !== 'ready' || running || freeLook.checked || document.pointerLockElement) return
      entryError('浏览器仍未确认鼠标锁定。若授权窗口还开着，请先处理它；也可勾选「免锁鼠标」再进店。')
    }, 5000)
  } catch {
    if (attempt === lockAttempt) lockFailed()
  }
}
document.querySelector('#start').onclick = enterShop
onmousedown = (e) => {
  if (keyboardHands[e.button / 2]) return
  pressHand(e)
}
function pressHand(e) {
  if (graphicsState !== 'ready' || document.hidden) return
  coach.clearSight()
  lookTurn = null
  if (running && e.button === 1) {
    e.preventDefault()
    if (unlocked) drag = [e.clientX, e.clientY]
    else keys.middle = true
    return
  }
  stopTwin()
  if (!running) {
    if (e.button === 0 && (!e.target || e.target === r.domElement || e.target === intro))
      enterShop()
    return
  }
  if (s.phase === 'closed' || keys.KeyB) return
  if (e.button === 0 || e.button === 2) {
    keys.KeyZ = keys.KeyX = false
    const h = e.button / 2,
      id = aim(h)
    if (sweeping() && typeof id === 'number') return
    returnSpot =
      typeof id === 'number' && s.slots[id] && !s.hands[h]
        ? { h, id, from: ray.ray.clone() }
        : null
    if (id === '切柠檬' && finePour() && !s.hands[h]) {
      use(h, motorIntent(s, h))
      return
    }
    presses[h] = {
      start: id,
      melonTarget:
        !s.hands[h] && !s.moving && !carrying(s)
          ? id === '洗瓜' && s.prep.sink?.remaining === 0
            ? '切瓜'
            : ['取瓜', '取小瓜', '存瓜'].includes(id)
              ? '洗瓜'
              : null
          : null,
      lastPad: id,
      finished: s.prep.finished,
      tool: s.hands[h]?.tool,
      seen: new Set(
        s.hands[h]?.tool === '打包袋' && (!s.slots[id] || s.slots[id].lid)
          ? [id]
          : [],
      ),
      wait: 0.24,
    }
    if (Object.hasOwn(strawStations, id)) {
      presses[h].straw = beginStraws(s, id, h)
      presses[h].wait = emptyMagazine(s, id) ? 0.52 : 0.32
      use(h, id)
      return
    }
    // Latch the gesture before the first cup. Aiming just outside the
    // row must not silently turn a ticketed sweep into a manual pour.
    // Named stations still receive their own click (e.g. Shift refill).
    const press = presses[h]
    const mate = presses[1 - h]
    const atRow = id == null || Number.isInteger(id)
    const shift = finePour()
    if (net && ['杯盖', '冰斗'].includes(press.tool))
      press.sentPads = new Map()
    if (press.tool === '定量奶壶' && id === '鲜奶' && shift) press.fillByLabel = true
    if (press.tool === '杯盖' && shift) press.lidPass = true
    if (press.tool === '端珠盒') {
      press.pending = new Map()
      if (shift) press.byLabel = true
    }
    const passKey = {
      定量奶壶: 'milkPass',
      冰斗: 'icePass',
      瓜盆: 'melonPass',
    }[press.tool]
    if (
      passKey &&
      (shift || mate?.milkPass || mate?.icePass || mate?.melonPass ||
        (press.tool === '冰斗' && mate?.lidPass))
    ) press[passKey] = true
    if (press.tool === '捣棒' && shift) press.row = new Map()
    if (press.row || (atRow && (press.byLabel || (passKey && press[passKey])))) {
      press.previous = ray.ray.clone()
      press.wait = 0
      if (atRow) {
        repeat(h, id, 0)
        return
      }
    }
    if (
      finishingTools.has(presses[h].tool) ||
      ['定量奶壶', '五连杯', '瓜盆', '标签', '端珠盒'].includes(presses[h].tool)
    )
      presses[h].previous = ray.ray.clone()
    if (
      (['定量奶壶', '端珠盒'].includes(presses[h].tool) ||
        (presses[h].tool === '五连杯' && !s.slots[id]) ||
        (['标签', '瓜盆'].includes(presses[h].tool) &&
          (s.slots[id] || presses[1 - h]?.tool === '五连杯'))) &&
      typeof id === 'number'
    )
      presses[h].seen.add(id)
    if (
      presses[h].tool === '杯盖' &&
      typeof id === 'number' &&
      waitForIce(h, id, s.slots[id])
    )
      return
    if (
      presses[h].tool === '标签' &&
      typeof id === 'number' &&
      !s.slots[id] &&
      presses[1 - h]?.tool !== '五连杯'
    )
      return
    // The bag may touch first. Wait for the other button instead of
    // asking the server to pack an open cup or sending two bag actions.
    if (
      presses[h].tool === '打包袋' &&
      s.hands[1 - h]?.tool === '杯盖' &&
      typeof id === 'number' &&
      s.slots[id] &&
      !s.slots[id].lid
    ) {
      if (
        net &&
        presses[1 - h]?.tool === '杯盖' &&
        presses[1 - h].sentPads.get(id) === s.revisions[id]
      ) {
        presses[h].seen.add(id)
        use(h, id)
      } else {
        msg = '先扣盖 · 双键按住一起扫'
        until = last + 850
      }
      return
    }
    if (
      net &&
      presses[h].sentPads &&
      typeof id === 'number' &&
      s.slots[id] &&
      (presses[h].tool === '冰斗' || s.slots[id].tea) &&
      !s.slots[id].lid
    ) {
      presses[h].sentPads.set(id, s.revisions[id])
      presses[h].seen.add(id)
    }
    if (id === '倒掉' && ruinedBag(s, s.hands[h])) {
      const count = s.hands[h].cups.length
      presses[h].waste = count - 1
      presses[h].wait = 0.36
      use(h, '清废袋' + count)
      return
    }
    if (id === '排茶') {
      presses[h].deadline = s.teaDate
      presses[h].feedSequence = s.feedSequence
    } else if (presses[h].melonTarget) {
      presses[h].melonPress = ++melonSequence
      use(h, id, false, 'pick')
    } else use(h, id)
    // The other button may already be down on this pad. Commit
    // its contact now, before the next frame can strafe off the pad.
    const other = presses[1 - h]
    if (
      typeof id === 'number' &&
      presses[h]?.tool === '杯盖' &&
      (net ? presses[h].sentPads.has(id) : s.slots[id]?.lid) &&
      other?.tool === '打包袋' &&
      !other.seen.has(id) &&
      s.hands[1 - h]?.tool === '打包袋' &&
      s.slots[id]?.label
    ) {
      other.seen.add(id)
      use(1 - h, id)
    }
    if (
      typeof id === 'number' &&
      presses[h]?.tool === '五连杯' &&
      presses[h].seen.has(id) &&
      ['标签', '瓜盆'].includes(other?.tool) &&
      !other.seen.has(id) &&
      s.hands[1 - h]?.tool === other.tool &&
      (net || s.slots[id])
    ) {
      other.seen.add(id)
      use(1 - h, id)
    }
  }
}
onmouseup = (e) => {
  if (keyboardHands[e?.button / 2]) return
  releaseHand(e)
}
function releaseHand(e) {
  if (e?.button === 1) {
    drag = null
    keys.middle = false
    return
  }
  if (guidedSweep()) {
    coach.clearSight()
    lookTurn = null
  }
  if (e?.button === 0 || e?.button === 2) presses[e.button / 2] = null
  else presses.fill(null)
}
function releaseControls() {
  letGoTap()
  drag = null
  arrowAge = 0
  keyboardHands.fill(false)
  lookTurn = null
  stopTwin()
  returnSpot = null
  pourContact.fill(null)
  walkingFor = 0
  carryTurn = 0
  tilted.fill(null)
  presses.fill(null)
  shiftSweep.previous = null
  for (const k in keys) keys[k] = false
}
function changeShift(active) {
  requestShopFrame()
  releaseControls()
  resolution.reset(r.getPixelRatio())
  running = active
  if (!running) unlocked = false
  if (running) document.querySelector('#entryError')?.setAttribute('hidden', '')
  if (!running) {
    if (!net) breakWalk(s, 0)
    dockSound?.stop()
    tapSound?.stop()
    weather.silence()
    hearBoiler(null)
    travel.clear()
    peerTravel?.clear()
    const mixed =
      s.hands.some((c) => c?.tool === '定量奶壶') &&
      s.hands.some((c) => c?.tool === '冰斗')
    suggestLesson(s.phase === 'closed' ? null : mixed ? '奶冰双扫' : aim())
    coach.pause(false)
    practice?.recap()
    save()
  } else {
    last = performance.now()
    persist?.clear()
  }
  net?.play(running)
  intro.style.display = running ? 'none' : 'grid'
}
let lookTurn
let carryTurn = 0
// Escape, switching tabs and losing the renderer must all release the same
// holds. Do not wait for the asynchronous pointerlockchange before saving.
function interruptShift() {
  if (running) changeShift(false)
  if (document.pointerLockElement) document.exitPointerLock()
}
// Keep the release paired with the original press across the canvas edge.
r.domElement.addEventListener('pointerdown', e => {
  if (unlocked && e.pointerType === 'mouse' && r.domElement.setPointerCapture)
    r.domElement.setPointerCapture(e.pointerId)
})
r.domElement.addEventListener('pointercancel', () => {
  if (unlocked) releaseControls()
})
window.addEventListener('blur', () => {
  if (unlocked) interruptShift()
})
document.onpointerlockchange = () => {
  clearTimeout(lockWatchdog)
  lockWatchdog = undefined
  // A request cannot be cancelled while the browser is showing permission
  // UI. Respect a free-look choice made before that request completed.
  if (freeLook.checked && document.pointerLockElement === r.domElement) {
    unlocked = true
    document.exitPointerLock()
    return
  }
  if (unlocked && !document.pointerLockElement) return
  unlocked = false
  if (graphicsState !== 'ready' || document.hidden) return interruptShift()
  const active = document.pointerLockElement === r.domElement
  if (active !== running) changeShift(active)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) interruptShift()
  else requestShopFrame()
})
r.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  graphicsState = 'lost'
  interruptShift()
  const start = document.querySelector('#start')
  if (start) start.hidden = true
  entryError(
    net
      ? '画面中断，你已休息。搭档还在上工时门店继续营业。等待画面恢复，或刷新页面重连。'
      : '画面中断，门店已暂停。正在等浏览器恢复画面。若一直没恢复，请先导出存档再刷新。',
  )
})
r.domElement.addEventListener('webglcontextrestored', () => {
  // Three has already rebuilt its context. Wait for a complete draw
  // before allowing another shift to start.
  resize()
  if (r.getContext().isContextLost()) return
  graphicsState = 'restoring'
})
function finishRecovery() {
  graphicsState = 'ready'
  last = performance.now()
  const start = document.querySelector('#start')
  if (start) start.hidden = false
  entryError(
    net
      ? '画面已恢复。点击重新上工，先看搭档手里的单。'
      : '画面已恢复，点击回店继续。',
  )
}
function aimMotion(dx, dy) {
  if (dx || dy) lookTurn = null
  if (running && s.phase !== 'closed' && !keys.KeyB) {
    if (carrying(s) || s.moving) {
      if (carryTurn * dx > 0) carryTurn = 0
      carryTurn -= (dx * 0.002) / cam.zoom
    } else cam.rotation.y -= (dx * 0.002) / cam.zoom
    cam.rotation.x = T.MathUtils.clamp(
      cam.rotation.x - (dy * 0.002) / cam.zoom,
      -1.45,
      1.4,
    )
  }
}
onmousemove = (e) => {
  if (!unlocked) return aimMotion(e.movementX, e.movementY)
  if (!drag) return
  if (!(e.buttons & 4)) {
    drag = null
    return
  }
  const [x, y] = drag
  drag = [e.clientX, e.clientY]
  aimMotion(e.clientX - x, e.clientY - y)
}
function arrowLook(dt) {
  const dx = +!!keys.ArrowRight - !!keys.ArrowLeft
  const dy = +!!keys.ArrowDown - !!keys.ArrowUp
  if (!running || keys.KeyB || s.phase === 'closed' || !(dx || dy)) {
    arrowAge = 0
    return
  }
  // Integrate the speed ramp so a low frame rate doesn't change turn speed.
  const distance = t => 210 * t + 540 * Math.max(0, t - 0.12) +
    560 * Math.max(0, t - 0.35)
  const pixels = (distance(arrowAge + dt) - distance(arrowAge)) / Math.hypot(dx, dy)
  arrowAge += dt
  aimMotion(dx * pixels, dy * pixels)
}
window.addEventListener('wheel', (event) => {
  if (running && (s.phase === 'closed' || keys.KeyB))
    document.querySelector('#balance').scrollTop += event.deltaY
  else if (!recipes.hidden) recipes.scrollTop += event.deltaY
  else if (keys.Tab) receipt.scrollTop += event.deltaY
  else if (running && s.moving && (event.deltaY || event.deltaX)) {
    const id = aim()
    if (!Object.hasOwn(spots, id)) return
    const slide = Math.sign(event.deltaY || event.deltaX)
    const foreAft = !!(event.shiftKey || finePour())
    if (net) return net.send({ id, h: 0, move: true, slide, foreAft })
    msg = moveStation(s, id, slide, foreAft)
    until = last + 1100
    arrange()
    save()
  } else if (running && !keys.KeyB && aim() === '选签夹')
    printer.turn(s, event.deltaY)
  else if (running && !keys.KeyB && event.deltaY) {
    const h = s.hands.findIndex((c) => c?.tool === '配方册')
    const role = hiringRole(aim())
    if (role && h < 0 && !s[role]) {
      slips.turn(s, role, event.deltaY)
      return
    }
    if (s.maker && aim() === iceKey) {
      const free = s.hands.indexOf(null)
      if (free < 0) {
        msg = '腾一只手调出冰量'
        until = last + 1000
        return
      }
      use(
        free,
        '制冰' + (event.deltaY < 0 ? '加' : '减') + (finePour() ? '十' : '一'),
      )
      if (!net) save()
      return
    }
    const clip = clipFor(aim())
    if (h >= 0) use(h, event.deltaY < 0 ? '配方上一页' : '配方下一页')
    else if (clip && dock(s) === clip) {
      const free = s.hands.indexOf(null)
      if (free >= 0) use(free, (event.deltaY < 0 ? '回' : '翻') + clip)
    }
  }
})
// One sight correction per keypress. Only repeat() may actually dose a cup.
function nextSignedPad(i) {
  if (!Number.isInteger(i) || i < 3 || i > 12 || !presses.some(Boolean)) return
  const ice = presses.some(p => p?.icePass)
  const from = s.slots[i]
  if (!from || !sweepTicket(s, { ...from, lid: false })) return
  const seen = pad => presses.some(p => p?.seen?.has(pad))
  if (!seen(i)) return
  const end = i < 8 ? 7 : 12
  const j = i === end || (i !== end - 4 && seen(i + 1)) ? i - 1 : i + 1
  const to = s.slots[j]
  if (seen(j) || to?.label?.id !== from.label.id || !baseTicket(s, to) ||
      locked(s, j) || s.shaker?.jobs?.[j] || !rimInReach(j)) return
  let work = false
  for (const [h, p] of presses.entries()) {
    if (!p) continue
    const item = s.hands[h]
    if (!item || item.tool !== p.tool || s.clean.hands[h]) return
    if (p.icePass) {
      if (!iceTicket(s, to) || (from.label.ice && !enoughIce(from))) return
      const need = iceNeeded(to.label) - Number(to.ice || 0)
      if (need > item.count) return
      if (need > 0) work = true
    } else if (p.milkPass) {
      if (recipe(from.label).milk && !from.milk) return
      if (!recipe(to.label).milk) continue
      if (!item.count || !milkTicket(s, to)) return
      work = true
    } else if (p.tool === '杯盖' && (p.lidPass || ice)) {
      const filled = ice ? { ...to, ice: iceNeeded(to.label) } : to
      if (!item.count || !from.lid || !lidTicket(s, filled)) return
      work = true
    } else return
  }
  if (work) return j
}
function signedTurn(i) {
  const j = nextSignedPad(i)
  if (j == null) return
  const face = targets.find(m => m.layers.isEnabled(1) && m.userData.id === j)
  const turn = glance(cam, face, probe, targetOn)
  if (!turn) return
  const grips = presses.slice()
  const occupant = k => net ? s.revisions[k] : s.slots[k]
  const a = occupant(i), b = occupant(j)
  const ticket = baseTicket(s, s.slots[j])
  const origin = sweepTicket(s, { label: s.slots[i].label })
  return dt => grips.some((p,h) => presses[h] !== p) ||
    occupant(i) !== a || occupant(j) !== b ||
    origin !== sweepTicket(s, { label: s.slots[i]?.label }) ||
    ticket !== baseTicket(s, s.slots[j]) || nextSignedPad(i) !== j || turn(dt)
}
function signedHint(id) {
  const j = nextSignedPad(id)
  return j == null ? '' : '按住不松 · T 瞄' + (j > id ? '右' : '左') + '邻杯 #' + s.slots[j].label.n + '\n'
}
function guidedSweep() {
  if (sweepingLabels()) return presses
  const h = presses.findIndex((p) => p?.melonPass)
  if (
    h >= 0 &&
    !presses[1 - h] &&
    s.hands[h]?.tool === '瓜盆' &&
    s.hands[h].count &&
    !s.hands[1 - h]
  )
    return [presses[h]]
  return null
}
function sweepingLabels() {
  return (
    presses.every((p, h) => p && p.tool === s.hands[h]?.tool) &&
    presses.some((p) => p.tool === '五连杯') &&
    presses.some((p) => p.tool === '标签')
  )
}
function canOrient() {
  return (
    canLook() &&
    !sweeping() &&
    !presses.some(Boolean) &&
    !keys.KeyA &&
    !keys.KeyD &&
    !keys.KeyW &&
    !keys.KeyS &&
    !s.hands.some((c) => c?.dose)
  )
}
function canLook(signed = false) {
  return (
    !s.moving &&
    !carrying(s) &&
    (signed || !presses.some(Boolean) || guidedSweep()) &&
    !twin &&
    !keys.KeyZ &&
    !keys.KeyX &&
    !keys.KeyE &&
    !keys.KeyQ
  )
}
onkeydown = (e) => {
  if (unlocked && e.code === 'Escape') {
    e.preventDefault?.()
    return interruptShift()
  }
  if (running && !keys.KeyB && s.phase !== 'closed' && !e.ctrlKey && !e.altKey && !e.metaKey) {
    if (e.code === 'Comma' || e.code === 'Period') {
      e.preventDefault?.()
      const h = +(e.code === 'Period')
      if (!e.repeat && !keyboardHands[h] && !presses[h]) {
        keyboardHands[h] = true
        pressHand({ button: h * 2 })
      }
      return
    }
    if (e.code.startsWith('Arrow')) {
      e.preventDefault?.()
      if (!e.repeat) {
        keys[e.code] = true
        arrowAge = 0
        // Keep short taps effective even between two rendered frames.
        aimMotion(4 * (+!!keys.ArrowRight - !!keys.ArrowLeft),
          4 * (+!!keys.ArrowDown - !!keys.ArrowUp))
      }
      return
    }
  }
  // Auto-repeat after a shift or a camera correction isn't a fresh gesture.
  if (e.repeat && !keys[e.code] && /^(Key[WASDQEZX]|Space)$/.test(e.code)) return
  if (graphicsState !== 'ready' || document.hidden) return
  if (holdingTap && !e.repeat && /^Shift(Left|Right)$/.test(e.code)) {
    if (net) net.send({ tapFine: true })
    else easeTap(s, 0)
  }
  if (holdingTap && /^(Key[WASDQEZXFYU]|Comma|Period)$/.test(e.code)) letGoTap()
  if (running && practice?.repeat && e.code === 'Backspace' &&
      !e.ctrlKey && !e.altKey && !e.metaKey && !keys.KeyB && !keys.Tab && !keys.KeyR) {
    e.preventDefault?.()
    if (e.repeat) return
    const receipt = practice.repeat()
    if (receipt) {
      releaseControls()
      coach.clearSight()
      tapSound?.stop()
      travel.clear()
      heardStop = s.valveStop?.seq
      const pos = stance(s)
      if (pos) {
        cam.position.set(pos.x, 1.57, pos.z)
        cam.rotation.set(pos.pitch, pos.yaw, 0, 'YXZ')
      }
      cam.zoom = 1
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
    }
    msg = receipt || (s.open ? '先关阀，再按退格键' : '只练接茶可原位再练 · Esc 可从原处重练')
    until = last + 1750
    return
  }
  if (running && e.code === 'KeyK' && !e.ctrlKey && !e.metaKey && !e.altKey &&
      s.phase !== 'closed' && !keys.KeyB && !keys.KeyR && !keys.Tab) {
    e.preventDefault?.()
    if (!e.repeat) {
      const cue = lessonCue(s, coach.lessonStep(), aim())
      interruptShift()
      quickLesson(cue)
    }
    return
  }
  if (running && s.phase === 'closed' && callPanel.select(e.code)) return
  if (
    running &&
    keys.Tab &&
    !keys.KeyB &&
    s.phase !== 'closed' &&
    /^(Digit|Numpad)[0-5]$/.test(e.code)
  ) {
    if (!e.repeat && finder.choose(s, Number(e.code.at(-1)))) receipt.scrollTop = 0
    return
  }
  if (running && e.code === 'Home' && !keys.KeyB && s.phase !== 'closed') {
    e.preventDefault?.()
    if (!e.repeat && !keys.Tab && !keys.KeyR && canLook() && !presses.some(Boolean))
      lookTurn = faceCounter(cam)
    return
  }
  if (e.code === 'KeyT' && !keys.KeyB && s.phase !== 'closed') {
    if (!e.repeat && running && !keys.Tab && !keys.KeyR && !lookTurn &&
        presses.some(Boolean) && canLook(true)) {
      lookTurn = signedTurn(aim())
      if (lookTurn) return
    }
    if (
      !e.repeat &&
      running &&
      !keys.KeyB &&
      !keys.Tab &&
      !keys.KeyR &&
      canLook() &&
      !lookTurn &&
      (coach.sight() || (coach.bearing() && canOrient()))
    ) {
      if (!coach.sight()) {
        lookTurn = orient(cam, coach.bearing())
        return
      }
      lookTurn = glance(cam, coach.sight(), probe, targetOn)
      if (!lookTurn) lookTurn = glance(cam, coach.clearFace(), probe, targetOn)
      if (!lookTurn) {
        msg = '工位被挡住了，往旁边挪一步'
        until = last + 1100
      }
    }
    return
  }
  if (!e.repeat) lookTurn = null
  if (e.code === 'KeyL' || e.code === 'KeyI') {
    if (running && !e.repeat) keys[e.code] = true
    return
  }
  if (twin && (e.code === 'KeyQ' || e.code === 'KeyE')) {
    if (!e.repeat) stopPourHand(e.code === 'KeyQ' ? 0 : 1)
    return
  }
  if (!e.repeat && !e.code.startsWith('Shift')) stopTwin()
  if (
    net &&
    running &&
    !keys.KeyB &&
    !e.repeat &&
    ['KeyY', 'KeyU'].includes(e.code)
  ) {
    if (e.code === 'KeyY' && (e.shiftKey || finePour())) {
      net.send({id:'离线接班', h:0})
      return
    }
    net.send({
      id: '递接',
      h: Number(e.code === 'KeyU'),
      accept: s.offer && !s.offer.mine ? s.offer.seq : null,
    })
    return
  }
  if (running && !keys.KeyB && s.phase !== 'closed' && e.code === 'KeyG') {
    if (!e.repeat) use(0, e.shiftKey || finePour() ? '喊常清' : '喊清运')
    return
  }
  if (e.code === 'KeyV' && !e.repeat) {
    if (adaptive.checked) {
      adaptive.checked = false
      preference('teaAdaptive', 'off')
      lowResolution = r.getPixelRatio() > 0.75
    } else lowResolution = !lowResolution
    preference('teaQuality', lowResolution ? 'low' : 'normal')
    applyQuality()
    msg = '画质 · ' + document.querySelector('#quality').textContent
    until = last + 1400
    return
  }
  if (
    running &&
    !keys.KeyB &&
    s.phase !== 'closed' &&
    (e.code === 'KeyQ' || e.code === 'KeyE')
  ) {
    // A pickup changes the hand's tool. OS key repeat must not rebind the
    // same press to shaking a drink or pouring it into another container.
    if (e.repeat) return
    const h = e.code === 'KeyQ' ? 0 : 1
    if (s.hands[h]?.tool === '捣棒') {
      presses[h] = null
      use(h, rodAim(h) ? '捣棒中心' : '捣棒沿壁')
      return
    }
    if (s.hands[h]?.tool === '配方册') {
      use(h, e.shiftKey ? '配方上一页' : '配方下一页')
      return
    }
    const other = s.hands[1 - h]
    const cup = s.hands[h]
    keyGrip[e.code + 'Rod'] = null
    if (other?.tool === '捣棒' && (cup?.fruit || cup?.lemon) && !cup.lid) {
      presses.fill(null)
      const edge = rodAim(1 - h)
      keyGrip[e.code + 'Rod'] = { grip: heldIdentity(s, 1 - h), edge, last: s.time }
      if (strikeMore(cup, edge ? '捶皮' : '暴锤')) {
        const blocked = gripStrikeBlock(s, h)
        use(h, edge ? '手中捶皮' : '手中捣果')
        if (blocked) return
      }
    }
    if (!s.hands[h]) {
      if (keys.KeyI && !keys.KeyB && !keys.KeyR && !keys.Tab && other?.label && !other.tool) {
        presses.fill(null)
        use(h, peelId(other.label))
        return
      }
      const target = showBag.select(s, aim(), ray)
      if (target) {
        presses.fill(null)
        use(h, target.action)
        return
      }
    }
    if (
      s.hands[h]?.tool === '冰斗' &&
      other &&
      (!other.tool || other.tool === '冰桶')
    ) {
      // A bucket top-up keeps the held pass, including its ticket filter
      // and the pads it already visited. Pouring into a hand ends the pass.
      if (other.tool && presses[h]?.tool === '冰斗') presses[1 - h] = null
      else presses.fill(null)
      use(h, other.tool ? '桶内装冰' : '手中加冰')
      return
    }
    if (s.hands[h]?.tool === '标签') {
      presses.fill(null)
      use(h, '手中贴签')
      return
    }
    if (s.hands[h]?.tool === '瓜盆') {
      presses.fill(null)
      use(h, '手中加瓜')
      return
    }
    if (s.hands[h]?.tool === '打包袋') {
      presses.fill(null)
      use(h, '袋内取放')
      return
    }
  }
  if (running && s.phase !== 'closed' && e.code === 'KeyC' && !e.repeat)
    coach.closing()
  if (running && !keys.KeyB && s.phase !== 'closed' && e.code === 'Space') {
    e.preventDefault?.()
    if (e.repeat) return
    const target = aim()
    if (target === '茶阀' && !s.auto) {
      if (s.open || holdingTap) return
      const h = s.hands.findIndex((c) => !c)
      if (h < 0 || presses.some(Boolean) || ['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyZ','KeyX'].some((k) => keys[k])) {
        msg = '站稳，腾一只手按住红阀'
        until = last + 1000
        return
      }
      holdingTap = true
      use(h, target, false, undefined, true)
      return
    }
    if (target === '倒掉') {
      presses.fill(null)
      use(0, '双杯回收')
      return
    }
    if (target === '标签机' || target === '选签夹') {
      const command = target === '标签机' ? '卷' : printer.command()
      if (command) {
        presses.fill(null)
        use(0, '双贴' + command)
      } else {
        msg = '夹子上还没签'
        until = last + 1000
      }
      return
    }
    const bottles = bottlePairTarget(s, target)
    if (bottles) {
      presses.fill(null)
      use(0, bottles)
      return
    }
    if (target === '接红茶') {
      presses.fill(null)
      use(0, '双杯红茶')
      return
    }
    if (target === '鲜奶' || target === '读签头') {
      presses.fill(null)
      if (target === '鲜奶' && s.syrup.reader && s.hands.filter(Boolean).length === 1)
        use(s.hands[0] ? 0 : 1, '单杯奶糖')
      else if (target === '鲜奶' && (e.shiftKey || finePour())) use(0, '双杯奶糖')
      else use(0, target === '鲜奶' ? '双杯量奶' : '双杯读糖')
      return
    }
    if (target === '制冰机' || target === '装双口') {
      use(s.hands[0]?.dose || s.hands[0]?.atBlender ? 1 : 0, '双口出冰')
      return
    }
    if (target === '清洗站' || target === '洗手池') {
      use(0, '双手洗净')
      return
    }
    if (target === '取杯') {
      if (net?.drawing()) return
      use(0, finePour() && !s.twinCups ? '双列杯架' : '双抽杯')
      return
    }
    const pair =
      pourPairAt(s, target, cam.position) ??
      pairAt(s, target, cam.position, net?.drawing())
    if (!pair) {
      msg = '双手空着对准相邻两杯，或一手一杯对准两块空垫'
      until = last + 1350
      return
    }
    keys.KeyQ = keys.KeyE = keys.KeyZ = keys.KeyX = false
    presses.fill(null)
    if (pair.pouring) {
      pourContact.fill(null)
      pair.sources = [heldIdentity(s, 0), heldIdentity(s, 1)]
      twin = pair
    } else use(0, pair.id)
    return
  }
  if (running && !keys.KeyB && e.code === 'KeyN' && !e.repeat)
    coach.toggleStage(e.shiftKey)
  if (running && e.code === 'KeyJ' && !e.repeat) {
    if (e.shiftKey || finePour()) {
      msg = coach.toggleCleanup()
      until = last + 2100
    } else coach.toggleFruit()
  }
  if (running && e.code === 'KeyH' && !e.repeat) coach.toggle(e.shiftKey)
  if (running && !keys.KeyB && e.code === 'KeyF' && !e.repeat) {
    presses.fill(null)
    if (net) return net.send({ id: aim(), h: 0, move: true })
    breakWalk(s, 0)
    msg = moveStation(s, aim())
    until = last + 1350
    arrange()
    save()
    return
  }

  if (running && s.phase === 'closed' && e.code === 'Enter' && !e.repeat) {
    if (net) return net.send({ id: '次日', h: 0 })
    msg = act(s, '次日', 0)
    until = last + 1800
    page = 0
    weekly = false
    presses.fill(null)
    cam.position.set(0, 1.57, 1.54)
    cam.rotation.set(-0.43, 0, 0, 'YXZ')
    save()
    return
  }
  if (running && (s.phase === 'closed' || keys.KeyB)) {
    if (['PageUp', 'PageDown', 'Home', 'End'].includes(e.code)) {
      e.preventDefault()
      const receipt = document.querySelector('#balance')
      const footer = receipt.querySelector('footer')
      const pageHeight = Math.max(
        1,
        receipt.clientHeight - (footer?.offsetHeight ?? 0) - 32,
      )
      if (e.code === 'Home') receipt.scrollTop = 0
      else if (e.code === 'End') receipt.scrollTop = receipt.scrollHeight
      else receipt.scrollTop += e.code === 'PageDown' ? pageHeight : -pageHeight
      return
    }
    if (e.code === 'KeyT' && !e.repeat && s.history.length) {
      page = Math.max(0, page)
      weekly = !weekly
    }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') weekly = false
    if (s.phase !== 'closed' && (e.code === 'Digit0' || e.code === 'Numpad0')) {
      page = -2
      weekly = false
    }
    if (e.code === 'ArrowUp') page = -1
    if (e.code === 'ArrowDown') page = 0
    if (e.code === 'ArrowRight')
      page = Math.min(Math.max(0, s.history.length - 1), page + 1)
    if (e.code === 'ArrowLeft') page = Math.max(0, page - 1)
  }
  if (e.code === 'KeyB' && !e.repeat) {
    keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = keys.ArrowDown = false
    drag = null
    keys.KeyZ = keys.KeyX = false
    page = 0
    weekly = false
    presses.fill(null)
  }
  if (running && e.code === 'Tab') {
    e.preventDefault()
    if (!e.repeat) finder.display(s, true)
  }
  if (e.code === 'KeyZ' || e.code === 'KeyX') {
    if (!running || e.repeat || keys.KeyB || s.phase === 'closed') return
    presses.fill(null)
    keys.KeyZ = keys.KeyX = keys.KeyQ = keys.KeyE = false
    const h = e.code === 'KeyZ' ? 0 : 1
    if (s.hands[h]?.tool === '珍珠勺') {
      use(h, '手中落珠')
      return
    }
  }
  if (/^Key[QEZX]$/.test(e.code) && !e.repeat) {
    const h = Number(e.code === 'KeyE' || e.code === 'KeyX')
    keyGrip[e.code] = heldIdentity(s, h)
    if (e.code === 'KeyZ' || e.code === 'KeyX')
      keyGrip.receiver = heldIdentity(s, 1 - h)
  }
  if (!e.code.startsWith('Arrow')) keys[e.code] = true
}
let walkingFor = 0
onkeyup = (e) => {
  if (e.code === 'Comma' || e.code === 'Period') {
    const h = +(e.code === 'Period')
    if (keyboardHands[h]) releaseHand({ button: h * 2 })
    keyboardHands[h] = false
    return
  }
  if (/^Key[WASD]$/.test(e.code)) walkingFor = 0
  if (e.code === 'Space') {
    letGoTap()
    stopTwin()
  }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight')
    shiftSweep.previous = null
  keys[e.code] = false
  if (['KeyQ', 'KeyE', 'KeyZ', 'KeyX'].includes(e.code))
    net?.flush(e.code === 'KeyQ' || e.code === 'KeyZ' ? 0 : 1)
  if (e.code === 'KeyQ' || e.code === 'KeyE')
    pourContact[e.code === 'KeyQ' ? 0 : 1] = null
}
function save() {
  if (!persist) return
  rememberStance(s, cam)
  persist()
}
setInterval(save, 1000)
onpagehide = save
let feedSound
let dockBus,
  dockSound,
  tapSound,
  teaBus,
  teaChimeUntil = 0
let heardStop = s.valveStop?.seq
function valveSound() {
  const stop = s.valveStop
  if (!stop || heardStop === stop.seq) return
  heardStop = stop.seq
  if (!running || !audio || stop.day !== s.day || s.time - stop.at > 0.5) return
  teaCue(stop.ok, stop.ok ? 1040 : 330, stop.ok ? 1560 : 165)
}
function teaCue(ok, first, second) {
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    at = audio.currentTime
  osc.type = ok ? 'sine' : 'triangle'
  osc.frequency.setValueAtTime(first, at)
  osc.frequency.setValueAtTime(second, at + 0.085)
  gain.gain.setValueAtTime(0.065, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.32)
  teaBus ??= stationAudio(audio)
  teaChimeUntil = at + 0.33
  osc.connect(gain).connect(teaBus.input)
  osc.start(at)
  osc.stop(at + 0.33)
}
let last = performance.now()
let landingBus
function playLanding(cue) {
  if (!running || !audio) return
  let point = pads[cue.pad]
  if (!point) {
    const { x, z, yaw } = s.positions[cue.seat]
    const side = cue.hand ? 0.23 : -0.23
    point = [
      x + side * Math.cos(yaw) - 0.55 * Math.sin(yaw),
      z - side * Math.sin(yaw) - 0.55 * Math.cos(yaw),
    ]
  }
  landingBus ??= stationAudio(audio)
  landingBus.locate(cam, ...point)
  pearlSound(audio, landingBus.input, cue.missed)
}
const hearIce = iceListener(s, pads, cam)
const net = online
  ? connect(
      s,
      cam,
      () => {
        peerStation = s.moving && s.mover !== net.seat ? s.moving : null
        if (peerStation) s.moving = null
        arrange()
        requestShopFrame()
      },
      (text, event) => {
        if (running) showTransfer(event)
        msg = text
        until = last + 1400
      },
      playStrike,
      (h, c) => {
        if (running && audio) shakeSound(audio, h, c)
      },
      (event) => {
        if (!running) return
        peerDrops ??= wasteDrops(scene, round, peerBags, true, peerCups)
        peerDrops.start(event)
      },
      playLanding,
      (event) => {
        if (running) peerTravel.start(event)
      },
      interruptShift,
      releaseControls,
    )
  : null
const { suggestLesson, quickLesson } = training(online, enterShop)
// The offline shell can paint before its embedded module has finished
// creating the shop. Only expose live actions, including to keyboard users.
document.querySelector('#study').disabled = false
if (!online) {
  document.querySelector('#start').disabled = false
  document.querySelector('#trial').disabled = false
}
function frame(now) {
  frameQueued = false
  // A local fresh shop has no partner. The first host snapshot schedules
  // the first complete frame, even when the network trails scene setup.
  if (graphicsState === 'lost' || (net && !s.partner)) return
  const peer = net?.peer === '上工' ? s.positions[1 - net.seat] : null
  if (adaptive.checked && running && !document.hidden && s.phase !== 'closed' && graphicsState === 'ready') {
    const scale = resolution.sample(now)
    if (scale) applyQuality(scale)
  }
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  arrowLook(dt)
  // Keep the central ray and reach fixed. Leave the near cup rim in view
  // while aiming at the switch above it.
  const examining = running && !twin && s.phase !== 'closed' && keys.KeyI &&
    !keys.KeyB && !keys.KeyR && !keys.Tab && carryingCups(s, s.hands)
  const inspect =
    !examining && running && s.phase !== 'closed' && !keys.KeyB && (keys.middle || keys.KeyL)
  const zoom = T.MathUtils.clamp(cam.zoom + (inspect ? 4 : -4) * dt, 1, 1.55)
  if (cam.zoom !== zoom) {
    cam.zoom = zoom
    cam.updateProjectionMatrix()
  }
  const turn = carryTurn
  carryTurn = 0
  const flowing = tilted.filter(
    (i, h) =>
      Number.isInteger(i) &&
      (twin?.active[h] || keys[h ? 'KeyE' : 'KeyQ']) &&
      !keys.KeyB &&
      !blocked(s, h, i),
  )
  tilted.fill(null)
  if (running && s.phase !== 'closed') {
    if (lookTurn && (carrying(s) || s.moving || lookTurn(dt))) lookTurn = null
    const v = new T.Vector3(
      +!!keys.KeyD - !!keys.KeyA,
      0,
      +!!keys.KeyS - !!keys.KeyW,
    )
      .normalize()
      .applyAxisAngle(
        new T.Vector3(0, 1, 0),
        cam.rotation.y + (s.moving ? turn : 0),
      )
    if (keys.KeyB) v.set(0, 0, 0)
    // Short taps align the reticle. Only steer around coworkers on a
    // sustained walk, so a small correction cannot move us off the worktop.
    walkingFor = v.lengthSq() && !presses.some(Boolean) ? walkingFor + dt : 0
    const startX = cam.position.x,
      startZ = cam.position.z
    cam.position.addScaledVector(
      v,
      dt * (s.moving || carrying(s) ? 1.43 : 2.25),
    )
    keepInShop(cam.position)
    const beforePress = s.press?.count
    const runningPress = s.press?.stage
    const pose = { x: cam.position.x, z: cam.position.z, yaw: cam.rotation.y }
    const load = loadKind(s, s.moving)
    const start = { x: startX, z: startZ, yaw: cam.rotation.y }
    if (load && turn) {
      pose.yaw = pacedYaw(start, turn, 1.43 * dt, load)
      carryTurn = start.yaw + turn - pose.yaw
      if (carryTurn) {
        pose.x = start.x
        pose.z = start.z
      }
    }
    const rails = doseRails(s.hands, start)
    const reachable = doseStep(s.hands, start, pose, rails)
    if (reachable !== pose) {
      cam.position.x = pose.x = reachable.x
      cam.position.z = pose.z = reachable.z
      msg = '杯子还在出口下 · 收手就能走开'
      until = now + 200
    }
    if (peer || s.staff || s.prepper || load) {
      const otherLoad = loadKind(s.partner, peerStation)
      const space = staffSpace(s, peer, s.partner)
      const passingStaff = walkingFor >= staffPassDelay
      const canPass =
        (peer || passingStaff) &&
        !load &&
        !otherLoad &&
        !flowing.length &&
        !s.hands.some((c) => c?.dose)
      const next = canPass
        ? passStep(
            start,
            pose,
            peer,
            space,
            passingStaff ? [s.staff, s.prepper] : [],
          )
        : carryStep(start, pose, load, peer, space, otherLoad, rails)
      const target = load ? loadLimit(pose, load) : pose
      if (next.yaw !== pose.yaw) {
        carryTurn = 0
        msg = (s.moving ? '台角' : '箱沿') + '快碰到人了 · 退一步或往另一边转'
        until = now + 750
      } else if (Math.hypot(next.x - target.x, next.z - target.z) > 0.001) {
        msg = '过道有人 · 横移或退一步让路'
        until = now + 300
      }
      cam.rotation.y = pose.yaw = next.yaw
      cam.position.x = pose.x = next.x
      cam.position.z = pose.z = next.z
    }
    if (holdingTap) {
      // Keep looking down at the cup possible. Turning away lets go.
      const dx = valve.position.x - cam.position.x
      const dz = valve.position.z - cam.position.z
      const forward = -dx * Math.sin(cam.rotation.y) - dz * Math.cos(cam.rotation.y)
      if (forward < 0.25 * Math.hypot(dx, dz)) letGoTap()
    }
    if (!net) {
      stride(s, 0, cam.position.x - startX, cam.position.z - startZ)
      dwell(s, 0, cam.position, dt)
      const lane = load
        ? footprint(pose, load)
        : !flowing.length
          ? pose
          : flowing.flatMap((i) => pouringLane(pose, pads[i]))
      const tips = rails.length ? doseLane(s, pose, s.time) : []
      tick(s, dt, tips.length ? [lane].flat().concat(tips) : lane, false, pose)
      if (holdingTap && !s.tapGrip) holdingTap = false
      practice?.sample()
    }
    if (!net && s.press && s.press.count !== beforePress) {
      const cup = s.slots[s.press.index]
      if (cup?.impact?.source === 'press')
        playStrike(strikeTone(cup), cup.impact.edge, s.press.index, true)
    }
    if (
      audio &&
      s.press &&
      ((s.press.stage === 'dose' && runningPress !== 'dose') ||
        (runningPress !== 'idle' && s.press.stage === 'idle'))
    ) {
      const ding = s.press.stage === 'idle'
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime
      osc.frequency.setValueAtTime(ding ? 940 : 520, t)
      if (!ding) osc.frequency.exponentialRampToValueAtTime(52, t + 0.065)
      gain.gain.setValueAtTime(ding ? 0.064 : 0.14, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + (ding ? 0.26 : 0.105))
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.28)
    }
    for (const key of ['KeyQ', 'KeyE', 'KeyZ', 'KeyX']) {
      if (!keys[key]) continue
      const h = Number(key === 'KeyE' || key === 'KeyX')
      if (keyGrip[key] !== heldIdentity(s, h) ||
          ((key === 'KeyZ' || key === 'KeyX') &&
            keyGrip.receiver !== heldIdentity(s, 1 - h))) {
        keys[key] = false
        net?.flush(h)
        pourContact[h] = null
        msg = '手中已换物 · 松开再按 ' + key.slice(-1)
        until = now + 700
      }
    }
    for (const [h, key] of ['KeyQ', 'KeyE'].entries()) {
      const c = s.hands[h]
      const rod = keyGrip[key + 'Rod']
      if (keys[key] && rod) {
        if (keys.KeyB || rod.grip !== heldIdentity(s, 1 - h) || rod.edge !== rodAim(1 - h) ||
            !strikeMore(c, rod.edge ? '捶皮' : '暴锤')) {
          keys[key] = false
        } else if (!(s.time - rod.last < 0.24 - 1e-9) &&
                   !(s.time - s.clean.rodStrike < 0.24 - 1e-9)) {
          rod.last = s.time
          if (gripStrikeBlock(s, h)) keys[key] = false
          use(h, rod.edge ? '手中捶皮' : '手中捣果')
        }
        continue
      }
      if (
        keys[key] &&
        !keys.KeyB &&
        (shakeable(c, s.time) || canRefresh(c, s.time)) &&
        c.lid &&
        handReady(s, c)
      )
        use(h, '摇匀')
    }
    cam.updateMatrixWorld()
    const direct = keys.KeyZ || keys.KeyX
    const target = direct ? '手中' : aim()
    const pointed = target
    if (
      twin &&
      (s.moving ||
        (target !== twin.left && target !== twin.left + 1) ||
        !inPairReach(cam.position, twin.left, 2.1))
    )
      stopTwin()
    for (const [h, key] of (direct
      ? ['KeyZ', 'KeyX']
      : ['KeyQ', 'KeyE']
    ).entries()) {
      const target = twin ? twin.left + h : pointed
      if (twin?.active[h] && (twin.sources[h] !== heldIdentity(s, h) || !sameReceiver(s, twin, h))) {
        stopPourHand(h)
        msg = '杯子已换 · 松开再按空格'
        until = now + 700
      }
      if (
        (twin ? !twin.active[h] : !keys[key] || keyGrip[key + 'Rod']) ||
        keys.KeyB ||
        s.moving ||
        (target !== '手中' && typeof target !== 'number') ||
        (target !== '手中' && s.hands[h]?.lid)
      )
        continue
      const contact = pourContact[h]
      if (
        target !== '手中' &&
        contact?.target === target &&
        contact.revision !== (net ? s.revisions[target] : s.slots[target])
      ) {
        msg = '接茶杯已换 · 松开再按 ' + key.slice(-1)
        until = now + 300
        continue
      }
      const error =
        blocked(s, h, target) ||
        pourObstruction(cam.position, pads[target], peer, s.staff, s.prepper)
      if (error) {
        stopPourHand(h)
        if (!twin || s.hands[h]?.tea) {
          msg = error
          until = now + 250
        }
        continue
      }
      const id = (finePour() ? '细倒' : '分茶') + target
      tilted[h] = target
      if (target !== '手中' && contact?.target !== target)
        pourContact[h] = { target, revision: net ? s.revisions[target] : s.slots[target] }
      if (net) {
        net.pour(h, id, target, dt)
      } else {
        visitStation(s, 0, id)
        const feedback = act(s, id, h, dt)
        if (!twin) {
          msg = feedback
          until = now + 350
        }
      }
      if (
        stoppedPour(
          s,
          s.hands[h],
          target === '手中' ? s.hands[1 - h] : s.slots[target],
        )
      ) {
        tilted[h] = null
        stopPourHand(h)
      } else
        pourDrop(
          now,
          volume(target === '手中' ? s.hands[1 - h] : s.slots[target]),
        )
    }
    const basin = basinStripHand(s)
    const stack = stackHand(s)
    const labeling = stack >= 0 && s.hands[1 - stack].tool === '标签'
    if (!direct && sweeping() && !keys.KeyB && !s.moving) {
      presses.fill(null)
      for (const i of new Set(crossedCups(shiftSweep, ray, target))) {
        if (
          (basin >= 0 ? basinStripHand(s) !== basin : stackHand(s) !== stack) ||
          s.clean.hands.some(Boolean) ||
          (basin < 0 && (labeling
            ? s.hands[1 - stack].strip[0].void
            : s.hands[1 - stack].dates[0] <= s.time))
        )
          break
        if (
          i < 3 ||
          (basin >= 0 ? !unusedCup(s.slots[i]) : s.slots[i]) ||
          locked(s, i) ||
          s.shaker?.jobs[i] ||
          (net && now - sentRefill.get(i) < 80)
        )
          continue
        if (basin >= 0) use(basin, '签瓜' + i)
        else use(stack, (labeling ? '排签' : '补位') + i)
        if (net) sentRefill.set(i, now)
      }
    } else shiftSweep.previous = null
    // Place before filling, cap before packing, independent of handedness.
    const first =
      presses[1]?.tool === '五连杯' ||
      (presses[1]?.tool === '冰斗' && presses[0]?.tool === '杯盖') ||
      (presses[1]?.tool === '杯盖' && presses[0]?.tool === '打包袋')
        ? 1
        : 0
    repeat(first, target, dt)
    repeat(1 - first, target, dt)
  }
  showPrepper(s)
  showMotion(s)
  const teaHands = showTeaStock(s)
  showWaste(s)
  const odor = rindHint(s)
  if (odor !== lastOdor) {
    lastOdor = odor
    odorUntil = s.time + 4
  }
  showBoiler(s)
  showCartons(s, dt, running ? audio : null)
  hearBoiler(s, cam, running ? audio : null)
  showBrew(s, dt)
  showReserve(s, dt)
  if (running) {
    mainBell(s, cam, audio)
    reserveBell(s, cam, audio)
    redBell(s, cam, audio)
  }
  hearIce(running ? audio : null, peer)
  showIce(s)
  showMaker(s, running ? audio : null, peerStation)
  showDoser()
  showStoredIce(counterIce, s.ice.bin, s.ice.binAges)
  if (running && audio && s.jug?.running) teaBus ??= stationAudio(audio)
  const focus = finder.update(s)
  const caller = guestCall(s)
  showJug(
    s,
    tilted,
    running ? audio : null,
    finePour(),
    teaBus?.input,
    focus ?? (caller?.sanitation ? undefined : caller?.id),
  )
  showPress(s)
  showShaker(s, running ? audio : null, peerStation)
  hearCall(s, caller, running ? audio : null, cam)
  weather.update(s, cam, running ? audio : null)
  showGuests(s, atWindow, caller)
  showExpress(expressNumber(s, caller))
  showPlaque(s.calls.plaque)
  updateClock(s)
  const stirStick = rearView(s, running ? audio : null, cam)
  const scoop = s.hands.find((c) => c?.drop)
  if (scoop && !activeScoop) {
    const pad = scoop.drop.pad
    activeScoop = { pad, spills: s.clean.pearls?.[pad] ?? 0 }
  } else if (!scoop && activeScoop) {
    const { pad, spills } = activeScoop
    msg =
      (s.clean.pearls?.[pad] ?? 0) > spills
        ? '没接住，拿抹布擦圆垫'
        : s.hands.some((c) => c?.tool === '珍珠勺' && c.count)
          ? '收勺了，珍珠还在勺里'
          : s.hands.some((c) => c?.tool === '端珠盒')
            ? s.kitchen.tray.left
              ? presses.some(
                  (p) => p?.byLabel && p.second === pad && p.pending.has(pad),
                ) && pearlNeed(s, s.slots[pad])
                ? '第一勺落稳 · 继续按住补第二勺'
                : '落了一勺 · 移到下一杯'
              : '盒空了 · 放回后场，勺送洗'
            : '落了一勺 · 再舀或送洗'
    until = now + 1050
    activeScoop = null
  }
  const { fruitCount, blade } = showProduce(
    s,
    running ? audio : null,
    net?.peer === '上工' ? s.positions[1 - net.seat] : null,
    peerStation,
    presses[s.prep.stroke?.hand]?.start === '切瓜' &&
      s.prep.stroke?.seat === (net?.seat ?? 0),
  )
  const rodFree = !s.clean.cycle && !allHands(s).some((x) => x?.tool === '捣棒')
  poundingHand = -1
  if (rodFree)
    for (const [h, c] of s.hands.entries()) {
      if (
        c?.impact?.source === 'bench' &&
        !c.lid &&
        impactAge(s, c) < 0.32 &&
        (poundingHand < 0 || c.impact.at > s.hands[poundingHand].impact.at)
      )
        poundingHand = h
    }
  // Retain the fixed interaction target during a stroke.
  for (const mesh of counterRod) mesh.layers.set(poundingHand < 0 ? 0 : 1)
  counterRod.forEach((mesh) => (mesh.visible = rodFree || !!s.clean.localRod))
  counterRod[1].material.color.set(s.clean.rod ? 0xde4734 : ink)
  jacketIce.forEach((m, i) => {
    const remaining = coolingLeft(s) / 30 - i
    m.visible = remaining > 0
    m.scale.y = Math.max(0, Math.min(1, remaining))
  })
  counterFruit.forEach(
    (mesh, i) => (mesh.visible = i < (fruitCount ?? chunkCount(s.melon))),
  )
  const moves = travel.advance(s, running ? dt : 0, tilted)
  const visibleRack = [columnCount(s, 0), columnCount(s, 1)]
  for (const move of moves)
    if (move?.id === '取杯' && !move.taking)
      visibleRack[move.rackSide === 1 ? 1 : 0]--
  looseRims.forEach((rim, i) => (rim.visible = i < looseLeft(s)))
  cupRims.forEach(([left, right], i) => {
    left.position.x = s.twinCups ? -0.09 : 0
    left.scale.x = left.scale.z = s.twinCups ? 0.84 : 1
    left.visible = i < visibleRack[0]
    right.visible = i < visibleRack[1]
    left.material.color.set(s.cupStock ? (i % 2 ? cream : 0x4dd7af) : cream)
    right.material.color.set(i % 2 ? cream : 0xffb447)
  })
  rackModels.forEach((update) => update())
  caps.forEach((show, h) =>
    show(s.hands[h]?.tool === '杯盖' ? s.hands[h].count : 0),
  )
  films.forEach((roll,h)=>roll.show(s.hands[h]?.tool==='卷膜'?s.hands[h].count:null))
  handModels.forEach((models, h) =>
    models.forEach((model, i) => {
      const item = s.hands[h]
      model.show(item?.tool === handTools[i] ? item.count : null)
      if (!model.g.visible) return
      const cup = s.hands[1 - h]
      const elapsed = impactAge(s, cup)
      if (item.tool === '捣棒' && cup?.impact?.source === 'grip' && elapsed < 0.4) {
        const edge = cup.impact.edge
        const offset = edge ? (cup.zest === 1 ? -0.033 : 0.033) : 0
        const repeat = keys[h ? 'KeyQ' : 'KeyE'] && strikeMore(cup, edge ? '捶皮' : '暴锤')
        const lift = repeat ? 0.15 * Math.sin(Math.PI * Math.min(1, elapsed / 0.24))
          : 0.294 * T.MathUtils.smoothstep(elapsed, 0, 0.18)
        model.g.rotation.set(0, 0, 0)
        model.g.position.set((h ? -0.23 : 0.23) + offset, -0.288 + lift, -0.58)
        if (!repeat) model.g.position.lerp(new T.Vector3(h ? 0.224 : -0.224, -0.32, -0.54),
          T.MathUtils.smoothstep(elapsed, 0.18, 0.4))
        return
      }
      const strike = item.stroke
      const age = s.time - strike?.time
      const pad = pads[strike?.id]
      if (
        pad &&
        strike.day === s.day &&
        age >= 0 &&
        age < 0.4 &&
        item.tool === '捣棒'
      ) {
        const across = sweepPose(
          strike,
          presses[h]?.row,
          age,
          rodAim(h),
          s.slots,
        )
        const repeating =
          presses[h]?.tool === '捣棒' &&
          (presses[h].row
            ? presses[h].row.has(strike.id)
            : aim() === strike.id) &&
          strikeMore(s.slots[strike.id], strike.offset ? '捶皮' : strike.id)
        const lift = repeating
          ? 0.148 * Math.sin(Math.PI * Math.min(1, age / 0.24))
          : 0.264 * (1 - Math.pow(1 - Math.min(1, age / 0.16), 2))
        // Pull the shaft forward under the tap, then clear the cup before returning.
        const center = strike.id === 1
        const pitch = center ? 0.24 + lift : 0
        const pull = center
          ? 0.105 * T.MathUtils.smoothstep(lift, 0.195, 0.264)
          : 0
        const release =
          repeating || across ? 0 : T.MathUtils.smoothstep(age, 0.18, 0.4)
        const home = new T.Vector3(h ? 0.224 : -0.224, -0.32, -0.54)
        model.g.position.copy(
          cam.worldToLocal(
            across
              ? new T.Vector3(...across)
              : new T.Vector3(
                  pad[0] + (strike.offset || 0),
                  1.001 + lift,
                  pad[1] + pull - 0.04 * Math.sin(pitch),
                ),
          ),
        )
        model.g.position.lerp(home, release)
        model.g.quaternion
          .copy(cam.quaternion)
          .invert()
          .multiply(
            new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), pitch),
          )
          .slerp(new T.Quaternion(), release)
      } else {
        model.g.position.set(h ? 0.224 : -0.224, -0.32, -0.54)
        model.g.rotation.set(0, 0, 0)
        if (item.tool === '瓜盆') tipBasin(cam, model.g, item, h ? 1 : -1, s)
      }
    }),
  )
  sensorSigns.forEach(
    (mesh, i) =>
      (mesh.visible =
        s.auto &&
        i ===
          (s.sensor == null
            ? 0
            : s.clean.sensorSmear
              ? s.sensor
                ? 3
                : 4
              : s.sensor
                ? s.valveRelay
                  ? 5
                  : 2
                : 1)),
  )
  splashes.forEach(
    (mesh, i) => (mesh.visible = i < (s.clean.sensorSmear ?? 0) * 2),
  )
  sensorEye.visible = s.sensor != null
  sensorEye.material.emissive.setHex(
    !s.sensor
      ? 0
      : s.clean.sensorSmear
        ? 0xff1300
        : s.open
          ? 0x00ffaf
          : 0x864312,
  )
  valveSound()
  if (running && audio && s.clean.localRod) {
    dockBus ??= stationAudio(audio)
    dockSound ??= tapAudio(audio, dockBus.input)
    dockBus.locate(cam, -1.1, 0)
    dockSound.update(null, true, false, false)
  } else dockSound?.stop()
  if (running && audio && (s.open || s.jug?.running)) {
    teaBus ??= stationAudio(audio)
    tapSound ??= tapAudio(audio, teaBus.input)
    if (s.jug?.running)
      tapSound.update(
        s.jug.dock,
        false,
        true,
        s.clean.jugSpill >= jugTrayCapacity,
      )
    else tapSound.update(s.slots[1], s.trickle, false, s.spill >= trayCapacity)
  } else tapSound?.stop()
  if (
    running &&
    teaBus &&
    (s.open || s.jug?.running || audio.currentTime < teaChimeUntil)
  )
    teaBus.locate(
      cam,
      s.jug?.running ? jugOutlet.x : pads[1][0],
      s.jug?.running ? jugOutlet.z : pads[1][1],
    )
  valve.rotation.z = s.open ? (s.trickle ? 0.2 : 0.6) : 0

  pours = dispenser.advance(s)
  showLemon(s, running ? audio : null)
  const basketHands = showCitrusStock(s)
  showBag.update(s, moves, running ? audio : null, focus ?? caller?.id)
  drops.update(running ? dt : 0, running ? audio : null)
  peerDrops?.update(dt, running ? audio : null)
  if (raised || examining) {
    const busy =
      !running || !!twin || moves.some(Boolean) || pours[0] || pours[1] ||
      tilted.some(i => i != null) || presses.some(Boolean) ||
      keys.KeyQ || keys.KeyE ||
      s.hands.some((c, h) => c && (
        printer.peeling(s, c, h) || strokeLift(c, s.time) ||
        impactAge(s, c) < 0.32 || s.time - c.openedLidAt < 0.32
      )) ||
      (peer && (meetingGrip(cam.position, cam.rotation.y, peer, peer.yaw) ||
        passingGrip(cam.position, cam.rotation.y, peer, peer.yaw)))
    raised = cupLook(s, raised, dt, examining, busy)
  }
  const visualHands = s.hands.slice()
  for (const m of moves) {
    if (m && !m.taking) visualHands[m.h] = m.cup
    else if (m?.t < 0) visualHands[m.h] = null
  }
  const all = [...s.slots, ...visualHands]
  const meter = s.meter && heldMeter(s)
  cups.forEach((f, i) =>
    f(
      all[i],
      moves.some((m) => m && !m.taking && m.id === i),
      running ? dt : 0,
      moves[i - pads.length],
      meter,
    ),
  )
  const relief = net?.peer === '离线' && s.partner
    ? reliefHint(s, net.seat)
    : ''
  if (relief && msg?.startsWith('搭档仍在线')) until = 0
  const facing = peer && meetingGrip(cam.position, cam.rotation.y, peer, peer.yaw)
  if (net) {
    const p = s.positions?.[1 - net.seat]
    const tuck = passingGrip(cam.position, cam.rotation.y, peer, peer?.yaw)
    if (
      (facing || (tuck && carryingCups(s, s.hands))) &&
      !moves.some(Boolean) &&
      !tilted.some((i) => i != null)
    ) {
      for (const [h, g] of heldCups.entries()) {
        if (!g.visible || !restingCup(s, s.hands[h])) continue
        const point = g.position.applyAxisAngle(pitchAxis, cam.rotation.x)
        if (facing) {
          meetCup(point, h, facing, s, net.seat, true, cam.position.y)
        } else tuckCup(point, h, tuck)
        point.applyAxisAngle(pitchAxis, -cam.rotation.x)
      }
    }
    // At arm's length hide the marker and body so the inactive seat can
    // never obscure a live station or trap the operator against a wall.
    reliefTag.visible = !!relief && Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 0.8
    if (reliefTag.visible) {
      reliefTag.position.set(p.x, 1.94, p.z)
      reliefTag.quaternion.copy(cam.quaternion)
    }
    if (!p || net.peer !== '上工') peerTravel.clear()
    showPeer(
      s,
      p && (net.peer === '上工' || reliefTag.visible)
        ? {
            ...p,
            hands: s.partner.hands,
            lever: s.tapGrip?.seat === 1 - net.seat ? valve : null,
            bagMoves: peerTravel.advance(s.partner, dt, s.peerPour ?? []),
            seat: 1 - net.seat,
            audio: running ? audio : null,
            meeting: facing && meetingGrip(p, p.yaw, cam.position, cam.rotation.y),
            passing:
              carryingCups(s, s.partner.hands) &&
              !s.peerPour?.some((i) => i != null) &&
              passingGrip(p, p.yaw, cam.position, cam.rotation.y),
          }
        : null,
      (model, h, depth) =>
        dispenser.pose(model, pours[h + 2], depth, running ? audio : null),
      pours,
    )
  }
  showStaff(
    s,
    null,
    (model, h, depth) =>
      dispenser.pose(model, pours[h + 4], depth, running ? audio : null),
    pours,
  )
  travel.separate(cam, heldCups, tilted)
  showBlender(s, running ? audio : null, cam, moves)
  const dropping = showDrop(
    s,
    running && !net ? audio : null,
    heldCups,
    peerCups,
  )
  const clipHint = printer.showClip(s, !s.hands.some(brokenLayers), focus)
  const id = aim()
  const readable = id === '接单开关' ? screen :
    id === '动线屏' && s.monitor ? badgeScreen : undefined
  readPanel(inspect && !keys.KeyR && !keys.Tab ? readable : undefined)
  const boardStop = s.prep.board && cutBlocked(s, s.time)
  const liner = !odor && !(s.prep.rinds === 4 && boardStop && (id === '切瓜' || id === '切配机')) && ['切瓜', '清果皮', '扎袋', '取瓜'].includes(id) ? linerHint(s) : ''
  const openingRecipes = recipes.hidden
  recipes.hidden = !running || !keys.KeyR || s.phase === 'closed'
  if (!recipes.hidden) {
    if (openingRecipes) recipeSource = id === '选签夹' ? printer.command() : id
    const warning = tapCheck(s, id)
    if (liveTap.textContent !== warning) liveTap.textContent = warning
    const atPad =
      typeof recipeSource === 'number' ||
      isTapTarget(recipeSource) ||
      recipeSource === '接杯架'
    const checkingTap = isTapTarget(id) && isTapTarget(recipeSource)
    recipes.classList.toggle('pouring', !!s.open && checkingTap)
    const entries = quickReference(
      s,
      atPad && id !== recipeSource && !checkingTap ? null : recipeSource,
    )
    const content = JSON.stringify(entries)
    if (openingRecipes || content !== previousRecipe)
      focusRecipes(recipes, entries, openingRecipes)
    previousRecipe = content
  }
  const bookModel = showBook(
    s,
    dt,
    running && !keys.KeyR && !keys.KeyB && !keys.Tab ? id : null,
  )
  printer.hold(s, heldCups)
  // Tea parcels and cups rebuild their pose every frame. Milk cartons
  // normally stay at a fixed camera offset, so reset that offset explicitly.
  if (net)
    for (const h of [0, 1]) {
      const side = h ? 1 : -1
      films[h].g.position.set(side * .226, -.229, -.54)
      milkHands[h].position.set(side * 0.22, -0.174, -0.49)
      const t = passReach(s, h, true)
      if (!t || s.hands[h]?.tool === '糖瓶') continue
      const model = s.hands[h]?.tool === '标签' ? printer.grips[h] :
        s.hands[h]?.tool === '杯盖' ? capHands[h] :
        s.hands[h]?.tool === '定量奶壶' ? meterHands[h] :
        jugHands[h] ??
        [showBag.folds[h], films[h].g, dryHands[h], teaHands[h], milkHands[h]].find(
          (m) => m.visible,
        ) ?? handModels[h].find((m) => m.g.visible)?.g ?? heldCups[h]
      if (facing && model === heldCups[h]) continue
      model.position.x -= side * 0.07 * t
      model.position.y += 0.065 * t
      model.position.z -= 0.095 * t
    }
  const spoon = showScoop(s, heldCups, visualHands, net?.seat)
  rackScoop.model.visible =
    !spoon &&
    (!s.clean.scoop || s.clean.scoop === 'dirty') &&
    !(
      net &&
      s.partner.hands.some(
        (_, h) =>
          scoopAge(s, s.partner.hands, h, 1 - net.seat, s.partner.dirty) < 0.44,
      )
    )
  rackScoop.residue.visible = !!s.clean.scoop
  const residueLeft = s.clean.scoopUntil - s.time
  rackScoop.handle.material.color.setHex(
    residueLeft <= 0 ? 0xd63120 : residueLeft <= 15 ? 0xffb14c : 0x235951,
  )
  if (s.moving) {
    // The player can look over a loaded tray without tipping it.
    heldStation.rotation.x = -cam.rotation.x
    heldStation.position
      .set(0, trayLift - cam.position.y, -trayReach)
      .applyQuaternion(heldStation.quaternion)
  }
  const towels = showCleaning(s, presses, id)
  grips.forEach((pose, h) => {
    const band = s.bands?.[net?.seat ?? 0]
    const draw = (item, model, dirty) => pose(item, model, dirty,
      band ? (wristNumbers(s, s.hands[h], focus).length ? 2 : 1) : 0)
    const item = visualHands[h]
    if (!item && s.tapGrip?.seat === (net?.seat ?? 0) && s.tapGrip.h === h)
      return draw({ tool: '按红阀' }, valve, s.clean.hands[h])
    if (s.moving)
      return draw({ tool: '搬台' }, stationGrips[h], s.clean.hands[h])
    if (item?.tool === '杯盖')
      return draw(item, capHands[h], s.clean.hands[h])
    if (printer.grips[h].visible)
      return draw({ tool: '标签' }, printer.grips[h], s.clean.hands[h])
    if (spoon?.hand === h && (!item || item.tool === '瓜勺'))
      return draw({ tool: '瓜勺' }, spoon.model, false)
    if (item?.tool === '抹布')
      return draw(item, towels[h], s.clean.hands[h])
    if (item?.tool === '冰斗')
      return draw(item, iceHands[h].model, s.clean.hands[h])
    if (item?.tool === '冰桶')
      return draw(item, showIce.buckets[h], s.clean.hands[h])
    if (item?.tool === '袋摞')
      return draw(item, showBag.folds[h], s.clean.hands[h])
    if (item?.tool === '打包袋')
      return draw(item, showBag.handles[h], s.clean.hands[h])
    if (item?.tool === '配方册') return draw(item, bookModel, s.clean.hands[h])
    const stroke = s.kitchen.pot.stroke
    if (
      !item &&
      stirStick &&
      stroke?.seat === (net?.seat ?? 0) &&
      stroke.hand === h
    )
      return draw({ tool: '拌珠' }, stirStick, false)
    if (
      !item &&
      blade &&
      s.prep.stroke?.seat === (net?.seat ?? 0) &&
      s.prep.stroke.hand === h
    )
      return draw({ tool: '切瓜' }, blade, false)
    if (isBasket(item)) return draw(item, basketHands[h], s.clean.hands[h])
    if (dryHands[h].visible) return draw(item, dryHands[h], s.clean.hands[h])
    if (teaHands[h].visible) return draw(item, teaHands[h], s.clean.hands[h])
    if (item?.tool === '糖瓶') return draw(item, bottleHands[h], s.clean.hands[h])
    if (item?.tool === '奶盒') return draw(item, milkHands[h], s.clean.hands[h])
    const model =
      item?.tool === '端珠盒'
        ? trayHandles[h]
        : item?.tool === '珍珠勺'
          ? item.drop
            ? dropping
            : ladles[h]
          : item?.tool === '定量奶壶'
            ? meterHands[h]
            : jugHands[h] ?? (heldCups[h].visible
              ? heldCups[h]
              : handModels[h].find((m) => m.g.visible)?.g)
    draw(item, films[h].g.visible?films[h].g:model, s.clean.hands[h])
  })
  const c = s.slots[1]
  const pickCup = showBag.select(s, id, ray)
  coach.update(
    running && !keys.KeyR && !keys.KeyB && !keys.Tab,
    id,
    tilted,
    canLook(),
    guidedSweep(),
    () => {
      if (carrying(s) || (!peer && !s.staff && !s.prepper)) return
      const bodies = staffSpace(s, peer, s.partner)
      if (peer)
        bodies.push(...footprint(peer, loadKind(s.partner, peerStation)))
      return bodies
    },
    pickCup,
    net?.pendingAction,
    canOrient(),
  )
  // Keep price tags legible without competing with the first order.
  const learning = coach.firstCup()
  tapJet.update(s, coach.tapLesson(), cam.position)
  for (const tag of priceTags) {
    const tint = learning && tag.userData.id !== id ? 0xb2c8c0 : 0xffffff
    if (tag.userData.tint !== tint) {
      tag.material.color.setHex(tint)
      tag.userData.tint = tint
    }
  }
  const candidatePair =
    twin ??
    pourPairAt(s, id, cam.position) ??
    pairAt(s, id, cam.position, net?.drawing())
  const row = presses[0]?.row ?? presses[1]?.row
  const activePad = row?.keys().next().value
  const partnerDrop = s.partner?.hands.find((c) => c?.drop)?.drop?.pad
  const crossingSpoon =
    Number.isInteger(partnerDrop) &&
    candidatePair &&
    (candidatePair.left === partnerDrop ||
      candidatePair.left + 1 === partnerDrop)
  const pair = crossingSpoon && !twin ? null : candidatePair
  const pendingPearls = presses[0]?.pending ?? presses[1]?.pending
  const nearTap = s.staff?.active && s.staff.nearTap
  const relayPads = s.staff?.active && s.staff.benchDuty ? spareBench(s) : null
  nearDecal.visible = !!nearTap && !s.slots[2]
  padsView.forEach((p, i) =>
    p.material.color.set(
      activePad === i || partnerDrop === i
        ? 0xff7040
        : row?.has(i) || pendingPearls?.has(i)
          ? 0x55d8ff
          : (pair?.pouring ? i === pair.left : i === id)
            ? (i === 2 && nearTap) || relayPads?.includes(i)
              ? 0x57e69d
              : 0xfab433
            : pair && (i === pair.left || i === pair.left + 1)
              ? 0x53d4bd
              : (i === 2 && nearTap) || relayPads?.includes(i)
                ? 0x1fbc78
                : ink,
    ),
  )
  for (const [station, light] of stationLights)
    light.material.emissive.setHex(station === id ? 0xffb325 : 0)
  const { rescue, lines: cupHints } = heldCupHints(s, printer.command(), !!raised)
  const equip = carrying(s)
    ? '双手 · 瓜箱'
    : s.hands
        .filter((x) => x && (raised || x.tool || x.label || x.dose))
        .map((x) => {
          if (raised && !x.tool) return cupHints[s.hands.indexOf(x)]
          if (x.dose)
            return (
              (x === s.hands[0] ? '左手' : '右手') +
              (x.label?.void
                ? '废签 · '
                : x.label
                  ? ' #' + x.label.id + '-' + x.label.n + ' '
                  : ' · ') +
              doseStatus(s, x)
            )
          if (x.tool === '配方册')
            return (
              (x === s.hands[0] ? 'Q' : 'E') +
              ' / 滚轮翻页 · 点工位查操作 · 点杯抄签 · 点夹挂回'
            )
          if (x.tool === '拖把')
            return x.ml >= mopCapacity
              ? '拖把已满 · 送回蓝桶'
              : '拖把 · 按住拖地'
          if (x.tool === '冰桶') return bucketHint(x, s.time)
          if(x.tool==='卷膜') return '卷膜 × '+x.count+' · 点空盖仓装卷'
          if (x.tool === '杯盖')
            return (
              '杯盖 ×' +
              x.count +
              (presses[s.hands.indexOf(x)]?.lidPass
                ? ' · 按签扣盖，跳过缺料杯'
                : ' · Shift 起扫按签扣盖')
            )
          if (x.tool === '冰斗') {
            const melt = doserMelt(x, s.time)
            if (spentDoser(x, s.time)) return melt
            const h = x === s.hands[0] ? 0 : 1
            return (
              '冰斗 ' +
              x.count +
              '/' +
              cellCount(x) +
              (melt ? ' · ' + melt : '') +
              (x.count &&
              s.hands[1 - h] &&
              !s.hands[1 - h].tool &&
              !s.hands[1 - h].lid &&
              !s.hands[1 - h].atBlender &&
              !s.hands[1 - h].dose &&
              Number(s.hands[1 - h].ice || 0) <
                (s.hands[1 - h].label ? iceNeeded(s.hands[1 - h].label) : 1)
                ? (h ? ' · E' : ' · Q') + ' 倒进手中杯 / Shift 单格'
                : s.hands[1 - h]?.tool === '冰桶' && x.count < cellCount(x)
                  ? (h ? ' · E' : ' · Q') +
                    ' 补斗 / Shift+' +
                    (h ? 'E' : 'Q') +
                    ' 舀一格'
                  : x.count < cellCount(x) && (id === '制冰机' || id === '加冰')
                    ? ' · Shift+点击舀一格'
                    : presses[h]?.icePass
                      ? ' · 按签扫冰，跳过去冰和无签杯'
                      : x.count
                        ? ' · Shift 起扫按签加冰'
                        : '')
            )
          }
          if (isBasket(x)) return '柠檬筐 · ' + basketLabel(s, x)
          if (x.tool === '干珠盒') return '干珠盒 · 余 ' + x.count + ' 袋'
          if (x.tool === '茶盒') return '茶盒 · 余 ' + teaAmount(cartonBags(x))
          if (x.tool === '茶包')
            return (
              (x === s.hands[0] ? '左' : '右') +
              '手茉莉 · ' +
              (x.litres ?? 3) +
              ' 升份'
            )
          if (x.tool === '标签')
            return x.strip[0].void
              ? '废签'
              : '手签 ×' +
                  x.count +
                  ' ' +
                  describe(x.strip[0]) +
                  (!handLabelBlock(s, s.hands.indexOf(x))
                    ? (x === s.hands[0] ? ' · Q' : ' · E') + ' 贴到手中杯'
                    : s.hands.some((item) => item?.tool === '五连杯')
                      ? ' · 双键扫空垫'
                      : x.count > 1
                        ? ' · 按住扫杯'
                        : '')
          if (x.tainted) return '废杯 · 左端倒掉'
          if (x.tool === '瓜盆') {
            const h = x === s.hands[0] ? 0 : 1
            const other = s.hands[1 - h]
            return (
              (x.catchTray ? '接瓜盒' : '瓜盆') +
              ' ×' +
              x.count +
              (!fruitBlock(s, h) && !other.dose && !other.atBlender
                ? (h ? ' · E' : ' · Q') + ' 倒进手中杯'
                : other?.tool === '五连杯' || !x.count
                  ? ''
                  : presses[h]?.melonPass
                    ? ' · 按签加瓜'
                    : ' · Shift 按签扫瓜')
            )
          }
          if (x.tool === '五连杯') return '空杯摞 · ' + x.count + ' 只'
          if (x.tool === '瓜勺') return '瓜勺'
          if (x.tool === '捣棒') {
            const edge = rodAim(x === s.hands[0] ? 0 : 1)
            const mode = edge ? '沿壁捶皮' : '中心取汁'
            const change =
              (x === s.hands[0] ? 'Q' : 'E') + (edge ? ' 换中心' : ' 换沿壁')
            if (row?.size) {
              const target = s.slots[activePad]
              return (
                mode +
                ' · 橙垫 ' +
                (citrusStrike(target, edge)
                  ? ((edge ? target.zest : target.juice) || 0) + '/2'
                  : (target ? melonHits(target) : 0) + '/4') +
                ' · 排队 ' +
                (row.size - 1) +
                ' 杯 · 松开停'
              )
            }
            const residue = heldRodWarning(s)
            const h = x === s.hands[0] ? 1 : 0
            const cup = s.hands[h]
            if (cup && !cup.tool && !cup.lid && (cup.fruit || cup.lemon)) {
              const next = strikeMore(cup, edge ? '捶皮' : '暴锤')
              const hint = gripStrikeBlock(s, h) || (next ? '按住 ' + (h ? 'E' : 'Q') + ' 连捣' :
                cup.lemon && !cup.ice ? '先加冰' : '当前落点完成')
              return mode + ' · ' + hint + ' · ' + change
            }
            return mode + ' · ' + change + ' · ' + (residue || 'Shift + 按住扫杯')
          }
          if (x.tool === '端珠盒') {
            const target = s.slots[id]
            const r = recipe(target?.label)
            if (
              r?.blended &&
              r.pearls &&
              !target.label.void &&
              !target.blended &&
              !target.lid &&
              s.kitchen.tray.stage === 'ready' &&
              !pendingPearls?.size
            )
              return pearlNeed(s, target)
                ? '接料杯 · Shift 按签铺珠，停机再接瓜'
                : '后加珠 · 瓜先倒入搅拌机，再给接料杯铺珠'
            return (
              '珍珠盒 · ' +
              (s.kitchen.tray.stage === 'expired'
                ? '过期'
                : s.kitchen.tray.left + '勺') +
              (pendingPearls?.size
                ? ' · 待舀 ' + pendingPearls.size + ' 杯 · 松开取消'
                : ' · 按住扫杯 / Shift 按签舀足 / 后场放回')
            )
          }
          if (x.tool === '袋摞')
            return (
              (x.paid ? '预付袋 ×' : '袋摞 ×') +
              x.count +
              (s.opener?.left >= sleeveSize
                ? x.paid ? ' · 可退后场' : ' · 可退回出餐口'
                : ' · 装入取餐台下方撑袋架')
            )
          if (x.tool === '打包袋') {
            const h = x === s.hands[0] ? 0 : 1
            const other = s.hands[1 - h]
            const status = bagStatus(s, x)
            if (id === '倒掉' || other?.tool || s.clean.hands.some(Boolean))
              return status
            const both = urgentPair(s, h)
            if (both) return status + ' · ' + both
            const key = h ? ' · E ' : ' · Q '
            if (other) {
              if (!other.lid || !other.label || flagged(s, other)) return status
              const block = insertBlock(s, x, other)
              return (
                status +
                (block
                  ? ' · ' + block
                  : key + '装入第 ' + other.label.n + ' 杯')
              )
            }
            if (!x.cups.length) return status
            if (earlyHandoff(s, x))
              return status + (h ? ' · 右键' : ' · 左键') + '递出餐口'
            return status + key + handPickText(s, x)
          }
          if (x.tool === '糖瓶' && x.expired)
            return '过期糖浆 ' + x.expired + ' 泵 · 红瓶退下架'
          if (x.tool === '糖嘴')
            return x.washed ? '净糖嘴 · 点糖泵装回' : '糖嘴 · 送清洗站'
          if (x.label) return cupHints[s.hands.indexOf(x)]
          return x.tool === '抹布'
            ? s.clean.cloth >= 12
              ? '湿抹布 · 去清洗站'
              : '抹布'
            : x.tool === '整瓜'
              ? (x.washed ? '已洗' : '') +
                (x.mini ? '小瓜两份' : '整瓜') +
                ' · ' +
                melonDate(s.day, x.through ?? throughDay(s))
              : x.tool === '糖瓶'
                ? (x === s.hands[0] ? '左手' : '右手') + bottleName(x)
                : x.tool === '定量奶壶'
                  ? meterHint(s, x, presses[s.hands.indexOf(x)]?.milkPass)
                  : x.tool === '奶盒'
                    ? (x === s.hands[0] ? '左手' : '右手') + cartonHint(x)
                    : x.tool === '分茶壶'
                      ? cupExpired(s, x)
                        ? '过期壶送洗'
                        : nozzleHint(s, x, x === s.hands[0] ? 0 : 1)
                      : x.tool + ' ×' + x.count
        })
        .join(
          s.hands.some(
            (x) => x?.strip || x?.cups || x?.label || x?.tool === '定量奶壶',
          )
            ? '\n'
            : ' · ',
        )
  const lotChoice = lotHint(s, id, clock)
  const deadline =
    id === '接瓜盒'
      ? s.prep.catchDates[0]
      : id === '加瓜'
        ? s.fruitDates[0]
        : id === '泡茶' && s.tea
          ? s.teaDate
          : typeof id === 'number'
            ? s.slots[id]?.until
            : null
  const note = condition(s)
  const recycling =
    id === '地面积茶'
      ? '阀前积茶 · 用蓝桶拖把按住拖地'
      : id === '拖把'
        ? '拖把 · 取用 / 洗净归桶'
        : id === '收袋'
          ? bagDockHint(s)
          : id === '收杯'
            ? cupDockHint(s)
            : paperHint(s, id)
  const wash = washHint(s, id)
  let hint =
    id === '取杯'
      ? rackHint(s)
      : [iceKey, '扩容仓', '洗退冰槽', '四份冰', '制冰机', '撤冰清洗', '加冰', '装双口'].includes(id)
        ? id === iceKey
          ? makerHint(s)
          : rearIceHint(s, id)
        : id === '请店员'
          ? staffHint(s, slips.selected(s, 'staff')) + '\n' + caseHint(s)
          : id === '定时洗锤' ? pressWashHint(s)
          : id === '单杯感应' ? triggerHint(s)
          : id === '五杯锤'
            ? pressHint(s)
            : id === '打包袋' || id === '整摞袋'
              ? bagStockHint(s, id === '整摞袋') +
                (id === '打包袋' && s.blender ? ' · 新袋点制冰机可加冰袋' : '')
              : id === '窗口'
                ? windowHint(s)
                : typeof id === 'number' &&
                    (s.slots[id]?.tainted ||
                      s.slots[id]?.stale ||
                      cupExpired(s, s.slots[id]))
                  ? '废杯 · 左端倒掉'
                  : wash
                    ? wash
                    : s.hands.some((x) => x?.tool === '抹布') && surface(id)
                      ? residue(s, id)
                        ? s.clean.cloth >= 12 ? '换布后再擦' : '按住擦拭'
                        : '已擦净'
                      : id === '抹布'
                        ? '取还抹布'
                        : id === '打烊'
                          ? checkoutPrompt(s)
                          : recycling || id === '存瓜' || id === '取瓜'
                            ? recycling || wholeHint(s, id)
                            : id === '订瓜' || id === '订三箱' || id === '收货'
                              ? carrying(s)
                                ? '放回后门'
                                : id === '收货' && s.supply.eta === null
                                  ? '后门 · 收货'
                                  : supplyHint(s, id) + (id === '订瓜' && s.prepper
                                    ? '\nShift 点' + (s.prepper.melonOrders ? '停代订瓜' : '让小禾订瓜收洗 · 小瓜 ¥2.50 · 整箱 ¥8 / ¥24')
                                    : '')
                              : id === '洗瓜' && s.prep.sink
                                ? s.prep.sink.remaining > 0
                                  ? '正在洗瓜'
                                  : '洗好 · 空手取瓜'
                                : id === '切瓜'
                                  ? s.prep.board
                                    ? cutBlocked(s, s.time) ||
                                      (s.prep.cutter?.on
                                        ? cutterHint(s)
                                        : (['按住剖开', '已剖开 · 按住去皮'][
                                            s.prep.board.cuts
                                          ] ??
                                          '已去皮 · 按住分切 ' +
                                            (s.prep.board.cuts - 2) +
                                            '/' +
                                            yieldOf(s.prep.board) +
                                            ' 份'))
                                    : '砧板 · 放洗好的瓜'
                                  : id === '清果皮'
                                    ? '清果皮 · ' + s.prep.rinds + '/4'
                                    : typeof id === 'number'
                                      ? s.slots[id]
                                        ? (s.slots[id].label
                                            ? describe(s.slots[id].label)
                                            : s.slots[id].lid
                                              ? '台上已封杯'
                                              : s.slots[id].tea
                                                ? '台上茶杯'
                                                : '台上敞口杯') +
                                          ' · ' +
                                          (s.slots[id].fruit
                                            ? (row ? '准星下鲜瓜 ' : '鲜瓜 ') +
                                              Math.min(
                                                4,
                                                melonHits(s.slots[id]),
                                              ) +
                                              '/4'
                                            : '无瓜')
                                        : learning && coach.sight()?.userData.id === '烧水机' && !s.hands.some(Boolean)
                                          ? '按 T 对准烧水机 · 左键操作'
                                          : emptyPadHint(s, id)
                                      : tools.includes(id)
                                        ? id + ' · 空手拿 / 原位还'
                                        : id
  const urgentBasket = basketAlert(s)
  info.textContent =
    (net ? '双人 ' + (net.seat + 1) + ' · 搭档' + net.peer + '　' : '') +
    '第 ' +
    s.day +
    ' 天 ' +
    clock(s.time) +
    '　' +
    balance(Math.round(s.money * 100)) +
    '　已售 ' +
    s.served +
    (s.prep.catchDates.length ? ' 杯　台上瓜 ' : ' 杯　瓜 ') +
    s.melon +
    ' 份　' +
    ([urgentBasket && '快提篮 · ' + urgentBasket, stirWarning(s)]
      .filter(Boolean)
      .join('　') || potRelay(s) || brewStatus(s))
  drainPipe.material.color.setHex(
    s.time - (s.ledger.lastDrain ?? -1) < 0.15 ? 0xca721f : steel,
  )
  if (id === '五连杯' && !s.hands.some((c) => c?.tool === '五连杯')) {
    const paper = s.hands.findIndex(c => stackSize(c) < 5)
    const count = stackSize(s.hands[paper])
    if (paper >= 0 && !s.hands[1 - paper])
      hint = (paper ? '左键' : '右键') + '按签取 ' + count + ' 杯 · 双键扫空垫'
    hint = count ? shortage(s, count) || hint : '废签先退回标签机'
  }
  wingLights.forEach((lamp, j) => {
    const item = s.slots[wings[j]]
    lamp.visible = !!s.wings
    if (!lamp.visible) return
    const on = heating(item, s.time)
    const ready = on && atTemperature(item, s.time)
    if (ready && lamp.userData.ready === false && audio && running)
      teaCue(true, 880, 1175)
    lamp.userData.ready = !!ready
    lamp.material.emissive.setHex(ready ? 0x00be64 : on ? 0xe16501 : 0x735142)
  })
  const charging = !s.open && heating(c, s.time)
  const lit = charging && atTemperature(c, s.time)
  if (lit && warmerLamp.userData.ready === false && audio && running)
    teaCue(true, 880, 1175)
  warmerLamp.userData.ready = lit
  warmerLamp.visible = !!charging
  warmerLamp.material.emissive.setHex(lit ? 0x00be64 : 0xe16501)
  const watch = id === '茶阀' || id === 1 || id === '排茶' ? c : null
  tips.classList.toggle('cupLook', !!raised)
  receipt.classList.toggle('cupLook', !!raised)
  tips.classList.toggle(
    'besideCup',
    !!watch && !watch.lid && (s.open || cam.zoom > 1),
  )
  tips.classList.toggle(
    'betweenHands',
    s.hands.some((item) => item?.strip) || s.hands.every((item) => item?.label),
  )
  const warning =
    watch && !watch.lid && s.tea && watch.tea < teaTarget(watch)
      ? tapPickupRisk(
          s,
          watch,
          Math.min(watch.until ?? Infinity, s.teaDate ?? Infinity),
        )
      : null
  const feedback =
    id === '茶阀' &&
    watch?.label &&
    !watch.lid &&
    !warning &&
    !s.open &&
    !watch.tea &&
    tapFeedback(s)
  const tail =
    (id === '排茶' || id === '茶阀') && !c?.tea && tailAdvice(s, c?.label)
  const disposal = id === '倒掉' ? disposalHint(s) || scrapHint(s) : ''
  const clearing =
    disposal &&
    s.hands.some((c) => ruinedBag(s, c)) &&
    s.hands.every((c) => !c || c.tool === '打包袋')
  const alertFromStaff = staffAlert(s, s.staff, net?.seat)
  const prepAlert = s.prepper ? staffAlert(s, s.prepper, net?.seat) : null
  const flyingIce = id === '暴锤' || id === '捶皮'
    ? s.hands.some(c => iceAtRim(c, s.time))
    : typeof id === 'number' && s.hands.some(c => c?.tool === '捣棒') && iceAtRim(s.slots[id], s.time)
  const splashRisk =
    id === '暴锤'
      ? Math.max(...s.hands.map(splashAmount))
      : typeof id === 'number' && s.hands.some((c) => c?.tool === '捣棒')
        ? splashAmount(s.slots[id])
        : 0
  const bayText = Object.hasOwn(bays, id) ? bayHint(s, id, pickCup?.number) : null
  // A frozen toast must not contradict a live countdown on the next frame.
  const standText = id === '接杯架' ? standHint(s) : null
  const repeated =
    msg &&
    ((msg === '自动切配中 · 可以离手' && (boardStop || !s.prep.board || !s.prep.cutter?.on)) ||
      equip?.includes(msg) ||
      bayText?.includes(msg) ||
      standText?.includes(msg) ||
      (id === '补水开关' && /^预订 \d+ 升/.test(msg)) ||
      /^第\d+杯余\d+秒/.test(msg))
  const thermal =
    (s.wings &&
      wings.includes(id) &&
      (warmHint(s.slots[id], s.time, true) ||
        (!s.slots[id] && '侧热垫 · 热饮料齐，敞口放杯'))) ||
    (!s.open && warmHint(watch, s.time, charging)) ||
    warmHint(s.hands[0], s.time) ||
    warmHint(s.hands[1], s.time)
  const quote = equipmentQuote(
    s,
    id === '五杯锤' && s.press && finePour() ? '偏心锤头' :
    id === '切柠檬' && finePour() ? '装电切' :
    id==='压盖开关'&&finePour()?'改装封膜':id === '珍珠搅拌器' && s.stirrer && finePour() ? '珍珠提篮器' : id,
  )
  const planLitres = id === '补水开关' ? plannedWater(s) : 0
  const facingJug = id === '壶座' || id === '大口阀'
  const jugWipe = facingJug && s.clean.jugSpill && s.hands.some((item) => item?.tool === '抹布')
  const booking = s.time < cutoff ? bookingHint(s, id) : ''
  tips.textContent =
    pearlWarning(s, id) +
    (quote ? quote + '\n' : '') +
    (booking ? booking + '\n' : '') +
    (net?.cover || '') +
    (net?.delay ? '联机延迟 · ' + (net.pendingAction() || '先看杯子和阀门，别连点') + '\n' : '') +
    (thermal ? thermal + '\n' : '') +
    callCaption(caller) +
    showDelivery(s, audio, running) +
    (peer ? handoffHint(s) : relief) +
    (now < until && msg && !repeated ? msg + '\n' : '') +
    (s.clean.hands.some(Boolean)
      ? s.clean.hands
          .map((dirty, i) => (dirty ? (i ? '右手' : '左手') : ''))
          .join('') +
        (s.clean.hands.every(Boolean) && !s.hands.some(Boolean)
          ? '待洗 · 对准右侧清洗站按空格一起洗\n'
          : '待洗 · 右侧清洗站\n')
      : '') +
    (String(id).startsWith('待交限')
      ? intakeStatus(s) +
        (id === '待交限0'
          ? '\n备料屏按用时接单 · Shift 左键 25 / 35 / 15 秒，右键 12 / 10 / 8 秒\nCtrl 左键留机动 15 / 30 / 60 / 0 秒，右键保口碑 · 直接点取消限流\n'
          : s.book.paced
            ? '\n五杯起的团单优先 · 只放单杯 · 直接点恢复普通限流\n'
            : '\n已接和预订照做 · Shift 点限额，团单交够杯数接一杯散单\n')
      : '') +
    (flyingIce ? '冰顶到杯口了 · 下棒会飞出一份冰，冰沙先核对茶量\n' : splashRisk
      ? '杯口太满 · 这一锤会溅出约 ' + Math.ceil(splashRisk) + ' ml\n'
      : '') +
    (tail && !warning ? tail + '\n' : feedback ? feedback + '\n' : '') +
    (disposal ? disposal + '\n' : '') +
    (pair?.pouring
      ? (twin
          ? [0, 1]
              .map((h) =>
                sameReceiver(s, twin, h)
                  ? (h ? '右青' : '左黄') +
                    ' ' +
                    Math.round(s.slots[twin.left + h].tea) +
                    ' ml' +
                    (twin.active[h] ? (h ? ' E 停' : ' Q 停') : ' 已停')
                  : (h ? '右' : '左') + '已换杯',
              )
              .join('　') +
            (twin.active.some(Boolean) ? ' · 松开全停' : ' · 松开空格')
          : '按住空格 · 左黄右青各倒一杯 · Shift 收细') + '\n'
      : pair
        ? '空格 · ' +
          (pair.taking ? '取' : '放') +
          '黄、青两垫的杯子 · 左右手各一杯\n'
        : '') +
    (crossingSpoon || (Number.isInteger(partnerDrop) && partnerDrop === id)
      ? '搭档正在落珠 · 橙垫先别挪杯或倒茶\n'
      : '') +
    (peerStation ? '搭档正在搬' + peerStation + '台\n' : '') +
    (prepAlert ? '小禾：' + prepAlert + '\n' : '') +
    (alertFromStaff ? '阿满：' + alertFromStaff + '\n' : '') +
    signedHint(id) +
    (basinStripHand(s) >= 0
      ? '按住 Shift 扫新空杯 · 贴签，西瓜饮顺手加瓜\n'
      : stackHand(s) >= 0
      ? '按住 Shift 扫空垫 · 摆杯' + (s.hands.some((c) => c?.tool === '标签') ? '贴签' : '加瓜') + '，跳过旧杯\n'
      : '') +
    (equip && !clearing
      ? equip + (s.hands.some((x) => x?.strip || x?.label) ? '\n' : '　')
      : '') +
    (warning
      ? '\n' +
        warning +
        (watch.until && watch.until <= s.teaDate
          ? ' · 杯内料先到期，重做'
          : ' · 可换用新茶，桶左排茶') +
        '\n'
      : '') +
    (liner ? liner + '\n' : '') +
    (odor &&
    (s.time < odorUntil ||
      id === '清果皮' ||
      id === '扎袋' ||
      id === '切瓜' ||
      id === '取瓜')
      ? odor + (collectionHint(s) ? ' · ' + collectionHint(s) : '') +
        (s.prepper?.active && s.prepper.autoClean ? '' : coach.cleanupKey()) + '\n'
      : '') +
    (s.hands.some(
      (x) =>
        x?.milk &&
        !x.tainted &&
        !recipe(x.label)?.hot &&
        !recipe(x.label)?.layered &&
        x.lid &&
        !(x.shakes >= 4),
    )
      ? '按住 Q 左手 / E 右手摇匀\n'
      : '') +
    (typeof id === 'number' && s.slots[id] && !tilted.some((x) => x != null)
      ? padPourHint(s, id, cam.position, peer)
      : '') +
    (s.hands.some(
      (c, h) =>
        c?.tool === '珍珠勺' &&
        c.count &&
        !c.drop &&
        s.hands[1 - h] &&
        !s.hands[1 - h].tool &&
        !s.hands[1 - h].lid,
    )
      ? (s.hands[0].tool ? 'Z 左勺倒右杯' : 'X 右勺倒左杯') + ' · 一次一勺\n'
      : '') +
    (s.hands.every((c) => c && !c.lid) &&
    !twin &&
    !tilted.includes('手中') &&
    (!blocked(s, 0, '手中') || !blocked(s, 1, '手中'))
      ? '倒到另一手 · ' +
        (!blocked(s, 0, '手中') ? 'Z 左倒右 ' : '') +
        (!blocked(s, 1, '手中') ? 'X 右倒左 ' : '') +
        '· Shift 细倒\n'
      : '') +
    (pickCup
      ? (s.hands[0] ? 'E 右手' : s.hands[1] ? 'Q 左手' : 'Q 左手 / E 右手') +
        (pickCup.red ? ' · 抽红盖第 ' : ' · 单取第 ') +
        pickCup.number +
        ' 杯，袋留台上\n'
      : Object.hasOwn(bays, id) &&
          s.bays[id]?.cups.length &&
          s.hands.includes(null)
        ? '对准杯盖按 Q / E 单取，点击提袋\n'
        : '') +
    (note ? note + '\n' : '') +
    (s.moving
      ? (benchBlock(s, id) ??
        '搬着' + s.moving + '台 · 瞄黄牌，滚轮横移，Shift＋滚轮前后 · F 放下')
      : (unpackHint(s, id) ??
          bayText ??
          rearHint(s, id) ??
          (loaderKeys.includes(id) ? loaderHint(s) : null) ??
          (id === '自动提篮' ? liftHint(s) : null) ??
          (reserveKeys.includes(id) ? reserveHint(s, id) : null) ??
          (id === '补水开关'
            ? (waterPlanHint(s) || (s.boiler.hold ? '恢复补水' : '停止补水，保留余水')) +
              (planLitres && planLitres !== s.boiler.limit ? '\nShift 点击，按预订烧 ' + planLitres + ' 升，改单后重设' : '') +
              ' · 每升 ' +
              centsPerLitre +
              ' 分 · 今晚扣 ¥' +
              (waterBill(s) / 100).toFixed(2)
            : id === '烧水机'
              ? s.boiler.on
                ? (s.boiler.limit != null ? '现有 ' + s.boiler.litres + (s.ledger.extraLitres ? ' 升 · 累计设定 ' : ' 升 · 预订 ') + s.boiler.limit + ' 升' : waterHint(s, 5)) + ' · 点此关机'
                : '点此烧水 · 泡茶 0.5～3 升，煮珍珠 2 升'
              : id === '泡茶' && !s.brew && s.steepedAt == null && !s.tea
                ? waterHint(
                    s,
                    s.hands.find((x) => x?.tool === '茶包')?.litres ?? 3,
                  )
                : null) ??
          (id === '扎袋'
            ? '厨余 ' +
              fill(s.bin) +
              '/' +
              binLimit +
              (s.bin.lemons ? ' · 废柠檬 ' + s.bin.lemons + ' 颗' : '') +
              ' · 空手扎袋，送后场'
            : null) ??
          (id === '读签秤' ? scaleHint(s) : null) ??
          (id === '定量壶嘴' ? dialHint(s) : null) ??
          (facingJug
            ? jugWipe && !s.jug?.running
              ? '按住擦壶座'
              : jugHint(s)
            : null) ??
          (typeof id === 'string' && id.startsWith('收备料款')
            ? '空手预收 · 每杯先付 2 元，超时退未交部分'
            : null) ??
          (typeof id === 'string' && id.startsWith('小叶接')
            ? '空手回复 · 开门前可以改'
            : null) ??
          (id === '算缺口'
            ? (s.phase === 'service' ? '明早' : '开门') +
              '预订 · 看缺货和补订款，按 Tab 比接单量'
            : null) ??
          (id === '货架感应'
            ? s.rack
              ? riskHint(s) || '查看库存和到货，再点算缺口'
              : '货架感应 ¥' + rackPrice + ' · 茶包、奶盒、整瓜、干珠与配送'
            : null) ??
          (id === '街坊作证' ? hostHint(s) : null) ??
          (id === '接单开关' && festival(s)
            ? festival(s).event + '百杯 · Shift + 点' +
              (festival(s).confirmed ? '暂缓' : '接单') +
              (festival(s).event === '撤场班组' ? ' · 全糖，须上架鲜奶茶、珍珠鲜奶茶' : ' · 须上架纯茶、鲜奶茶、珍珠鲜奶茶')
            : null) ??
          prepKeyHint(s, id) ??
          (id === '当班手环'
            ? s.bands
              ? '切换阿满和当班席位 · 切屏不停止记录' + (s.rushPrinter ? ' · Tab 找手中签杯' : ' · 加急印可找手中签杯')
              : '手环 ¥' + bandPrice + ' · 按左右手占用记录路程'
            : null) ??
          (id === '工位路程' ? '左键工位路程 · 右键看阀下到交接' : null) ??
          (id === '动线屏' && s.bands?.[s.monitor?.channel - 1]?.details
            ? '点屏返回手环热图'
            : null) ??
          (id === '接杯明细'
            ? '左键阿满接杯明细 · 右键小禾当班路程和受阻'
            : null) ??
          (id === '动线屏' && s.monitor?.details && !s.monitor.channel
            ? '点屏返回热图 · 右键明细查小禾'
            : null) ??
          (id === '动线屏'
            ? s.monitor
              ? s.monitor.channel ? '点屏切换本段和上段 · 各段色阶独立' : '左键切换本段和上段 · 右键看阿满工位用时'
              : '工牌动线屏 ¥42 · 安装后记录阿满、小禾步行与受阻'
            : null) ??
          (id === '动线留样'
            ? '保留本段，替换上段对照 · 日结照常累计'
            : null) ??
          (id === '请备料员'
            ? s.prepper
              ? '小禾 · ' +
                s.prepper.task +
                (s.prepper.lemonLoads
                  ? ' · 柠檬 ' + s.prepper.lemonLoads + ' 份'
                  : '') +
                ' · 上板 ' +
                (s.prepper.fruitLoaded ?? 0) +
                ' 颗，补瓜 ' +
                (s.prepper.fruitMoved ?? 0) +
                ' 份' +
                '\nShift 左键' +
                (s.prepper.cupDuty ? '停补杯' : '派她补杯') +
                ' · 已装 ' +
                (s.prepper.cupLoads || 0) +
                ' 包' +
                (s.prepper.doublePacks
                  ? ' · 双提 ' + s.prepper.doublePacks + ' 趟'
                  : '') +
                '\nShift 右键' +
                (s.prepper.cupOrders ? '停订杯' : '托管订杯和补杯') +
                ' · 缺 26 只订 ¥6.30 / 件'
              : '小禾 ¥24 / 班 · 左键接管洗切，' + (s.staff?.fruitRunner ? '接手送瓜' : '送瓜另开') + rehireHint(s, 'prepper', slips.selected(s, 'prepper'))
            : null) ??
          (id === '店员备瓜'
            ? (s.prepper
                ? '左键洗切瓜和柠檬 · 右键兼收货 · 已收 ' +
                  (s.prepper.received ?? 0) +
                  ' 箱 · 已上板 '
                : '按已接订单备瓜 · 手切或上机 · 已上板 ') +
              ((s.prepper ?? s.staff)?.fruitLoaded ?? 0) +
              ' 颗' +
              (s.prepper
                ? '\nShift 点切换收奶 · ' +
                  (s.prepper.milkDuty ? '小禾' : '自己') +
                  '搬 · 已入柜 ' +
                  (s.prepper.milkShelved ?? 0) +
                  ' 盒'
                : '')
            : null) ??
          (id === '店员管茶'
            ? (openingTeaHint(s) + '\n') + '左键管茶（有单排过期茶） · 右键订茶补架 · 已补 ' +
              (s.prepper?.teaShelved ?? 0) +
              ' 袋\nShift+右键切范围 · ' +
              (s.prepPage
                ? s.prepper?.teaQueue
                  ? '全队'
                  : '队首'
                : '需备料屏') +
              ' · 已清 ' +
              (s.prepper?.teaWaste ?? 0) +
              ' 次，装 ' +
              (s.prepper?.teaLoaded ?? 0) +
              ' 升份'
            : null) ??
          (id === '店员清皮'
            ? 'Shift 左键' + (s.prepper?.idleWipe ? '停' : '派') +
              '等客擦台 · G 清一次\n左键清皮兼收摊清洁，右键收纸板 · 已送 ' +
              (s.prepper?.trashBags ?? 0) +
              ' 袋 / ' +
              (s.prepper?.recycled ?? 0) +
              ' 张'
            : null) ??
          (id === '店员补瓜'
            ? (s.prepper
                ? 'Shift 左 / 右键分瓜到对应排签杯 · 已分 ' + (s.ledger.staffFruitCups || 0) + ' 杯 · 单击送瓜 · 已补 '
                : '优先接杯 · 空闲端盒送瓜 · 已补 ') +
              ((s.prepper ?? s.staff)?.fruitMoved ?? 0) +
              ' 份'
            : null) ??
          (id === '店员补冰'
            ? '左键三杯提桶 · 右键看签提桶，尾单差四份也补\n'+coolingStatus(s)+(s.staff?.coolOnce?' · Shift 右键取消':'')
            : null) ??
          stockHint(s, id) ??
          (id === '撤盘冲洗' ? trayHint(s) : null) ??
          (id === '切柠檬' ? citrusHint(s) + '\n' + motorHint(s) : null) ??
          (id === '柠檬片'
            ? s.citrus?.ready.length
              ? staleCitrus(s, s.citrus.ready[0])
                ? citrusHint(s)
                : '自切剩 ' +
                  s.citrus.ready.length +
                  ' 份 · 最早到期 ' +
                  clock(s.citrus.ready[0].until)
              : citrusWait(s)
                ? citrusWait(s) + ' · Shift 点击拆包 ¥1.20'
                : '拿杯拆包 ¥1.20 · 左侧可自切'
            : id === '捶皮'
              ? '沿壁两锤取香 · 中心用暴锤牌'
              : null) ??
          (Object.hasOwn(sealStations, id)
            ? sealHint(s, sealStations[id].bay)
            : null) ??
          (Object.hasOwn(strawStations, id)
            ? strawHint(s, strawStations[id].bay)
            : null) ??
          (id === '取餐复秤' ? scaleInfo(s) : null) ??
          (id === '撑袋架' ? openerHint(s) : null) ??
          (id === '整摞袋' ? '空手拿十只折袋 · 余袋放回，开袋才扣款' : null) ??
          (id === '店员装袋'
            ? '左键阿满装袋 · 右键左排双手接西瓜团单先放袋 ¥0.25\nShift 左键' +
              (s.staff?.rushDuty ? '停派临期先递' : '派阿满提紫牌团单直交') +
              '\nShift 右键' +
              (s.staff?.coldDuty
                ? '取消阿满备冰袋'
                : '派阿满给多杯预订冰沙备袋 ¥0.75 + 两份冰')
            : null) ??
          (id === 2 && nearTap ? s.staff.warmPrep
            ? (s.slots[2] ? '阿满要送回热饮，先腾出这格' : '阿满补珠中，留空等他送回加热')
            : s.wings && heating(s.slots[2], s.time) ? '阿满等绿灯再接手，别急着封杯'
            : s.wings && s.staff.portionDuty && !s.slots[2] ? '阀右热垫 · 热饮只差珍珠，阿满按学过的勺数补'
            : '阀右绿垫 · 阿满兼接，半成品放左边' : null) ??
          (id === '接杯区域'
            ? (s.blender?.stand
                ? '左键换排 · 右键' +
                  (s.staff?.collectStand ? '取消兼接杯架' : '让阿满兼接杯架')
                : '切换接杯 · 右排单杯 / 左排单杯 / 左排双手 / 右排双手') +
              (s.shaker?.feed ? ' · 左排＋双头' : '') +
              '\nShift+左键' +
              (s.staff?.nearTap ? '收回阀右绿垫' : '让阿满兼接阀右垫') +
              ' · Shift+右键' + (s.staff?.benchDuty ? '收回' : '兼接') +
              (worktop(spareBench(s)?.[0]) ?? '') + '空台'
            : null) ??
          (id === '排茶' ? '空手按住排主桶 · 松开即停 · 计入弃茶' : null) ??
          (id === '切配机' || (id === '切瓜' && s.prep.cutter?.on)
            ? cutterHint(s)
            : null) ??
          (id === '折签盒' || id === '补鞋印签' ? paperTrayHint(s, id) : null) ??
          (id === '急单先印'
            ? s.rushPrinter
              ? '先印急单，同期限先补退杯 · Tab 加数字筛选签夹' + (s.bands ? '和手中签杯' : ' · 配手环可查手中签杯')
              : '空手加装 · 急单不用等百杯印完'
            : null) ??
          (id === '标签机' ? pairLabelHint(s) : null) ??
          (id === '选签夹' ? [clipHint, pairLabelHint(s,printer.command())].filter(Boolean).join('\n') || null : null) ??
          (id === '标签机' &&
          !rescue &&
          s.hands.some((x) => x?.label && !x.label.void && !x.tainted) &&
          s.hands.some(
            (x) => x?.tool === '标签' && x.count === 1 && !x.strip[0].void,
          )
            ? '持杯手点换签 · 持签手点退签'
            : null) ??
          (id === '联动泵' ? pumpHint(s) : null) ??
          (id === '冰斗' ? doserHint(s) : null) ??
          (id === '杯签感应'
            ? s.clean.sensorSmear
              ? s.clean.cloth >= 12 && s.hands.some((x) => x?.tool === '抹布') ? '换布后再擦镜头' : '关阀后拿抹布按住擦镜头 · 空手点牌切换感应'
              : s.sensor && s.autoFeed
                ? '贴签放杯自启 · 见底时备茶已就绪，同杯续接，取走即停'
                : '点牌切换 · 贴签放杯自启，雪线用壶。关闭后可手动开阀'
            : null) ??
          (id === '茶阀' && !s.auto
            ? s.tapGrip
              ? s.tapGrip.seat === (net?.seat ?? 0) ? (s.trickle ? '细流 · 松开空格关阀' : 'Shift 收小 · 松开空格关阀') : '搭档正按着阀 · 点一下可关'
              : s.trickle
              ? '点一下关阀'
              : s.open
                ? '点一下关阀 · Shift + 点收小'
                : '按住空格放茶，松手关 · 点一下常开 · Shift 细流'
            : null) ??
          (clipFor(id)
            ? dock(s) === id
              ? '空手拿配方册 · 滚轮翻页 · 拿连签或贴签杯查配方'
              : '拿配方册点这里挂好'
            : null) ??
          feedHint(s, id) ??
          (s.shaker?.feed || s.shaker?.booking ? shakerHint(s, id) : null) ??
          (id === '封杯' ? lidHint(s) : null) ??
          (typeof id === 'number'
            ? (receiverHint(s, s.slots[id]) ??
              meltHint(s.slots[id], s.time) ??
              iceHintForCup(s.slots[id], s.time) ??
              foamHint(s.slots[id], s.time) ??
              snowHint(s.slots[id]))
            : null) ??
          (Number.isInteger(id) && worktop(id)
            ? worktop(id) + (s.staff?.active && s.staff.benchDuty && spareBench(s)?.includes(id)
                ? ' · 阿满兼接，自己暂放前先撤派'
                : ' · 空台暂放，搬回设备前先清台')
            : null) ??
          fruitHint(s, id) ??
          standText ??
          (id === '搅拌机'
            ? blenderHint(s)
            : id === '加装洗缸'
              ? rinseHint(s)
              : id === '冲洗搅拌机'
                ? cleanHint(s)
                : null) ??
          shakerHint(s, id) ??
          teaHint(s, id) ??
          hint ??
          '瞄准工位') +
        (id === '标签机' && !s.hands.some(Boolean)
          ? (s.foldTray ? ' · 停印后 F 整叠横移' : ' · F 空机横移')
          : modules.has(id) && !s.hands.some(Boolean)
            ? ' · F 双手搬台'
            : '')) +
    (readable && !readingScreen ? ' · 按住 L 细看屏幕' : '') +
    (id === '加瓜' && coolingHint(s) ? ' · '+coolingHint(s) : '') +
    (lotChoice ? ' · ' + lotChoice :
      id === '加瓜' && shortFruitHint(s) ? ' · ' + shortFruitHint(s) : '') +
    (!lotChoice && deadline != null && deadline > s.time
      ? ' · ' +
        ((typeof id === 'number' && cupWarning(s, s.slots[id])) ||
          clock(deadline) + ' 前用完')
      : '') +
    (c ? '　阀下 ' + Math.round(c.tea) + '/' + teaTarget(c) + ' ml' : '') +
    (s.open ? (s.trickle ? '　● 小流量' : '　● 正在放茶') : '') +
    (id !== '茶阀' && s.tapGrip?.seat === (net?.seat ?? 0) ? ' · 松空格关阀' : '') +
    (s.jug?.running && !facingJug
      ? '　● ' + jugWatch(s)
      : '')
  orders(focus)
  coach.fit()
  ticket(running, keys, page, weekly)
  callPanel.draw(running && s.phase === 'closed' && page === 0 && !weekly)
  printer.update(s, (last) => {
    if (!audio || !running) return
    feedSound ??= printerAudio(audio)
    feedSound(cam, s.printerNear, last)
  })
  atWindow.forEach((pose, i) => {
    const h = i % 2
    const c = i < 2 ? s.hands[h] : s.partner?.hands[h]
    const model = i < 2 ? heldCups[h] : peerCups[h]
    pose.id = null
    pose.bag = c?.tool === '打包袋'
    if (pose.bag) {
      const bag = i < 2 ? showBag.handles[h] : peerBags[h]
      const first = c.cups[0]?.label
      if (!bag?.visible || !first) return
      pose.id = first.id
      pose.n = first.n
      bag.localToWorld(pose.point.set(0, 0.453, 0))
      return
    }
    if (!c?.lid || !c.label || c.label.void || !model?.visible) return
    pose.id = c.label.id
    pose.n = c.label.n
    model.localToWorld(pose.point.set(0, i < 2 ? 0.14 : 0, 0))
  })
  r.render(scene, cam)
  if (graphicsState === 'restoring' && !r.getContext().isContextLost())
    finishRecovery()
  if (running || net || cam.zoom !== 1) requestShopFrame()
}
requestAnimationFrame(frame)

function padPourHint(s, id, position, peer) {
  const jug = s.hands.find((x) => x?.tool === '定量奶壶' && x.count)
  const risk = jug && milkRisk(s, s.slots[id], jug.until)
  if (risk) return risk + ' · 按签会跳过\n'
  if (s.jug?.scales && s.hands.some((c) => c?.tool === '分茶壶')) {
    const error = scaleError(s, id)
    if (error) return '读签秤 · ' + error + '\n'
    const c = s.slots[id]
    return (
      '读签秤 · 还差 ' +
      Math.ceil(teaTarget(c) - c.tea - 1e-8) +
      ' ml · 按住分茶到灯条亮满\n'
    )
  }
  const c = s.slots[id]
  // Let the missing-ingredient hint take precedence over a conflicting
  // instruction to pour. Players can still choose to break the layers.
  if (
    s.partner?.hands.some((item) => item?.drop?.pad === id) ||
    (recipe(c?.label)?.layered &&
      !c.label.void &&
      ((c.pearls || 0) < (recipe(c.label).pearls || 0) || !floatBase(c)))
  )
    return ''
  const left = !blocked(s, 0, id),
    right = !blocked(s, 1, id)
  if (
    !(left || right) ||
    pourObstruction(position, pads[id], peer, s.staff, s.prepper)
  )
    return ''
  return (
    '按住 ' +
    (left && right ? 'Q 左手 / E 右手' : left ? 'Q 左手' : 'E 右手') +
    (s.hands.some(pouringMilk) ? '纯奶每杯接到 130 ml 停' : '分茶') + ' · 加按 Shift 细倒，松开停\n'
  )
}
