import { melonAlert, yieldOf } from './melon-lots.js'
import { stationAudio } from './station-audio.js'
import { rinsing } from './citrus-stock.js'
import { rack } from './cardboard-view.js'
import {
  cutX,
  manualPose,
  fruitFlight,
  chunkPose,
  chunkTurn,
  observeLandings,
} from './cut-motion.js'
import { allHands } from './hands.js'
import { batchTool, swapProgress } from './batch-view.js'
import { fruitDocked, trayHome, miniOrderPoint } from './layout.js'
import { receiverPose } from './receiver-motion.js'
import { crateReach } from './aisle.js'
import { crates } from './supply.js'
import * as T from 'three'
import {
  trayOut,
  chopInterval,
  cutterPrice,
  cutterCycle,
  boardReadout,
  washSeconds,
} from './melon.js'

function stripedSkin(start = 0, length = Math.PI * 2) {
  const skin = new T.SphereGeometry(0.154, 32, 20, start, length)
  const pos = skin.getAttribute('position')
  const color = new T.Color(),
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i))
    color.set(
      Math.sin(11 * a + 0.5 * Math.sin(72 * pos.getY(i))) > 0
        ? 0x34743d
        : 0x91ba44,
    )
    colors.push(color.r, color.g, color.b)
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return skin
}
export const melonSkin = stripedSkin()

// One peeled piece until contact. Each mesh ends at the actual next
// exposed cut face, keeping the same grain across successive cuts.
export function boardFlesh(removed, mini = false) {
  const left = cutX(mini ? 4 : 7, mini)
  const right = removed ? cutX(removed + 2, mini) : -left
  const length = right - left
  const mesh = new T.BoxGeometry(length, 0.124, 0.214, 4 * (5 - removed), 4, 10)
  const pos = mesh.attributes.position
  const color = new T.Color()
  const highlight = new T.Color(0xff9370)
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (left + right) / 2
    const y = pos.getY(i) / 0.062
    const z = pos.getZ(i) / 0.107
    const taper = (x / left) ** 4
    const curve = 0.32 * taper + 0.4 * z ** 4
    const height = 0.124 * (1 - curve)
    pos.setXYZ(
      i,
      x,
      -0.062 + ((y + 1) * height) / 2,
      z * 0.107 * (1 - 0.18 * taper),
    )
    color
      .set(0xee3739)
      .lerp(
        highlight,
        0.17 * (y + 1) + 0.42 * curve + 0.08 * Math.sin(97 * x + 5 * z),
      )
    colors.push(color.r, color.g, color.b)
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.computeVertexNormals()
  return mesh
}

// Water hitting the crown fans out before falling inside the basin.
// Use the rinse clock so pause and reload preserve the phase of each drop.
function melonSpray(scene) {
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xb6efff }),
    38,
  )
  scene.add(drops)
  drops.position.x = -3.53
  drops.frustumCulled = false
  const pose = new T.Object3D()
  return (sink) => {
    drops.visible = sink?.remaining > 0
    if (!drops.visible) return
    const elapsed = washSeconds - sink.remaining
    const top = 1.174 + 0.154 * (sink.mini ? 0.74 : 1)
    for (let i = 0; i < drops.count; i++) {
      const a = i * 2.4
      const t = (elapsed + (i * 0.37) / drops.count) % 0.37
      const r = 0.016 + t * (0.42 + 0.05 * Math.sin(i * 17))
      const y = top + t * (0.96 + 0.19 * Math.sin(i * 5) - 4.905 * t)
      const size = t <= elapsed && y > 1.075 ? 0.005 + 0.003 * (i % 3) : 0
      pose.position.set(Math.sin(a) * r, y, Math.cos(a) * r)
      pose.scale.set(size, size * (1 + Math.abs(1 - 9.81 * t)), size)
      pose.updateMatrix()
      drops.setMatrixAt(i, pose.matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}

export function produceView(scene, cam, box, round, shape, sign) {
  const dark = 0x174536,
    steel = 0x9bbbb9,
    red = 0xf44443
  function whole(x, y, z, parent = scene, id = null) {
    const m = shape(melonSkin, 0xffffff, x, y, z, id, parent)
    m.material.vertexColors = true
    m.rotation.z = 0.4
    return m
  }
  function labelDate(mesh, name, days, day, warning) {
    const first = days[0]?.through
    const state = warning
      ? warning.through < day
        ? '过期'
        : '今到期'
      : first < day
        ? '过期'
        : first === day
          ? '今到期'
          : ''
    const text =
      first == null
        ? name
        : name +
          ' · ' +
          (state || '至' + first + '日') +
          (days[1] && days[1].through !== first
            ? ' / ' + days[1].through + '日'
            : '')
    if (mesh.userData.labelDate === text) return
    mesh.userData.labelDate = text
    const map = mesh.material.map
    const c = map.image,
      ctx = c.getContext('2d')
    ctx.fillStyle = state === '过期' ? '#ad2518' : state ? '#ffc533' : '#164e40'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = state === '今到期' ? '#362716' : '#fff8da'
    ctx.font =
      '900 ' + Math.min(c.height * 0.7, (c.width * 0.91) / text.length) + 'px sans-serif'
    ctx.fillText(text, c.width / 2, c.height * 0.5)
    map.needsUpdate = true
  }
  function plate(x, y, z, w, text, id) {
    return sign(text, x, y, z, w, 0.105, '#164e40', '#fff8da', id)
  }
  // Left to right: produce crate, wash basin, board, chilled insert.
  box(-4.03, 1.01, 0, 0.5, 0.18, 0.73, 0xb57c41, '取瓜')
  const stock = [-0.195, 0.14].map((z) => whole(-4.03, 1.19, z, scene, '取瓜'))
  for (const h of [1.04, 1.13])
    box(-4.03, h, 0.35, 0.5, 0.062, 0.03, 0xeab96e, '取瓜')
  const miniOrder = plate(
    ...miniOrderPoint,
    0.63,
    '订小瓜 · 两份 ¥2.50',
    '订小瓜',
  )
  const miniDock = plate(-3.08, 1.727, 3.015, 0.49, '小瓜到货篮', '取小瓜')
  miniDock.rotation.y = Math.PI
  box(-3.08, 1.72, 3.22, 0.43, 0.07, 0.36, 0xffbb31, '取小瓜')
  for (const side of [-1, 1]) {
    box(
      -3.08 + side * 0.202,
      1.793,
      3.22,
      0.026,
      0.14,
      0.36,
      0xffbb31,
      '取小瓜',
    )
  }
  box(-3.08, 1.763, 3.045, 0.424, 0.065, 0.027, 0xffbb31, '取小瓜')
  box(-3.08, 1.72, 3.435, 0.43, 0.41, 0.05, 0x286685, '取小瓜')
  const little = whole(-3.08, 1.868, 3.175, scene, '取小瓜')
  little.scale.setScalar(0.74)
  const updateRack = rack(box, sign, cam)
  const frontLabel = plate(-4.03, 1.06, 0.37, 0.46, '取瓜 / 入筐', '取瓜')
  sign(
    '订瓜 · 两颗 ¥8',
    -3.64,
    1.84,
    -0.21,
    0.76,
    0.16,
    '#ac3926',
    '#fff7cf',
    '订瓜',
  )
  box(-3.64, 1.84, -0.255, 0.8, 0.2, 0.08, 0x7c2b20, '订瓜')
  sign(
    '团购 · 三箱 ¥24',
    -3.64,
    2.23,
    -0.21,
    0.76,
    0.16,
    '#99311d',
    '#fff7cf',
    '订三箱',
  )
  const delegated = sign('小禾 · 按单订瓜', -3.64, 2.03, -0.21, 0.78, 0.13)
  const notice = sign('到货 · 回头收箱', -3.64, 2.03, -0.21, 0.78, 0.13)
  box(-3.82, 1.23, 3.53, 1.06, 2.46, 0.07, 0x27685c)
  box(-3.82, 0.69, 3.23, 0.9, 0.06, 0.55, 0x95643c, '收货')
  box(-3.82, 0.166, 3.23, 0.9, 0.332, 0.55, 0x95643c, '存瓜')
  const spares = [-1, 1].map((side) => {
    box(-3.82 + side * 0.42, 0.36, 3.23, 0.06, 0.7, 0.55, dark, '存瓜')
    return whole(-3.82 + side * 0.18, 0.486, 3.16, scene, '存瓜')
  })
  box(-3.82, 0.39, 2.97, 0.8, 0.12, 0.04, dark, '存瓜')
  const shelf = plate(-3.82, 0.394, 2.94, 0.68, '整瓜寄存 · 两颗', '存瓜')
  shelf.rotation.y = Math.PI
  const door = sign(
    '后门 · 收货',
    -3.82,
    1.99,
    3.47,
    0.87,
    0.18,
    '#fff2ce',
    '#174536',
    '收货',
  )
  door.rotation.y = Math.PI
  function crate(parent, x, y, z) {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    const id = parent === scene ? '收货' : null
    box(0, 0, 0, 0.74, 0.34, 0.45, 0xc39761, id, g)
    for (const side of [-1, 1]) {
      whole(0.181 * side, 0.115, 0, g, id)
      box(0.255 * side, 0, 0, 0.043, 0.35, 0.456, 0x2a7854, id, g)
    }
    return g
  }
  const delivery = crate(scene, -3.82, 0.903, 3.21)
  const firstCrate = sign(
    '首批寄售 · 两颗',
    -3.82,
    0.904,
    2.976,
    0.46,
    0.116,
    '#fff0cb',
    '#783719',
    '收货',
  )
  firstCrate.rotation.y = Math.PI
  const reserve = [0, 1].map((i) => {
    const g = new T.Group()
    scene.add(g)
    g.position.set(-3.82, 0.9 + i * 0.36, 3.21)
    box(0, 0, 0, 0.74, 0.35, 0.45, 0xc39761, '收货', g)
    for (const side of [-1, 1])
      box(0.255 * side, 0, 0, 0.043, 0.355, 0.456, 0x2a7854, '收货', g)
    box(0, 0, -0.229, 0.27, 0.12, 0.01, 0xfff0cb, '收货', g)
    return g
  })
  // Both carriers hold the case level in shop space, independent of look pitch.
  function carrier(local) {
    const root = new T.Group()
    scene.add(root)
    const load = crate(root, 0, 0.99, -crateReach)
    const hand = 0xe7a36f
    for (const side of [-1, 1]) {
      const x = side * 0.369
      box(x, 0.035, 0.134, 0.079, 0.11, 0.135, hand, null, load)
      for (let j = 0; j < 4; j++) {
        const finger = box(
          x - side * 0.022,
          0.159,
          0.078 + j * 0.029,
          0.087,
          0.033,
          0.025,
          hand,
          null,
          load,
        )
        finger.rotation.z = side * -0.23
        box(
          x + side * 0.016,
          0.116,
          0.078 + j * 0.029,
          0.032,
          0.077,
          0.025,
          hand,
          null,
          load,
        )
      }
      box(x - side * 0.018, 0.073, 0.211, 0.075, 0.04, 0.05, hand, null, load)
      if (local) {
        box(side * 0.38, 0.023, 0.29, 0.092, 0.101, 0.216, hand, null, load)
        box(side * 0.38, 0.022, 0.415, 0.12, 0.128, 0.193, 0x116451, null, load)
        box(
          side * 0.38,
          0.022,
          0.329,
          0.125,
          0.133,
          0.035,
          0xffe8bf,
          null,
          load,
        )
      }
    }
    return (actor, pos, yaw, pose) => {
      root.visible = !!pos && actor?.hands[0]?.tool === '瓜箱'
      if (!root.visible) return
      root.position.set(pos.x, 0, pos.z)
      root.rotation.y = pose?.yaw ?? yaw
      if (pose) load.position.set(pose.side, pose.y, -pose.reach)
    }
  }
  const carried = carrier(true),
    receiver = carrier(false),
    partner = carrier(false)

  box(-3.53, 0.98, 0, 0.484, 0.115, 0.62, dark, '洗瓜')
  for (const side of [-1, 1]) {
    box(-3.53 + side * 0.221, 1.04, 0, 0.04, 0.15, 0.63, steel, '洗瓜')
    box(-3.53, 1.04, side * 0.29, 0.45, 0.15, 0.045, steel, '洗瓜')
  }
  round(-3.53, 1.24, -0.28, 0.026, 0.52, steel, '洗瓜')
  box(-3.53, 1.49, -0.139, 0.057, 0.052, 0.33, steel, '洗瓜')
  const water = round(-3.53, 1.34, 0, 0.021, 0.26, 0x5fd6fb)
  const spray = melonSpray(scene)
  const washed = whole(-3.53, 1.174, 0, scene, '洗瓜')
  const lamp = round(-3.35, 1.13, 0.26, 0.031, 0.03, 0x47bc81)
  plate(-3.53, 1.044, 0.32, 0.405, '洗瓜', '洗瓜')
  box(-3, 0.966, 0, 0.495, 0.092, 0.55, 0xefcd8c, '切瓜')
  const handSign = plate(-3, 0.963, 0.284, 0.435, '按住切瓜', '切瓜')
  const wholeBoard = whole(-3, 1.164, 0, scene, '切瓜')
  const halves = [-1, 1].map((side) => {
    const g = new T.Group()
    scene.add(g)
    const skin = shape(
      stripedSkin(Math.PI, Math.PI),
      0xffffff,
      0,
      0,
      0,
      null,
      g,
    )
    skin.material.vertexColors = true
    shape(new T.CircleGeometry(0.154, 32), 0xe5efac, 0, 0, 0.0005, null, g)
    shape(new T.CircleGeometry(0.139, 32), red, 0, 0, 0.001, null, g)
    shape(new T.CircleGeometry(0.126, 32), 0xff6152, 0, 0, 0.0015, null, g)
    for (let j = 0; j < 12; j++) {
      const angle = j * 2.4,
        r = j % 2 ? 0.072 : 0.109
      const seed = shape(
        new T.IcosahedronGeometry(0.005, 1),
        0x52221b,
        r * Math.cos(angle),
        r * Math.sin(angle),
        0.003,
        null,
        g,
      )
      seed.scale.set(1, 1.85, 0.65)
      seed.rotation.z = angle
    }
    return { g, side }
  })
  const normal = new T.Vector3(),
    face = new T.Vector3(0, 0, 1)
  const portions = Array.from({ length: 5 }, (_, i) => {
    const piece = shape(boardFlesh(i), 0xffffff, -3, 1.074, 0)
    piece.material.vertexColors = true
    return piece
  })
  const littlePieces = [0, 1].map((i) => {
    const piece = shape(boardFlesh(i, true), 0xffffff, -3, 1.074, 0)
    piece.material.vertexColors = true
    return piece
  })
  const rindPieces = [-1, 1].map((side) => {
    const g = new T.Group()
    scene.add(g)
    box(0, 0, 0, 0.104, 0.026, 0.17, 0x45843a, null, g)
    box(0, 0.017, 0, 0.101, 0.012, 0.166, 0xdcefa5, null, g)
    box(0, 0.025, 0, 0.088, 0.006, 0.161, 0xff7560, null, g)
    return { g, side }
  })
  const blade = new T.Group()
  scene.add(blade)
  const steelFace = box(0, 0.016, 0, 0.008, 0.095, 0.246, 0x86acbf, null, blade)
  steelFace.material.roughness = 0.26
  box(0, -0.038, 0, 0.006, 0.014, 0.246, 0xf5ffff, null, blade)
  box(0, 0.063, 0, 0.01, 0.005, 0.246, 0x3f6172, null, blade)
  box(0, 0.029, 0.19, 0.034, 0.041, 0.155, 0x273f39, null, blade)
  for (const z of [0.127, 0.259])
    box(0, 0.029, z, 0.037, 0.044, 0.013, 0xf4ae46, null, blade)
  const flying = Array.from({ length: 3 }, () =>
    box(0, 0, 0, 0.1, 0.1, 0.09, red),
  )
  box(-3.29, 0.434, 0.57, 0.52, 0.335, 0.1, dark, '清果皮')
  const peels = Array.from({ length: 4 }, (_, i) =>
    box(-3.47 + i * 0.12, 0.63, 0.574, 0.1, 0.1, 0.07, 0x76b147, '清果皮'),
  )
  plate(-3.29, 0.46, 0.629, 0.48, '清果皮', '清果皮')
  plate(-3.97, 0.48, 0.558, 0.46, '倒掉', '倒掉')
  box(-3.97, 0.51, 0.55, 0.48, 0.305, 0.015, 0x2c3638, '倒掉')
  const hands = [-1, 1].map((side) => whole(side * 0.25, -0.19, -0.58, cam))
  const hit = box(-3, 1.139, 0, 0.48, 0.261, 0.535, dark, '切瓜')
  hit.material.colorWrite = hit.material.depthWrite = false
  const price = sign(
    '切配机 ¥' + cutterPrice,
    -3.16,
    1.61,
    0.24,
    0.43,
    0.122,
    '#ab3924',
    '#fff5cc',
    '切配机',
  )
  const auto = plate(-3, 0.963, 0.284, 0.435, '放瓜自切', '切瓜')
  const mode = ['开自动', '停自动'].map((t) =>
    sign(t, -3.16, 1.61, 0.24, 0.43, 0.122, '#174536', '#fff5cc', '切配机'),
  )
  const frame = new T.Group()
  scene.add(frame)
  frame.position.set(-3, 0, 0)
  for (const side of [-1, 1]) {
    box(side * 0.222, 1.255, -0.21, 0.045, 0.5, 0.07, steel, '切瓜', frame)
    box(side * 0.222, 1.46, 0, 0.045, 0.055, 0.5, dark, '切瓜', frame)
  }
  box(0, 1.49, 0, 0.49, 0.07, 0.5, 0xf7b22b, '切瓜', frame)
  box(0, 1.43, 0, 0.46, 0.046, 0.075, steel, '切瓜', frame)
  const light = box(0, 1.49, 0.254, 0.34, 0.033, 0.014, dark, null, frame)
  const lid = box(0, 1.236, 0.246, 0.484, 0.435, 0.012, 0x99e9e5, '切瓜', frame)
  Object.assign(lid.material, {
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
  })
  const head = new T.Group()
  frame.add(head)
  const piston = box(0, 0.166, 0, 0.04, 1, 0.052, steel, null, head)
  box(0, 0.035, 0, 0.062, 0.079, 0.33, 0x26534b, null, head)
  box(0, -0.042, 0, 0.014, 0.082, 0.306, 0xc3dbdf, null, head)
  const tray = batchTool(box, round, scene, '瓜盆', ...trayHome)
  const drawer = box(-2.4, 0.943, 0.425, 0.315, 0.048, 0.31, dark, '接瓜盒')
  const drawerSign = plate(-2.4, 0.918, 0.586, 0.315, '取还接瓜盒', '接瓜盒')
  const drawerHit = box(-2.4, 1.051, 0.43, 0.29, 0.19, 0.28, dark, '接瓜盒')
  drawerHit.material.colorWrite = drawerHit.material.depthWrite = false
  const landing = observeLandings()
  let heard, boardSound, catchSound, wasBlocked
  return (s, audio, peer, peerStation, heldCut) => {
    spares.forEach((m, i) => (m.visible = i < (s.supply.spare ?? 0)))
    updateRack(s)
    const mini = s.supply.mini
    little.visible = mini?.eta === 0
    labelDate(
      miniDock,
      little.visible ? '取小瓜' : '小瓜到货篮',
      little.visible ? [mini] : [],
      s.day,
    )
    const warning = !mini && melonAlert(s)
    labelDate(
      miniOrder,
      mini
        ? mini.eta
          ? '小瓜配送中'
          : '小瓜到了 · 回头取'
        : warning
          ? '订小瓜 · ' + warning.text
          : '订小瓜 · 两份 ¥2.50',
      [],
      s.day,
      warning,
    )
    stock.forEach((m, i) => {
      m.visible = i < s.supply.stock
      const small = s.supply.stockLots?.[i]?.mini
      m.scale.setScalar(small ? 0.74 : 1)
      m.position.y = small ? 1.16 : 1.19
    })
    spares.forEach((m, i) => {
      const small = s.supply.spareLots?.[i]?.mini
      m.scale.setScalar(small ? 0.74 : 1)
      m.position.y = small ? 0.447 : 0.486
    })
    const n = s.supply.eta === 0 ? crates(s.supply) : 0
    labelDate(frontLabel, '取瓜 / 入筐', s.supply.stockLots ?? [], s.day)
    labelDate(shelf, '整瓜寄存', s.supply.spareLots ?? [], s.day)
    firstCrate.visible = n > 0
    if (n) {
      firstCrate.position.y = 0.904 + 0.36 * (n - 1)
      labelDate(
        firstCrate,
        s.supply.consigned === 2 && !s.supply.stock ? '首批寄售' : '收货',
        [{ through: s.supply.dockThrough }],
        s.day,
      )
    }
    delivery.visible = notice.visible = n > 0
    delegated.visible = !n && !!s.prepper?.melonOrders
    delivery.position.y = 0.903 + 0.36 * (n - 1)
    reserve.forEach((g, i) => (g.visible = i < n - 1))
    carried(s, cam.position, cam.rotation.y)
    partner(s.partner, peer, peer?.yaw)
    receiver(s.prepper, s.prepper, 0, receiverPose(s))
    const p = s.prep,
      cuts = p.board?.cuts,
      age = s.time - p.lastCut
    const away = trayOut(s)
    const shown =
      peerStation === '加瓜' ||
      !fruitDocked(s) ||
      away ||
      p.catchDates.length > 0
    drawer.visible = drawerSign.visible = drawerHit.visible = shown
    const exchanging = shown && !away && allHands(s).find((c) => c?.exchange)
    const progress = exchanging ? swapProgress(exchanging, s) : 1
    tray.g.position.set(...trayHome)
    tray.g.position.z += 0.36 * (1 - progress)
    const flight = fruitFlight(s)
    const landed = landing(s, flight)
    if (audio && (landed || (p.stroke && age < 0.45))) {
      boardSound ??= stationAudio(audio)
      catchSound ??= stationAudio(audio)
      boardSound.locate(cam, -3, 0)
      catchSound.locate(
        cam,
        -2.4 + (flight?.shift ?? 0),
        (landed?.tray ?? p.lastCatch) ? trayHome[2] : (flight?.depth ?? 0),
      )
    }
    if (audio && landed) {
      const out = catchSound.input
      if (landed.tray) cutTone(audio, 360, 134, 0.05, 0.074, 0, out)
      else cutTone(audio, 162, 66, 0.064, 0.053, 0, out)
      pulp(audio, out, 0.035, 900)
    }
    tray.show(
      shown && !away
        ? flight?.tray
          ? flight.first
          : p.catchDates.length
        : null,
    )
    hands.forEach((m, i) => {
      m.visible = s.hands[i]?.tool === '整瓜'
      m.scale.setScalar(s.hands[i]?.mini ? 0.74 : 1)
    })
    washed.scale.setScalar(p.sink?.mini ? 0.74 : 1)
    const small = p.board?.mini
    wholeBoard.scale.setScalar(small ? 0.74 : 1)
    wholeBoard.position.y = small ? 1.126 : 1.164
    washed.visible = !!p.sink
    water.visible = p.sink?.remaining > 0 || rinsing(s, s.citrusStock)
    spray(p.sink)
    if (p.sink) washed.rotation.y = (washSeconds - p.sink.remaining) * 5
    lamp.material.color.set(
      !p.sink && s.citrusStock?.place !== 'sink'
        ? dark
        : water.visible
          ? 0xfaaa12
          : 0x42ff95,
    )
    wholeBoard.visible = cuts === 0
    const t = T.MathUtils.clamp(age / chopInterval, 0, 1)
    const split = T.MathUtils.smoothstep(t, 0, 0.89)
    const peel = cuts === 2 && p.rinds > 0 && t < 1
    halves.forEach(({ g, side }) => {
      g.visible = cuts === 1
      if (!g.visible) return
      g.scale.setScalar(small ? 0.74 : 1)
      const angle = split * 0.58
      normal.set(
        -side * Math.cos(angle),
        Math.sin(angle) * 0.8,
        Math.sin(angle) * 0.6,
      )
      g.quaternion.setFromUnitVectors(face, normal)
      g.position.set(
        -3 + side * (0.154 * Math.sin(angle) + 0.005 * split),
        small ? 1.126 : 1.166,
        side * 0.036 * split,
      )
    })
    portions.forEach((m, i) => {
      m.visible = !small && i === cuts - 2
      m.position.y = 1.074 + (cuts === 2 ? 0.034 * (1 - split) : 0)
    })
    littlePieces.forEach((m, i) => {
      m.visible = !!small && i === cuts - 2
    })
    rindPieces.forEach(({ g, side }) => {
      g.visible = peel
      if (!peel) return
      const slide = Math.min(1, t * 1.48)
      g.position.set(
        -3 + side * 0.12 * (1 - t) + (-0.47 + (p.rinds - 1) * 0.12) * t,
        1.08 +
          0.1 * Math.sin(slide * Math.PI) -
          0.43 * Math.max(0, (t - 0.66) / 0.34) ** 2,
        0.62 * slide,
      )
      g.rotation.x = side * (0.65 + 3.7 * t)
    })
    peels.forEach((m, i) => (m.visible = i < p.rinds - Number(peel)))
    const enabled = !!p.cutter?.on
    price.visible = !p.cutter
    frame.visible = !!p.cutter
    mode[0].visible = !!p.cutter && !enabled
    mode[1].visible = auto.visible = enabled
    handSign.visible = !enabled
    lid.visible = enabled && !!p.board
    const due = p.board?.next
    const phase =
      due == null ? 0 : Math.max(0, 1 - (due - s.time) / cutterCycle)
    const status = boardReadout(s)
    const display = enabled ? auto : handSign
    display.showBoard(status)
    const blocked = enabled && !!status?.blocked
    light.material.color.set(
      !enabled ? dark : blocked ? 0xff3620 : !p.board ? 0x35ff91 : 0xffef69,
    )
    const lift = Math.min(1, Math.max(0, age / 0.11))
    const down =
      1 - lift + Math.max(0, Math.sin(((phase - 0.64) * Math.PI) / 0.72))
    const from = cutX(p.stroke?.n ?? 0, p.stroke?.mini)
    const target = p.board ? cutX(cuts + 1, small) : 0
    head.position.set(
      from +
        (target - from) *
          (p.board
            ? Math.min(1, Math.max(0, (phase - 0.34) / 0.3))
            : Math.min(1, Math.max(0, (age - 0.11) / 0.12))),
      1.397 - 0.3 * down,
      0,
    )
    piston.scale.y = 1.45 - head.position.y
    piston.position.y = piston.scale.y / 2
    head.visible = enabled
    if (
      audio &&
      heard != null &&
      heard !== p.lastCut &&
      p.lastCut >= 0 &&
      age < 0.16 &&
      p.stroke
    )
      cutSound(audio, p.stroke, blocked, boardSound.input)
    else if (audio && blocked && wasBlocked === false) {
      // A tray can be lifted between strokes, with no new knife sound.
      boardSound ??= stationAudio(audio)
      boardSound.locate(cam, -3, 0)
      cutTone(audio, 180, 125, 0.078, 0.125, 0, boardSound.input)
    }
    wasBlocked = blocked
    heard = p.lastCut
    const repeating = !!p.board && (heldCut || p.stroke?.hand == null)
    const pose = manualPose(s, repeating)
    blade.visible =
      !enabled &&
      (t < 1 || (repeating && age < 0.32)) &&
      age >= 0 &&
      !!p.stroke?.manual
    blade.position.set(-3 + pose.x, pose.y, 0)
    blade.rotation.set(pose.tilt, pose.yaw, pose.roll, 'YXZ')
    flying.forEach((piece, i) => {
      piece.visible = !!flight && i < flight.end - flight.first
      if (!piece.visible) return
      const j = flight.first + i
      piece.position.set(...chunkPose(flight, j))
      piece.rotation.set(...chunkTurn(flight, j))
      if (flight.tray) piece.scale.set(0.63, 0.65, 0.7)
      else piece.scale.setScalar(1)
      piece.material.color.setHex(
        flight.tray ? (j % 2 ? 0xe43935 : 0xff7464) : 0xe43935,
      )
    })
    return {
      fruitCount: flight && !flight.tray ? flight.first : null,
      blade: blade.visible ? blade : null,
    }
  }
}

// Reuse a short noise bed; the board bite and the softer wet landing
// have separate envelopes and positions in the room.
const noise = new WeakMap()
function pulp(audio, out, length, frequency) {
  let buffer = noise.get(audio)
  if (!buffer) {
    buffer = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * 0.12),
      audio.sampleRate,
    )
    const data = buffer.getChannelData(0)
    let seed = 43
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      data[i] = seed / 2147483648 - 1
    }
    noise.set(audio, buffer)
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    now = audio.currentTime
  source.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(frequency, now)
  filter.frequency.exponentialRampToValueAtTime(300, now + length)
  gain.gain.setValueAtTime(0.21, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + length)
  source.connect(filter).connect(gain).connect(out)
  source.start(now)
  source.stop(now + length)
}
function cutTone(
  audio,
  frequency,
  end,
  volume,
  length,
  delay = 0,
  out = audio.destination,
) {
  const sound = audio.createOscillator(),
    gain = audio.createGain(),
    at = audio.currentTime + delay
  sound.type = 'triangle'
  sound.frequency.setValueAtTime(frequency, at)
  sound.frequency.exponentialRampToValueAtTime(end, at + length * 0.72)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  sound.connect(gain).connect(out)
  sound.start(at)
  sound.stop(at + length + 0.01)
}
export function cutSound(audio, stroke, blocked, out = audio.destination) {
  if (!stroke.citrus)
    pulp(
      audio,
      out,
      stroke.n === 1 ? 0.11 : 0.058,
      stroke.n === 2 ? 2400 : 4200,
    )
  const n = stroke.n
  cutTone(
    audio,
    n === 1 ? 220 : 260 + n * 20,
    n === 1 ? 47 : 76,
    0.13,
    n === 1 ? 0.16 : 0.094,
    0,
    out,
  )
  if (n === 1) cutTone(audio, 860, 119, 0.054, 0.063, 0.022, out)
  if (n === 2) cutTone(audio, 620, 142, 0.036, 0.12, 0.053, out)
  if (!stroke.manual && (blocked || n === 2 + yieldOf(stroke)))
    cutTone(
      audio,
      blocked ? 180 : 820,
      blocked ? 125 : 1220,
      0.078,
      0.125,
      0.067,
      out,
    )
}
