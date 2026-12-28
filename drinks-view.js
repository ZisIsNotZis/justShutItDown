import { morningMilkHint } from './opening-milk.js'
import { blackTeaView } from './black-tea-view.js'
import { blackStations, blackHint } from './black-tea.js'
import { fixedBlocks } from './shop-shell.js'
import { reach as offerReach } from './handoff.js'
import { milkRisk, cartonRisk } from './pickup.js'
import { milkSlots, nextCarton, jugDeadline, openedLife } from './milk-lots.js'
import { menuFaces } from './counter-controls.js'
import { potAlert, pearlEvents } from './pot-alert.js'
import { stationAudio } from './station-audio.js'
import { tipHint, tipMissing, tipDutyHint } from './sugar-tip.js'
import { bottleX, rackZ, rackY } from './bottle-motion.js'
import { lessonHint } from './staff-pearls.js'
import * as T from 'three'
import { beadsPerScoop, beadPose, potMotion, stirSound } from './pot-motion.js'
import { alternatives, availableSuggestion, signHint } from './suggestions.js'
import { meterView } from './milk-meter-view.js'
import { milkLimitHint, pearlLimitHint } from './daily-limit.js'
import { meterHint } from './milk-meter.js'
import { headPrice, sugarHint } from './sugar-head.js'
import { dryView } from './pearl-stock-view.js'
import { pearlHint } from './pearl-stock.js'
import {
  syrupExpired,
  syrupDate,
  syrupDays,
  doses,
  rackSize,
  exchangeHint,
} from './syrup.js'
import { milkView } from './milk-view.js'
import { canDrainMilk, milkHint, cartonMl, cartonChoice } from './milk-stock.js'
import { heldPearlTray, heldLadle } from './ladle-view.js'
import {
  menu,
  rear,
  potInfo,
  customRecipes,
  trayInfo,
  trayHeld,
  ladleTime,
  traySize,
  stirrerPrice,
  pearlLiftPrice,
  strainSeconds,
} from './drinks.js'
export { rear }
export function drinksView(
  scene,
  box,
  round,
  sign,
  cam,
  meterHands,
  ladles,
  trayHandles,
  milkHands,
  dryHands = [],
  bottleHands = [],
) {
  const ink = 0x14483f,
    ivory = 0xffecd5
  const plate = (id, x, y, z, w, h, bg, fg, action) => {
    const mesh = sign(id, x, y, z, w, h, bg, fg, action)
    mesh.rotation.y = Math.PI
    return mesh
  }
  fixedBlocks(scene, (box) => {
    box(0.87, 0.43, 3.21, 3.44, 0.86, 0.66, ink)
    box(0.87, 0.88, 3.21, 3.54, 0.065, 0.7, 0xc5d4cb)
    for (let j = 0; j < 5; j++) {
      const x = -0.48 + j * 0.68
      box(x, 0.438, 2.87, 0.66, 0.78, 0.042, 0xd2e1cf)
      box(x, 0.718, 2.834, 0.22, 0.032, 0.041, ink)
    }
  })
  plate(
    '一 口 瓜 田    /    鲜 奶 茶 档',
    0.86,
    2.19,
    3.47,
    3.32,
    0.32,
    '#b63023',
    '#fff4cd',
  )
  plate(
    '清锅 / 弃余料',
    1.62,
    0.616,
    2.83,
    0.56,
    0.124,
    '#ac3926',
    '#fff7e6',
    '清锅',
  )
  const showBlack = blackTeaView(box, round, plate)
  const showDry = dryView(cam, box, plate, dryHands)
  const x = rear.珍珠锅
  round(x, 1.066, 3.18, 0.272, 0.31, 0xb64a32, '珍珠锅')
  round(x, 1.225, 3.18, 0.291, 0.035, ink, '珍珠锅')
  const sizes = ['整锅 6 份', '半锅 3 份'].map((v, i) =>
    plate(
      v,
      x,
      0.792,
      2.79,
      0.57,
      0.125,
      i ? '#146154' : '#22527b',
      '#fff4d1',
      '珍珠份量',
    ),
  )
  const motorSigns = [
    '搅拌器 ¥' + stirrerPrice,
    '提篮 ¥' + pearlLiftPrice,
    '自动提篮',
  ].map((v, i) =>
    plate(
      v,
      x,
      0.423,
      2.79,
      0.57,
      0.13,
      i ? '#146154' : '#85411c',
      '#fff4d1',
      '珍珠搅拌器',
    ),
  )
  const motor = [
    box(x, 1.25, 3.46, 0.07, 0.67, 0.06, ink),
    box(x, 1.546, 3.32, 0.09, 0.055, 0.31, ink),
    round(x, 1.505, 3.18, 0.086, 0.125, 0xe7ac44),
  ]
  const liftPosts = [-1, 1].map((side) => {
    const px = x + side * 0.302
    return {
      body: box(px, 1.225, 3.18, 0.051, 0.245, 0.078, 0x12665c),
      rod: box(px, 1.32, 3.18, 0.026, 0.18, 0.03, 0xc6d5ce),
      fork: box(px - side * 0.035, 1.24, 3.18, 0.106, 0.028, 0.045, 0xffb136),
    }
  })
  const paddle = box(x, 1.272, 3.18, 0.34, 0.056, 0.039, ivory)
  const lid = round(x, 1.263, 3.18, 0.294, 0.054, ivory, '珍珠锅')
  const knob = round(x, 1.324, 3.18, 0.065, 0.085, ink, '珍珠锅')
  const spoon = box(x, 1.367, 3.18, 0.041, 0.34, 0.036, 0xe5974e, '珍珠锅')
  const rails = [-1, 1].map((side) => {
    box(x + side * 0.261, 1.307, 3.18, 0.029, 0.232, 0.038, 0x497479, '珍珠锅')
    return box(
      x + side * 0.232,
      1.24,
      3.18,
      0.086,
      0.031,
      0.049,
      0xe7ac44,
      '珍珠锅',
    )
  })
  const sieve = round(x, 1.24, 3.18, 0.229, 0.044, 0xb4cdcd, '珍珠锅')
  const sieveHandle = box(x, 1.24, 2.875, 0.053, 0.045, 0.25, ink, '珍珠锅')
  const drips = Array.from({ length: 9 }, (_, i) =>
    round(
      x + 0.152 * Math.cos(i * 2.4),
      1.26,
      3.18 + 0.152 * Math.sin(i * 2.4),
      0.009,
      0.035,
      0x8ee6ee,
    ),
  )
  const crystals = Array.from({ length: 12 }, (_, i) =>
    box(
      x + 0.14 * Math.cos(i * 2.4),
      1.273,
      3.18 + 0.14 * Math.sin(i * 2.4),
      0.028,
      0.018,
      0.026,
      0xffc06b,
    ),
  )
  const liquid = round(x, 1.246, 3.18, 0.236, 0.012, 0xb06937, '珍珠锅')
  const pearls = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.019, 1),
    new T.MeshStandardMaterial({ color: 0x421924, roughness: 0.24 }),
    6 * beadsPerScoop,
  )
  pearls.position.set(x, 1.265, 3.18)
  pearls.frustumCulled = false
  scene.add(pearls)
  const bead = new T.Vector3(),
    transform = new T.Matrix4()
  const blade = box(x, 1.27, 3.18, 0.068, 0.068, 0.02, 0xffcc75)
  const foam = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.011, 0),
    new T.MeshStandardMaterial({ color: 0xffd799 }),
    24,
  )
  foam.frustumCulled = false
  foam.position.set(x, 1.25, 3.18)
  scene.add(foam)
  const bx = 2.25,
    tray = '珍珠盒'
  // Keep the worktop underneath free for any movable station.
  const lift = 0.49
  box(bx, 1.38, 3.19, 0.57, 0.044, 0.54, ink)
  for (const side of [-1, 1])
    box(bx + side * 0.257, 1.14, 3.44, 0.034, 0.464, 0.038, ink)
  const hands = [-1, 1].map((side) => {
    const model = heldLadle(cam, box, round)
    model.group.position.set(side * 0.22, -0.178, -0.58)
    model.group.rotation.x = 0.46
    ladles.push(model.group)
    return model
  })
  const boxes = [-1, 1].map((side) =>
    heldPearlTray(cam, box, round, side, false, trayHandles),
  )
  plate(
    '端盒 / 放回',
    bx,
    1.76,
    2.924,
    0.49,
    0.115,
    '#efbc59',
    '#341420',
    '端珠盒',
  )
  const shell = [
    box(bx, 1.017 + lift, 3.16, 0.47, 0.209, 0.435, 0x83ada9, tray),
    box(bx, 1.127 + lift, 3.16, 0.49, 0.025, 0.455, ivory, tray),
    box(bx, 1.14 + lift, 3.16, 0.44, 0.012, 0.405, ink, tray),
  ]
  plate(
    '洗盒 / 弃余料',
    bx,
    0.616,
    2.83,
    0.52,
    0.124,
    '#ac3926',
    '#fff7e6',
    '洗珍珠盒',
  )
  const traySigns = [
    '按住分装',
    '余一勺',
    '余两勺',
    '三勺满盒',
    '洗盒',
    '到期 · 洗盒',
  ].map((label, i) =>
    plate(
      '珍珠盒 · ' + label,
      bx,
      1.035 + lift,
      2.924,
      0.49,
      0.125,
      i >= 4 ? '#a82e25' : '#155148',
      '#fff4d1',
      tray,
    ),
  )
  const portions = Array.from({ length: traySize }, (_, i) =>
    Array.from({ length: 6 }, (_, j) =>
      round(
        bx + (i - 1) * 0.122 + ((j % 2) - 0.5) * 0.059,
        1.16 + lift,
        3.16 + (Math.floor(j / 2) - 1) * 0.083,
        0.032,
        0.043,
        0x391825,
        tray,
      ),
    ),
  )
  const bowl = round(0, 0, 0, 0.086, 0.047, ivory)
  const load = round(0, 0, 0, 0.072, 0.035, 0x391825)
  const handle = box(0, 0, 0, 0.033, 0.034, 0.304, 0xe5974e)
  handle.rotation.x = 0.45
  const showMeter = meterView(cam, box, round, plate, meterHands)
  const showMilk = milkView(scene, cam, box, sign, milkHands)
  const drain = plate(
    '撤奶',
    0.63,
    1.28,
    2.858,
    0.17,
    0.107,
    '#ab3721',
    '#ffefde',
    '撤余奶',
  )
  const milk = rear.鲜奶
  box(milk, 1.208, 3.16, 0.43, 0.58, 0.41, 0x357c9c, '鲜奶')
  box(milk, 1.219, 2.94, 0.29, 0.444, 0.036, ink, '鲜奶')
  const level = box(milk + 0.101, 1.22, 2.914, 0.06, 0.4, 0.02, ivory, '鲜奶')
  for (let i = 1; i <= 6; i++)
    box(
      milk + 0.072,
      1.02 + (i * 0.4) / 6,
      2.9,
      0.028,
      0.005,
      0.008,
      0xffd66b,
      '鲜奶',
    )
  const sugar = rear.糖泵
  const tag = plate(
    '开瓶日期',
    sugar,
    1.251,
    2.861,
    0.51,
    0.12,
    '#155148',
    '#fff4d1',
    '糖泵',
  )
  let dateText
  round(sugar, 1.118, 3.16, 0.127, 0.41, ivory, '糖泵')
  const syrup = round(sugar, 1.118, 3.16, 0.14, 0.41, 0xd69032, '糖泵')
  plate(
    '备用糖瓶 · 取还',
    -0.47,
    0.756,
    2.79,
    0.63,
    0.13,
    '#85411c',
    '#fff4d1',
    '糖瓶架',
  )
  box(-0.47, 0.354, 2.76, 0.65, 0.035, 0.18, ink, '糖瓶架')
  const bottles = Array.from({ length: rackSize }, (_, i) => {
    const x = bottleX(i)
    return [
      round(x, rackY, rackZ, 0.058, 0.236, 0xd69032, '糖瓶架'),
      round(x, rackY + 0.14, rackZ, 0.032, 0.044, ink, '糖瓶架'),
    ]
  })
  const exchangeSigns = ['加急换糖 ¥1', '糖浆配送中', '白瓶换整瓶'].map(
    (label, i) =>
      plate(
        label,
        0.21,
        0.235,
        2.72,
        0.59,
        0.128,
        i === 2 ? '#11753a' : '#85411c',
        '#fff4d1',
        i ? '糖浆交接' : '加急换糖',
      ),
  )
  box(0.21, 0.334, 2.76, 0.65, 0.035, 0.18, ink, '糖浆交接')
  const dock = Array.from({ length: rackSize }, (_, i) => {
    const x = 0.21 + (i - (rackSize - 1) / 2) * 0.126
    return [
      round(x, 0.46, 2.76, 0.058, 0.216, 0xd69032, '糖浆交接'),
      round(x, 0.59, 2.76, 0.032, 0.044, ink, '糖浆交接'),
    ]
  })
  const held = [-1, 1].map((side) => {
    const bottle = new T.Group()
    bottleHands.push(bottle)
    cam.add(bottle)
    const body = round(0, 0, 0, 0.075, 0.29, 0xd69032, null, bottle)
    const cap = round(0, 0.164, 0, 0.044, 0.048, ink, null, bottle)
    let previous, changedAt
    return (s, h) => {
      const item = s.hands[h]
      bottle.visible = item?.tool === '糖瓶'
      if (!bottle.visible) {
        previous = null
        return
      }
      const colour = item.expired ? 0xb23a20 : item.count ? 0xd69032 : ivory
      if (colour !== previous) changedAt = s.time
      previous = colour
      const lift = 1 - T.MathUtils.smoothstep(s.time - changedAt, 0, 0.21)
      const t = offerReach(s, h, true)
      bottle.position.set(
        side * (0.235 - 0.075 * t),
        -0.236 + 0.065 * t - 0.09 * lift,
        -0.59 - 0.12 * t - 0.06 * lift,
      )
      bottle.rotation.z = side * (0.05 + 0.14 * lift)
      cap.material.color.setHex(item.expired ? 0xc42b13 : ink)
      body.material.color.setHex(colour)
    }
  })

  round(sugar, 1.384, 3.16, 0.046, 0.16, ink, '糖泵')
  box(sugar, 1.165, 3.014, 0.122, 0.306, 0.018, ink, '糖泵')
  for (const [name, where] of Object.entries(rear)) {
    plate(name, where, 1.07, 2.864, 0.48, 0.14, '#155148', '#fff4d1', name)
  }
  const stages = Object.fromEntries(
    Object.entries({
      empty: '空锅 · 点此开煮',
      stirring: '自动搅拌中',
      stirred: '已搅开 · 沸煮中',
      boiling: '沸煮 · 按住搅拌',
      rest: '焖制中',
      drain: '点锅提篮',
      straining: '挂篮沥水中',
      coating: '按住锅 · 拌糖',
      folding: '自动拌糖中',
      clumped: '结团 · 清锅',
      ready: '出锅 · 持杯舀取',
      expired: '到期 · 清锅',
      dirty: '清锅',
    }).map(([stage, title]) => [
      stage,
      plate(title, x, 1.665, 3.21, 0.88, 0.135, '#ffcf6b', '#203535', '珍珠锅'),
    ]),
  )
  plate(
    '空手开盒 · 持杯加奶',
    milk,
    1.681,
    3.21,
    0.59,
    0.119,
    '#155148',
    '#fff4d1',
    '鲜奶',
  )
  plate(
    '半糖一泵 · 全糖两泵',
    sugar,
    1.681,
    3.21,
    0.62,
    0.119,
    '#155148',
    '#fff4d1',
    '糖泵',
  )
  const dairySigns = [
    '奶糖 · 自己加',
    '奶糖 · 阿满加',
    '阿满 · 开奶换糖',
    '阿满 · 补珍珠',
    '阿满 · 珍珠奶糖',
    '珍珠奶糖 · 换料',
  ].map((text, i) =>
    plate(
      text,
      milk,
      1.88,
      3.11,
      0.59,
      0.157,
      i ? '#087056' : '#285776',
      '#fff8cd',
      '店员奶糖',
    ),
  )
  const readerSigns = [
    '读签头 ¥' + headPrice,
    '读签补糖',
    '瓶空 · 换糖',
    '过期 · 换糖',
  ].map((text, i) =>
    plate(
      text,
      sugar,
      1.88,
      3.11,
      0.58,
      0.157,
      ['#874421', '#087056', '#bd3528', '#ad3022'][i],
      '#fff8cd',
      '读签头',
    ),
  )
  const scanner = box(sugar, 1.88, 3.18, 0.61, 0.2, 0.12, ink, '读签头')
  const lamps = [-0.19, 0.19].map((dx) =>
    box(sugar + dx, 1.771, 3.135, 0.14, 0.024, 0.06, 0xffc137, '读签头'),
  )
  let heard
  const switches = Object.entries(menu)
    .filter(([, r]) => !r.blended)
    .map(([key, r]) => {
      const card = (text, bg, fg, id) =>
        plate(text, ...menuFaces[key], bg, fg, id + key)
      const on = card(
        r.name + ' ¥' + r.price / 100 + '  茶 ' + r.tea + ' ml',
        '#fff1c2',
        '#1d423d',
        '下架',
      )
      const off = card(r.name + ' · 已下架', '#a82e25', '#fff1c2', '上架')
      const signs = alternatives[key].map((to) => [
        to,
        card(r.name + ' → ' + menu[to].name, '#943525', '#fff1c2', '上架'),
      ])
      return (s) => {
        const next = availableSuggestion(s, key)
        off.visible = !!s.book.off?.[key] && !next
        on.visible = !s.book.off?.[key]
        on.showRemaining(s.book.remaining?.[key])
        for (const [to, sign] of signs) sign.visible = to === next
      }
    })
  plate('Shift 点在售限量 · 点红牌推荐', -0.465, 1.09, 3.24, 0.67, 0.158)
  let lastStage, lastStroke, potBus
  const bubbles = potAlert()
  const pearlBell = pearlEvents()
  return (s, audio, camera) => {
    if (audio) {
      potBus ??= stationAudio(audio)
      potBus.locate(camera, x, 3.18)
      bubbles(s, audio, potBus.input)
    }
    showDry(s)
    dairySigns.forEach(
      (m, i) =>
        (m.visible =
          !!s.staff &&
          (s.staff.openCartons ? 2 : Number(!!s.staff.dairy)) +
            (s.staff.portionDuty ? 3 : 0) ===
            i),
    )
    const { reader, left, lastRead } = s.syrup
    const expired = syrupExpired(s)
    const text = syrupDate(s)
    if (text !== dateText) {
      dateText = text
      const map = tag.material.map,
        canvas = map.image,
        ctx = canvas.getContext('2d')
      const lastDay =
        s.syrup.opened != null && s.day === s.syrup.opened + syrupDays - 1
      ctx.fillStyle = expired ? '#ad3022' : lastDay ? '#ffd35d' : '#14584d'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = lastDay ? '#502f19' : '#fff4d1'
      ctx.fillText(
        text,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.96,
      )
      map.needsUpdate = true
    }
    scanner.visible = !!reader
    readerSigns.forEach(
      (m, i) => (m.visible = i === (!reader ? 0 : expired ? 3 : left ? 1 : 2)),
    )
    const recent = lastRead?.day === s.day && s.time - lastRead.at < 0.55
    lamps.forEach((m, i) => (m.visible = !!recent && i < lastRead.count))
    if (audio && recent && heard !== lastRead.seq) {
      heard = lastRead.seq
      for (let i = 0; i < lastRead.count; i++) {
        const osc = audio.createOscillator(),
          amp = audio.createGain(),
          at = audio.currentTime + 0.07 + i * 0.105
        osc.frequency.value = 850 + i * 320
        amp.gain.setValueAtTime(0.08, at)
        amp.gain.exponentialRampToValueAtTime(0.001, at + 0.085)
        osc.connect(amp).connect(audio.destination)
        osc.start(at)
        osc.stop(at + 0.09)
      }
    }
    syrup.scale.y = s.syrup.left / doses
    syrup.visible = !!s.syrup.left
    syrup.position.y = 0.913 + 0.205 * syrup.scale.y
    const d = s.syrup.delivery
    const stage = !d ? 0 : s.time < d.at ? 1 : 2
    exchangeSigns.forEach((m, i) => (m.visible = i === stage))
    dock.forEach(
      ([body, cap], i) =>
        (body.visible = cap.visible = stage === 2 && i < d.left),
    )
    bottles.forEach(([body, cap], i) => {
      body.visible = cap.visible = i < s.syrup.full + s.syrup.empty
      body.userData.id = cap.userData.id =
        i < s.syrup.full ? '糖瓶架' : '白糖瓶'
      body.material.color.setHex(i < s.syrup.full ? 0xd69032 : ivory)
    })
    held.forEach((draw, h) => draw(s, h))
    showBlack(s)
    switches.forEach((draw) => draw(s))
    const p = s.kitchen.pot
    sizes.forEach((m, i) => (m.visible = i === Number(!!s.halfPot)))
    motorSigns.forEach(
      (m, i) => (m.visible = i === (s.pearlLift ? 2 : Number(!!s.stirrer))),
    )
    motor.forEach((m) => (m.visible = !!s.stirrer))
    const straining = p.stage === 'straining',
      coating = p.stage === 'coating'
    const remaining = straining ? p.strainedAt - s.time : 0
    const height = straining
      ? 0.153 *
        Math.max(
          0,
          Math.min(1, (strainSeconds(p) - remaining) / 0.21, remaining / 0.19),
        )
      : 0
    for (const { body, rod, fork } of liftPosts) {
      body.visible = rod.visible = fork.visible = !!s.pearlLift
      fork.position.y = 1.24 + height
      rod.position.y = fork.position.y - 0.09
    }
    for (const rail of rails) {
      rail.visible = straining
      rail.position.y = 1.24 + height
    }
    sieve.visible = sieveHandle.visible = straining
    sieve.position.y = sieveHandle.position.y = 1.24 + height
    drips.forEach((drop, i) => {
      const phase = (s.time * 3.8 + i * 0.37) % 1
      drop.visible =
        height > 0.06 && remaining > 0.24 && phase < Math.min(0.93, remaining)
      drop.position.y = 1.24 + height * (1 - phase)
    })
    const motion = potMotion(s)
    const currentStroke = p.foldAt ?? p.last
    if (audio && lastStage && motion.grip && currentStroke !== lastStroke)
      stirSound(
        audio,
        p.foldAt != null,
        p.foldAt != null ? p.folds : p.stirs,
        potBus.input,
      )
    lastStroke = currentStroke
    crystals.forEach((m, i) => {
      const amount = Math.max(0, Math.min(1, 2 - motion.folds - (i % 2)))
      m.visible =
        motion.folds < 2 && (coating || p.stage === 'ready') && amount > 0
      if (!m.visible) return
      m.scale.setScalar(amount)
      const angle = i * 2.4 + motion.swirl
      const radius = (0.052 + 0.013 * i) * (p.left > 3 ? 1 : 0.72)
      m.position.set(
        x + radius * Math.cos(angle),
        1.291 + 0.13 * Math.max(0, 1 - (s.time - p.strainedAt) * 5),
        3.18 + radius * Math.sin(angle),
      )
    })
    paddle.visible = !!s.stirrer && motion.show
    paddle.rotation.y = -motion.angle
    const title =
      coating && s.stirrer
        ? 'folding'
        : p.stage === 'boiling'
          ? p.stirs >= 3
            ? 'stirred'
            : s.stirrer
              ? 'stirring'
              : 'boiling'
          : p.stage
    for (const [key, m] of Object.entries(stages))
      m.visible = !s.cartons?.珍珠锅 && key === title
    const event = audio && pearlBell(s)
    if (event === 'lift') {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        at = audio.currentTime
      osc.frequency.setValueAtTime(660, at)
      osc.frequency.setValueAtTime(880, at + 0.12)
      osc.frequency.setValueAtTime(660, at + 0.24)
      gain.gain.setValueAtTime(0.045, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.48)
      osc.connect(gain).connect(potBus.input)
      osc.start(at)
      osc.stop(at + 0.5)
    }
    if (event === 'drained') {
      const tone = audio.createOscillator(),
        gain = audio.createGain(),
        at = audio.currentTime
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(1180, at)
      tone.frequency.exponentialRampToValueAtTime(530, at + 0.085)
      gain.gain.setValueAtTime(0.065, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.19)
      tone.connect(gain).connect(potBus.input)
      tone.start(at)
      tone.stop(at + 0.2)
    }
    if (event === 'ready') {
      for (const [delay, hz] of [
        [0, 988],
        [0.15, 1318],
      ]) {
        const osc = audio.createOscillator(),
          gain = audio.createGain(),
          at = audio.currentTime + delay
        osc.frequency.setValueAtTime(hz, at)
        gain.gain.setValueAtTime(0.045, at)
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.23)
        osc.connect(gain).connect(potBus.input)
        osc.start(at)
        osc.stop(at + 0.24)
      }
    }
    lastStage = p.stage
    lid.visible = knob.visible = p.stage === 'rest'
    spoon.visible =
      motion.show &&
      (s.stirrer || !motion.boiling || p.stirs < 3 || motion.grip)
    const r = s.stirrer ? 0 : 0.135
    spoon.position.set(
      x + r * Math.cos(motion.angle),
      1.376,
      3.18 + r * Math.sin(motion.angle),
    )
    spoon.rotation.x = s.stirrer ? 0 : -0.36
    spoon.rotation.z = s.stirrer ? 0 : -0.18 * Math.cos(motion.angle)
    blade.visible = spoon.visible && !s.stirrer
    blade.position
      .set(0, -0.113, 0)
      .applyEuler(spoon.rotation)
      .add(spoon.position)
    blade.rotation.y = -motion.angle
    liquid.visible =
      motion.boiling ||
      straining ||
      p.stage === 'drain' ||
      p.stage === 'clumped'
    foam.visible = motion.boiling
    if (foam.visible) {
      for (let i = 0; i < foam.count; i++) {
        const t = (s.time * (2.5 + (i % 4) * 0.17) + i * 0.37) % 1
        const r = 0.218 - 0.025 * (i % 3),
          a = i * 2.4 + motion.swirl
        transform.makeScale(1 - t, 1 - t, 1 - t)
        transform.setPosition(r * Math.cos(a), 0.065 * t, r * Math.sin(a))
        foam.setMatrixAt(i, transform)
      }
      foam.instanceMatrix.needsUpdate = true
    }
    pearls.count = p.left * beadsPerScoop
    pearls.visible = pearls.count > 0 && p.stage !== 'rest'
    if (pearls.visible) {
      for (let i = 0; i < pearls.count; i++) {
        beadPose(i, p, motion, s.time, straining ? height + 0.019 : 0, bead)
        pearls.setMatrixAt(i, transform.makeTranslation(bead.x, bead.y, bead.z))
      }
      pearls.instanceMatrix.needsUpdate = true
      pearls.material.color.setHex(
        p.stage === 'ready'
          ? 0x69321f
          : p.stage === 'clumped'
            ? 0x301927
            : 0x471f26,
      )
    }
    hands.forEach((m, h) => m.show(s.hands[h]))
    const t = s.kitchen.tray
    const status = !t
      ? 0
      : t.stage === 'dirty'
        ? 4
        : t.stage === 'expired'
          ? 5
          : t.left
    boxes.forEach((show, h) => show(s, s.hands[h]))
    const away = trayHeld(s)
    shell.forEach((m) => (m.visible = !away))
    traySigns.forEach((m, i) => (m.visible = !away && i === status))
    portions.forEach((row, i) =>
      row.forEach((m) => (m.visible = !away && i < (t?.left ?? 0))),
    )
    bowl.visible = load.visible = handle.visible = !!t?.landing
    if (t?.landing) {
      const u = 1 - (t.landing - s.time) / ladleTime
      const dx = x + (bx + (t.left - 1) * 0.122 - x) * u
      const y = 1.29 + (lift - 0.102) * u + 0.245 * Math.sin(Math.PI * u)
      bowl.position.set(dx, y, 3.14)
      load.position.set(dx, y + 0.028, 3.14)
      handle.position.set(dx, y + 0.076, 2.956)
    }
    showMeter(s)
    showMilk(s)
    const milkRemaining = s.kitchen.milkUntil - s.time
    drain.visible = canDrainMilk(s)
    level.scale.y = s.kitchen.milk / cartonMl
    level.position.y = 1.02 + level.scale.y * 0.2
    level.material.color.set(
      milkRemaining <= 0 ? 0xaa7755 : milkRemaining <= 15 ? 0xffad25 : ivory,
    )

    return motion.grip ? spoon : null
  }
}
export function rearHint(s, id) {
  if (blackStations.includes(id)) return blackHint(s, id)
  if (id === '定量奶壶') return meterHint(s)
  if (typeof id === 'string' && id.startsWith('上架'))
    return signHint(s, id.slice(2))
  if (typeof id === 'string' && id.startsWith('下架')) {
    const key = id.slice(2)
    const n = s.book.remaining?.[key]
    const name = menu[key].name
    if (s.phase !== 'service') return '空手点击下架' + name + ' · 开门后可限售'
    const next = n === 4 ? '取消限售' : '改为再接 ' + ((n ?? 0) + 1) + ' 杯'
    return name + (n == null ? '' : n ? '单款限 ' + n + ' 杯' : '已售罄') +
      (menu[key].milk ? ' · Shift 左键' + next + ' · ' + milkLimitHint(s.book) : ' · Shift 左键' + next) +
      (menu[key].pearls ? ' · ' + pearlLimitHint(s.book) + ' · 左键下架' : ' · 直接点下架')
  }
  if (['干珠架', '赊干珠', '订干珠', '收干珠'].includes(id))
    return pearlHint(s, id)
  if (id === '端珠盒')
    return trayHeld(s) ? '端盒手点这里放回' : '先分装，再端盒到前台扫杯'
  if (id === '珍珠盒') return trayInfo(s)
  if (milkSlots.includes(id))
    return s.hands.some((c) => c?.tool === '奶盒')
      ? '持盒点此入柜'
      : cartonChoice(s, id)
  if (id === '奶架') {
    const extra = morningMilkHint(s)
    if (extra) return milkHint(s, id) + '\n' + extra
  }
  if (id === '订奶' && s.prepper)
    return (
      milkHint(s, id) +
      (s.prepper.milkOrders
        ? '\n小禾代订 · Shift 右键停订，继续收奶'
        : '\nShift 左键派小禾订奶兼收奶')
    )
  if (['收奶', '订奶', '订小奶', '奶架'].includes(id)) return milkHint(s, id)
  if (id === '珍珠份量')
    return (
      (s.halfPot ? '半锅 3 份 · 1 袋 1 升' : '整锅 6 份 · 2 袋 2 升') +
      ' · 空锅点此切换' +
      (s.prepper
        ? s.prepper.potDuty
          ? '\n小禾煮珠 · Shift 右键收回'
          : '\nShift 左键派小禾煮珠'
        : '')
    )
  if (id === '珍珠搅拌器')
    return s.pearlLift
      ? '自动搅拌提篮 · 两声出锅，空锅手洗'
      : s.stirrer
        ? '三声提篮 · 空锅 Shift 点击装自动提篮 ¥' + pearlLiftPrice
        : '空锅安装 · 开煮自动搅，焖好响铃'
  if (id === '珍珠锅') return potInfo(s)
  if (id === '撤余奶')
    return (s.kitchen.milkUntil > s.time + 15 ? '现单都用不上 · ' : '') +
      '空手弃掉柜内 ' + s.kitchen.milk + ' ml · 不开新盒'
  if (id === '鲜奶' && s.kitchen.milk) {
    for (const cup of s.hands) {
      const risk = milkRisk(s, cup, s.kitchen.milkUntil)
      if (risk) return risk + ' · 手动仍可加奶'
    }
  }
  const nextMilk = id === '鲜奶' ? nextCarton(s.dairy.shelf) : null
  if (nextMilk && (!s.kitchen.milk || s.time >= s.kitchen.milkUntil)) {
    for (const cup of s.hands) {
      const swap = cartonRisk(s, cup)
      if (swap) return swap.risk + ' · ' + swap.message
    }
  }
  if (id === '鲜奶')
    return s.kitchen.milk && s.time < s.kitchen.milkUntil
      ? (s.syrup.reader && s.hands.every((c) => c && !c.tool)
          ? '空格按签量奶 · Shift+空格双杯奶糖 · '
          : s.syrup.reader && s.hands.some(c => c?.label)
            ? '空格按签连打奶糖 · '
            : '') +
          '130 ml / 次 · 余 ' +
          s.kitchen.milk +
          ' ml · 余期 ' +
          Math.ceil(s.kitchen.milkUntil - s.time) +
          ' 秒' +
          (s.hands.some((c) => c?.tool === '定量奶壶' && !c.count && !c.used)
            ? ' · 入壶最多 ' + Math.ceil(jugDeadline(s) - s.time) + ' 秒'
            : '')
      : !s.dairy.shelf.length
        ? milkHint(s, '订奶')
        : nextMilk.through < s.day
          ? '空手点奶架撤到期盒'
          : (nextMilk.clip ? '按黄夹 · ' : '') +
            (nextMilk.consigned ? '空手开鲜奶 ¥6' : '空手开鲜奶 · 已付货款') +
            (nextMilk.small ? ' · 390 ml · 开盒可用 ' : ' · 开盒可用 ') +
            Math.ceil(openedLife(nextMilk)) +
            ' 秒'
  if (id === '糖浆交接' && s.syrup.delivery?.left >= 2 && s.syrup.delivery.at <= s.time)
    return '空格双瓶换糖 · ' + exchangeHint(s)
  if (id === '糖瓶架' || id === '白糖瓶') {
    if (s.hands.every((c) => c?.tool === '糖瓶'))
      return '空格两瓶一起归架 · 单手点退一瓶'
    if (
      !s.hands.some(Boolean) &&
      s.syrup.empty >= 2 &&
      s.syrup.delivery?.left >= 2
    )
      return '空格取两只白瓶 · ' + exchangeHint(s)
  }
  if (['白糖瓶', '加急换糖', '糖浆交接'].includes(id)) return exchangeHint(s)
  if (id === '糖瓶架')
    return (
      '整瓶 ' +
      s.syrup.full +
      ' · 空瓶 ' +
      s.syrup.empty +
      ' · 每瓶 ' +
      doses +
      ' 泵，明早补满'
    )
  if (id === '店员奶糖')
    return '左键奶糖，右键开奶换糖、开早装嘴（寄售 ¥6）' + (s.syrup.reader ? '、单杯连打' : '') + ' · 同键收回 · ' + lessonHint(s)
  if ((id === '糖泵' || id === '读签头') && syrupExpired(s))
    return (
      syrupDate(s) +
      ' · 拿整瓶换下，余 ' +
      s.syrup.left +
      ' 泵计损 ¥' +
      (s.syrup.left / 10).toFixed(2)
    )
  if (id === '洗糖嘴') return [tipHint(s),tipDutyHint(s)].filter(Boolean).join('\n')
  if ((id === '糖泵' || id === '读签头') && tipMissing(s))
    return s.hands.some((c) => c?.tool === '糖嘴' && c.washed)
      ? '拿糖嘴的手点糖泵扣回'
      : tipHint(s)
  if (id === '读签头') return sugarHint(s)
  if (id === '糖泵')
    return (
      (s.syrup.left
        ? '余 ' + s.syrup.left + ' 泵 · 半糖 1 泵 · 全糖 2 泵'
        : '空了 · 下架拿糖瓶换上') +
      (s.clean.tip === 'dirty' ? ' · 空手拆嘴送洗' : '')
    )
}
export function recipeSheet() {
  const card = document.querySelector('#recipes')
  const list = document.createElement('article')
  card.append(list)
  for (const [key, r] of Object.entries({ ...menu, ...customRecipes })) {
    const row = document.createElement('p')
    row.dataset.recipe = key
    const title = document.createElement('strong')
    title.textContent = r.name + '　¥' + r.price / 100
    row.append(
      title,
      (r.black ? '　红壶红茶 ' : '　茉莉茶 ') +
        r.tea +
        ' ± ' +
        r.tolerance +
        ' ml',
    )
    if (r.hot && r.milk && r.pearls)
      row.append(' · 先铺珍珠 ' + r.pearls + ' 勺')
    if (r.hot && r.milk) {
      row.append(
        ' · 鲜奶 ' +
          r.milk +
          ' ml，按签加糖，无冰。' +
          (r.black ? '别开茉莉阀，' : '') +
          '敞口旋杯约 ' +
          r.heatSeconds +
          ' 秒。绿灯封杯，别摇。',
      )
      list.append(row)
      continue
    }
    if (r.hot) {
      if (r.infusion) row.append(' · 七片柠檬，不捶，无糖浆无冰，升温后热浸四秒')
      if (r.pearls) row.append(' · 两勺珍珠打底，不加奶糖冰，少一勺不升温')
      row.append(
        r.black
          ? ' · 别开茉莉阀，敞口上垫，绿灯封杯。'
          : ' · 关阀留杯，绿灯封杯。凉了揭盖回温。',
      )
      list.append(row)
      continue
    }
    if (r.lemon) row.append(' · 七片柠檬加冰，中心两下取汁、沿壁两下捶皮')
    if (r.foam && r.fruit) row.append(' · 鲜瓜一份，捣四下')
    if (r.foam && r.milk) {
      if (r.pearls) row.append(r.pearls === 2 ? ' · 珍珠两勺' : ' · 珍珠一勺')
      row.append(
        ' · 奶 130 ml、半糖、冰。封杯摇 4 + 4 下，30 秒内交，消泡补 4 下。',
      )
      list.append(row)
      continue
    }
    if (r.foam) row.append(' · 半糖、正常冰。封杯摇四下，30 秒内交。')
    if (r.icePortions) {
      row.append(
        ' · 一份瓜不捣，一泵糖，无奶。加三份冰，敞口入缸，' +
          (r.pearls ? '接料杯先铺' + r.pearls + '勺珍珠，' : '') +
          '绿灯接回封杯。新冰最多 45 秒，融冰更短。',
      )
      list.append(row)
      continue
    }
    if (r.blended) {
      row.append(
        ' · 一份瓜不捣、奶 130 ml、半糖、冰。' +
          (r.pearls
            ? '敞口倒入，珍珠别进缸。接料杯铺' +
              (r.pearls === 2 ? '两' : '一') +
              '勺珍珠，绿灯接回封杯。'
            : '敞口入缸，绿灯接回封杯，空手冲洗。'),
      )
      list.append(row)
      continue
    }
    if (r.fruit && !r.foam) row.append(' · 鲜瓜一份，捣四下')
    if (r.milk) row.append(' · 鲜奶 ' + r.milk + ' ml')
    if (r.pearls) row.append(r.pearls === 2 ? ' · 珍珠两勺' : ' · 珍珠一勺')
    if (r.layered) {
      row.append(
        ' · ',
        (r.pearls ? '先铺珠。' : '') +
          '奶、全糖和冰打底，另取杯或壶沿冰缓倒，别摇。',
      )
    } else if (r.milk) row.append(' · 封杯摇匀')
    list.append(row)
  }
  return card
}

export function focusRecipes(card, entries, reset = true) {
  const focus = card.querySelector('aside')
  // Keep the menu and scroll anchor stable while the amount changes.
  let changed = reset || entries.length !== focus.childElementCount
  entries.forEach(({ source, detail, check }, index) => {
    let line = focus.children[index]
    if (!line) {
      line = document.createElement('div')
      line.append(
        document.createElement('strong'),
        document.createTextNode(''),
        document.createElement('span'),
      )
      focus.append(line)
    }
    const [title, instructions, reading] = line.childNodes
    if (title.textContent !== source || instructions.data !== '　' + detail) {
      title.textContent = source
      instructions.data = '　' + detail
      changed = true
    }
    const value = check ? '杯中 / 配方　' + check : ''
    if (reading.textContent !== value) reading.textContent = value
  })
  while (focus.childElementCount > entries.length)
    focus.lastElementChild.remove()
  if (!changed) return
  for (const row of card.querySelectorAll('p'))
    row.classList.toggle(
      'marked',
      entries.some((e) => e.key === row.dataset.recipe),
    )
  if (reset) card.scrollTop = 0
}
