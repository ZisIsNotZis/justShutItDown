import { stepped, markedCount, trayPrice } from './paper-marks.js'
import { paperPage, paperStep, paperBend, trayBend } from './paper-step.js'
import { recipe, sweetness, iceText } from './drinks.js'
import { printerHome, printerTravel } from './layout.js'
import * as T from 'three'
import {
  rushPrice,
  printTime,
  clips,
  clipId,
  peelId,
  describe,
} from './labels.js'

function sameInk(a, b, mark = !!b?.scuffed) {
  return (
    a &&
    !!a.scuffed === mark &&
    a.id === b.id &&
    a.n === b.n &&
    a.qty === b.qty &&
    a.drink === b.drink &&
    a.ice === b.ice &&
    a.sugar === b.sugar &&
    a.extraPearls === b.extraPearls &&
    a.void === b.void &&
    a.remake === b.remake &&
    a.amended === b.amended
  )
}
function paint(ctx, l, x = 0, y = 0) {
  ctx.fillStyle = l.void ? '#ffc6be' : '#fff9de'
  ctx.fillRect(x, y, 256, 160)
  ctx.fillStyle = l.void ? '#b12316' : l.ice ? '#126767' : '#bc4022'
  ctx.fillRect(x, y, 256, 48)
  ctx.fillStyle = 'white'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(
    l.void ? '作废' : (l.remake ? '补#' : '#') + l.id,
    x + 10,
    y + 37,
    128,
  )
  ctx.font = 'bold 27px sans-serif'
  ctx.fillText(l.amended ? '改单' : l.n + '/' + l.qty, x + 147, y + 36, 102)
  ctx.fillStyle = '#162b26'
  ctx.font = 'bold 35px sans-serif'
  ctx.fillText(recipe(l).name, x + 9, y + 92, 228)
  const sugar = sweetness(l)
  ctx.font = '900 42px sans-serif'
  if (sugar) ctx.fillText(sugar, x + 9, y + 142, 128)
  const left = sugar ? 143 : 6
  ctx.fillStyle = l.void ? '#ffc6be' : l.ice ? '#d2ece9' : '#ffda65'
  ctx.fillRect(x + left, y + 101, 250 - left, 51)
  ctx.fillStyle = '#162b26'
  ctx.textAlign = 'center'
  ctx.fillText(iceText(l), x + (left + 250) / 2, y + 142, 244 - left)
  ctx.textAlign = 'start'
  ctx.fillRect(x, y + 157, 256, 2)
  if (l.scuffed) {
    ctx.fillStyle = 'rgba(95,55,20,0.45)'
    for (let i = 0; i < 10; i++) {
      const width = i === 0 || i === 9 ? 24 : 44
      ctx.fillRect(x + 142 - i * 5, y + 7 + i * 15, width, 8)
    }
  }
}
function stock(w, h, c = document.createElement('canvas')) {
  c.width = w
  c.height = h
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  return { material, ctx: c.getContext('2d') }
}
// Reuse a small number tab per pocket, independent of the length of a run.
export function lidNumber(parent, height = 0.313, canvas) {
  const { material, ctx } = stock(128, 112, canvas)
  material.map.anisotropy = 8
  const mesh = new T.Mesh(new T.PlaneGeometry(0.122, 0.107), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(0, height, 0)
  parent.add(mesh)
  let previous
  return (label) => {
    const number = label?.n
    mesh.visible = !!number && !label.void
    if (!mesh.visible) return
    const dry = label.ice === false
    const key = recipe(label)?.hot ? 'warm' + number : dry ? -number : number
    if (previous === key) return
    previous = key
    ctx.fillStyle = dry ? '#934018' : '#13534a'
    ctx.fillRect(0, 0, 128, 112)
    ctx.fillStyle = '#fff7dd'
    ctx.textAlign = 'center'
    if (dry) {
      ctx.font = '900 62px sans-serif'
      ctx.fillText(number, 64, 53, 116)
      ctx.font = 'bold 46px sans-serif'
      ctx.fillText(iceText(label), 64, 102, 116)
    } else {
      ctx.font = '900 104px sans-serif'
      ctx.fillText(number, 64, 94, 116)
    }
    material.map.needsUpdate = true
  }
}
// The top of the printed label folds out towards the operator, below the rim.
const foldMaterials = new Map()
const foldShape = new T.PlaneGeometry(0.151, 0.057)
const inks = {
  去冰: ['#ffda65', '#672414'],
  热饮: ['#b53626', '#fffaf2'],
  红茶: ['#9e3515', '#fff4bd'],
  鲜奶: ['#156797', '#fffaf2'],
  西瓜: ['#086947', '#fffaf2'],
  珠: ['#633b71', '#fffaf2'],
  双珠: ['#633b71', '#fffaf2'],
  后珠: ['#633b71', '#fffaf2'],
  后双珠: ['#633b71', '#fffaf2'],
}
export function foldRows(label, sealed) {
  if (!label || label.void || sealed) return []
  const r = recipe(label)
  if (!r) return []
  const rows = []
  const temperature = r.hot ? '热饮' : label.ice === false ? '去冰' : ''
  const pearl = r.pearls
    ? (r.blended ? '后' : '') + (r.pearls === 2 ? '双珠' : '珠')
    : ''
  const base = [r.black && '红茶', r.fruit && '西瓜', r.milk && '鲜奶'].filter(
    Boolean,
  )
  if (temperature) rows.push([temperature])
  if (base.length) {
    if (rows.length && base.length === 1) rows[0].push(...base)
    else rows.push(base)
  }
  if (pearl) {
    const last = rows.at(-1)
    if (last?.length === 1) last.push(pearl)
    else if (rows.length === 2) rows[0].push(pearl)
    else rows.push([pearl])
  }
  return rows
}
function foldMaterial(rows) {
  const key = rows.join('/')
  if (!foldMaterials.has(key)) {
    const { ctx, material } = stock(256, 96 * rows.length)
    ctx.textAlign = 'center'
    rows.forEach((row, i) => {
      const split = row.length === 2
      const boundary = split && row[0] === '去冰' ? 164 : split ? 128 : 256
      row.forEach((word, j) => {
        const x = j ? boundary : 0,
          w = j ? 256 - boundary : boundary
        const [bg, fg] = inks[word]
        ctx.fillStyle = bg
        ctx.fillRect(x, 96 * i, w, 96)
        ctx.fillStyle = fg
        ctx.font = '900 76px sans-serif'
        const text =
          split && (word === '鲜奶' || word === '西瓜') ? word[1] : word
        ctx.fillText(text, x + w / 2, 96 * i + 76, w - 6)
      })
    })
    foldMaterials.set(key, material)
  }
  return foldMaterials.get(key)
}
export function orderFold(parent) {
  let tab, previous
  return (label, sealed) => {
    const current = sealed || label?.void ? null : label
    if (!current) {
      if (tab) tab.visible = false
      previous = null
      return
    }
    if (sameInk(previous, current)) return
    previous = { ...current }
    const rows = foldRows(current)
    if (!rows.length) {
      if (tab) tab.visible = false
      return
    }
    const ink = foldMaterial(rows)
    if (!tab) {
      tab = new T.Mesh(foldShape, ink)
      tab.rotation.x = -0.83
      parent.add(tab)
    }
    tab.scale.y = rows.length
    const extension = (rows.length - 1) * 0.0285
    tab.position.set(
      0,
      0.224 - extension * Math.cos(0.83),
      0.124 + extension * Math.sin(0.83),
    )
    tab.material = ink
    tab.visible = true
  }
}
export const cupLabelY = 0.066
export function sticker(parent, x, y, z, width, canvas) {
  const { material, ctx } = stock(256, 160, canvas)
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 0.625), material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  let prev
  return (l) => {
    mesh.visible = !!l
    if (!l || sameInk(prev, l)) return
    prev = { ...l }
    paint(ctx, l)
    material.map.needsUpdate = true
  }
}
// A continuous strip with one texture atlas. The unsupported portion drops
// vertically then snakes across the floor in short, slightly raised folds.
export function paper(scene, cam, box, sign) {
  const x = printerHome
  box(
    x + printerTravel / 2,
    1.63,
    -0.36,
    printerTravel + 0.12,
    0.055,
    0.06,
    0x819793,
  )
  const start = scene.children.length
  // Mount from behind the board so portions pass below the printer.
  box(x, 1.31, -0.32, 0.065, 0.78, 0.075, 0x25463f, '标签机')
  box(x, 1.63, -0.06, 0.065, 0.07, 0.54, 0x25463f, '标签机')
  box(x, 1.566, 0.39, 0.366, 0.228, 0.39, 0x21433f, '标签机')
  box(x, 1.465, 0.591, 0.31, 0.035, 0.025, 0x101920, '标签机')
  sign(
    '撕签 / 贴杯',
    x,
    1.56,
    0.594,
    0.35,
    0.126,
    '#ffdc72',
    '#17352c',
    '标签机',
  )
  // The player looks through the printed strip without reserving any cups.
  const rushKey = (text, bg) =>
    sign(text, x, 2.115, 0.558, 0.41, 0.12, bg, '#fff9de', '急单先印')
  const buyRush = rushKey('急印 ¥' + rushPrice, '#943d24')
  const rush = rushKey('急单先印', '#126767')
  const clip = box(x, 1.86, 0.515, 0.39, 0.36, 0.08, 0x21433f, '选签夹')
  const head = sign(
    '滚轮翻签',
    x,
    1.984,
    0.558,
    0.36,
    0.082,
    '#e95940',
    '#fff9de',
    '选签夹',
  )
  const focusHead = sign(
    '本单 · 翻签',
    x,
    1.984,
    0.558,
    0.36,
    0.082,
    '#ffcb42',
    '#183d33',
    '选签夹',
  )
  const emptyClip = sign(
    '本单暂无纸签',
    x,
    1.814,
    0.56,
    0.336,
    0.16,
    '#21433f',
    '#fff9de',
    '选签夹',
  )
  const preview = sticker(scene, x, 1.814, 0.56, 0.328)
  const trayKey = (text, bg) =>
    sign(text, x, 2.25, 0.558, 0.41, 0.115, bg, '#fff9de', '折签盒')
  const buyTray = trayKey('折签盒 ¥' + trayPrice, '#25527a')
  const mounted = trayKey('折签盒已装', '#126767')
  const cleanKey = sign(
    '鞋印 · 补印',
    x,
    2.382,
    0.558,
    0.41,
    0.115,
    '#bb4020',
    '#fff9de',
    '补鞋印签',
  )
  const catcher = [
    box(x, 1.007, 0.68, 0.29, 0.03, 0.205, 0x176054),
    ...[-1, 1].map((side) =>
      box(x + side * 0.132, 1.244, 0.62, 0.017, 0.45, 0.057, 0x245951),
    ),
    box(x, 1.045, 0.776, 0.29, 0.05, 0.014, 0xd69e34),
  ]
  const mount = scene.children.slice(start).map((m) => [m, m.position.x])
  let selected, visible, filter
  const choices = (s) =>
    filter == null ? clips(s) : clips(s).filter((c) => c.first.id === filter)
  function turn(s, delta) {
    const list = choices(s)
    if (!list.length) return
    const i = Math.max(
      0,
      list.findIndex((c) => c.key === selected),
    )
    selected = list[(i + Math.sign(delta) + list.length) % list.length].key
  }
  function showClip(s, showSingle, focus) {
    filter = s.rushPrinter ? focus : undefined
    const list = choices(s)
    const i = Math.max(
      0,
      list.findIndex((c) => c.key === selected),
    )
    visible = list[i]
    selected = visible?.key
    clip.visible = !!visible || filter != null
    head.visible = !!visible && filter == null
    focusHead.visible = filter != null
    emptyClip.visible = filter != null && !visible
    const shown = visible?.first
    preview(stepped(s, shown) ? { ...shown, scuffed: true } : shown)
    const redo = list.findIndex((c) => c.first.remake)
    const label = visible?.first
    const reason =
      label?.remake &&
      s.book.queue.find((o) => o.id === label.id)?.remakes?.[label.n]?.reason
    return visible
      ? (filter != null ? '本单 · ' : '') +
          '滚轮翻签 ' +
          (i + 1) +
          '/' +
          list.length +
          ' · ' +
          describe(visible.first) +
          ' · 余 ' +
          visible.count +
          ' 张' +
          (showSingle && visible.count > 1 ? ' · Shift 单撕' : '') +
          (reason
            ? '\n' + label.n + ' 号上次退回 · ' + reason
            : redo >= 0
              ? ' · 补签在第 ' + (redo + 1) + ' 组'
              : '')
      : filter != null
        ? '#' + filter + ' 暂无已印余签 · Tab + 0 看全部'
        : null
  }
  const grips = [new T.Group(), new T.Group()]
  cam.add(...grips)
  const tails = grips.map((g) => {
    const tail = new T.Group()
    g.add(tail)
    return tail
  })
  const held = tails.map((g) =>
    Array.from({ length: 5 }, (_, i) => sticker(g, 0, -i * 0.095, 0, 0.15)),
  )
  const contact = new T.Vector3()
  function pasteAge(s, c, h) {
    const a = c?.paste
    if (
      !a ||
      a.day !== s.day ||
      a.h !== 1 - h ||
      s.hands[h] !== c ||
      a.id !== c.label?.id ||
      a.n !== c.label?.n ||
      (s.hands[a.h] && !s.hands[a.h].strip)
    )
      return Infinity
    return Math.max(0, s.time - a.at)
  }
  const pairContact = [new T.Vector3(), new T.Vector3()]
  function pairPose(s, c, h) {
    const pair = s.printer.pair
    if (
      !pair ||
      pair.day !== s.day ||
      pair.near !== !!s.printerNear ||
      c.label?.id !== pair.id ||
      c.label.n !== pair.numbers[h]
    )
      return
    const age = s.time - pair.at - h * 0.055
    if (age >= 0.43) return
    // Both rims must fit in reach, even when approaching from the side.
    for (const i of [0, 1]) {
      const v = pairContact[i].set(
        x + (pair.near ? printerTravel : 0) + (i ? 0.123 : -0.123),
        1.145,
        0.737,
      )
      cam.worldToLocal(v)
      if (
        v.z > -0.36 ||
        v.z < -1.48 ||
        Math.abs(v.x) > 0.54 ||
        v.y < -0.78 ||
        v.y > -0.1
      )
        return
    }
    return {
      target: pairContact[h],
      hide: age < 0.14,
      t:
        T.MathUtils.smoothstep(age, 0, 0.14) -
        T.MathUtils.smoothstep(age, 0.21, 0.43),
    }
  }
  const peeling = (s, c, h) => pasteAge(s, c, h) < 0.17
  function hold(s, cups) {
    grips.forEach((g, h) => {
      const side = h ? 1 : -1,
        strip = s.hands[h]?.strip,
        c = s.hands[1 - h]
      const age = pasteAge(s, c, 1 - h)
      g.visible = !!strip || age < 0.34
      if (!g.visible) return
      // Raise long strips just enough to see the last ticket. Extend the
      // arm during inspection so the whole run still fits below the wrist.
      const count = (strip?.length ?? 0) + (age < 0.17 ? 1 : 0)
      const depth = 0.51 * Math.max(1, cam.zoom / 1.18)
      const halfHeight = depth / cam.projectionMatrix.elements[5]
      const liftTo = (count - 1) * 0.095 + 0.047 - halfHeight * 0.94
      const spread = Math.min(0.275, halfHeight * cam.aspect * 0.96 - 0.075)
      g.position.set(side * spread, Math.max(-0.068, liftTo), -depth)
      g.rotation.set(0, 0, 0)
      tails[h].position.y = 0
      const lifted = s.hands[h]?.lifted
      const elapsed = lifted?.day === s.day ? s.time - lifted.at : Infinity
      if (
        elapsed < 0.23 &&
        c &&
        !c.tool &&
        !c.label &&
        strip?.length === 1 &&
        lifted.id === peelId(strip[0])
      ) {
        const cup = cups[1 - h]
        contact
          .set(0, cupLabelY, 0.105)
          .applyQuaternion(cup.quaternion)
          .add(cup.position)
        const t = T.MathUtils.smoothstep(elapsed, 0, 0.23)
        g.position.lerp(contact, 1 - t)
        g.position.z += 0.07 * Math.sin(Math.PI * t)
        g.rotation.z = side * 0.3 * Math.sin(Math.PI * t)
      }
      if (age < 0.34) {
        const reach =
          T.MathUtils.smoothstep(age, 0, 0.17) *
          (1 - T.MathUtils.smoothstep(age, 0.17, 0.34))
        const cup = cups[1 - h]
        contact
          .set(0, cupLabelY, 0.105)
          .applyQuaternion(cup.quaternion)
          .add(cup.position)
        if (age >= 0.17) tails[h].position.y = -0.095 * reach
        g.position.lerp(contact, reach)
        const lift = Math.sin(Math.PI * reach)
        g.position.z += 0.07 * lift
        g.rotation.z = side * 0.21 * lift
      }
      held[h].forEach((show, i) =>
        show(age < 0.17 ? (i === 0 ? c.label : strip?.[i - 1]) : strip?.[i]),
      )
    })
  }
  // Keep existing ink and GPU textures when another booking fills a page.
  const cols = 10,
    rows = paperPage / cols
  const pages = []
  const mesh = new T.Mesh(new T.BufferGeometry(), [])
  mesh.name = '标签纸带'
  mesh.frustumCulled = false
  scene.add(mesh)
  let geo, pos, uv, step, creases
  function reserve(size) {
    if (pages.length && size <= pages.length * paperPage) return
    do {
      const page = stock(128 * cols, 80 * rows)
      page.ctx.scale(0.5, 0.5)
      pages.push(page)
    } while (size > pages.length * paperPage)
    mesh.material =
      pages.length === 1 ? pages[0].material : pages.map((p) => p.material)
    mesh.geometry.dispose()
    geo = mesh.geometry = new T.BufferGeometry()
    const capacity = pages.length * paperPage
    pos = new T.BufferAttribute(new Float32Array(capacity * 12), 3)
    uv = new T.BufferAttribute(new Float32Array(capacity * 8), 2)
    const indices = []
    for (let i = 0; i < capacity; i++) {
      const a = i * 4
      indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
    }
    geo.setAttribute('uv', uv)
    geo.setAttribute('position', pos)
    geo.setIndex(indices)
    step = paperStep(capacity)
    step.load(creases)
  }
  reserve(1)
  let folded = false
  function edge(i, units) {
    if (folded) {
      const { cx, y, z } = trayBend(units, previousLength - 1 + previousFeed)
      pos.setXYZ(i, cx - 0.112, y, z)
      pos.setXYZ(i + 1, cx + 0.112, y, z)
      return z
    }
    const { cx, y, z } = paperBend(units)
    const k = Math.ceil(units)
    const fraction = k - units
    const shift = fraction
      ? T.MathUtils.lerp(step.drag[k], step.drag[k - 1], fraction)
      : step.drag[k]
    const height =
      y +
      (fraction
        ? T.MathUtils.lerp(step.lift[k], step.lift[k - 1], fraction)
        : step.lift[k])
    pos.setXYZ(i, cx + shift - 0.112, height, z)
    pos.setXYZ(i + 1, cx + shift + 0.112, height, z)
    return z
  }
  let previousLength = -1,
    previousFeed = -1
  function layout(length, feed, moved) {
    if (!moved && length === previousLength && feed === previousFeed) return
    previousLength = length
    previousFeed = feed
    geo.setDrawRange(0, length * 6)
    geo.clearGroups()
    for (let i = 0; i < length; i++) {
      const cell = cells[i] % paperPage
      if (pages.length > 1) {
        const page = Math.floor(cells[i] / paperPage)
        const group = geo.groups.at(-1)
        if (group?.materialIndex === page) group.count += 6
        else geo.addGroup(i * 6, 6, page)
      }
      const end = length - i - 1 + feed
      const z0 = edge(i * 4, Math.max(0, end - 1))
      const z1 = edge(i * 4 + 2, end)
      // Readable ink on the returning folds, never mirrored characters.
      for (let j = 0; j < 4; j++) {
        const v = Math.floor(j / 2)
        uv.setXY(
          i * 4 + j,
          ((cell % cols) + (j % 2)) / cols,
          1 - (Math.floor(cell / cols) + (z1 < z0 ? 1 - v : v)) / rows,
        )
      }
    }
    pos.needsUpdate = uv.needsUpdate = true
  }
  // Keep the ink in its atlas cell when a strip is removed or returned.
  // Reserve every surviving cell before recycling any absent ticket.
  const cells = []
  const atlas = new Map()
  const occupants = []
  let previous = [],
    lastTime,
    lastDay
  function bind(s, roll, size) {
    if (previous.length === size) {
      let i = 0
      while (i < size && sameInk(previous[i], roll[i], stepped(s, roll[i]))) i++
      if (i === size) return false
    }
    previous = roll
      .slice(0, size)
      .map((l) => ({ ...l, scuffed: stepped(s, l) }))
    const keys = previous.map((l) =>
      [
        l.id,
        l.n,
        l.qty,
        l.drink,
        l.ice,
        l.sugar,
        l.extraPearls,
        l.void,
        l.amended,
        l.scuffed,
        l.remake,
      ].join('/'),
    )
    const live = new Set(keys)
    let cursor = 0
    for (const [i, key] of keys.entries()) {
      if (!atlas.has(key)) {
        while (live.has(occupants[cursor])) cursor++
        atlas.delete(occupants[cursor])
        occupants[cursor] = key
        atlas.set(key, cursor)
        const page = pages[Math.floor(cursor / paperPage)]
        paint(
          page.ctx,
          previous[i],
          (cursor % cols) * 256,
          Math.floor((cursor % paperPage) / cols) * 160,
        )
        page.dirty = true
        cursor++
      }
      cells[i] = atlas.get(key)
    }
    for (const page of pages)
      if (page.dirty) {
        page.material.map.needsUpdate = true
        page.dirty = false
      }
    return true
  }
  function update(s, beep) {
    const offset = s.printerNear ? printerTravel : 0
    for (const [part, base] of mount) part.position.x = base + offset
    mesh.position.x = offset
    rush.visible = !!s.rushPrinter
    buyRush.visible = !rush.visible
    const roll = s.printer.roll
    const size = roll.length
    reserve(size)
    let count = 0
    // A tear and a new print can occur in the same frame. Returning old
    // stock (including after a reload) is silent.
    let printed = false
    for (const l of roll) {
      if (l.at > s.time) break
      if (lastDay === s.day && l.at > lastTime) printed = true
      count++
    }
    if (printed) beep(count === roll.length)
    lastTime = s.time
    lastDay = s.day
    const length = Math.min(count + 1, size)
    const newest = roll[length - 1]
    const feed = newest
      ? T.MathUtils.clamp(1 + (s.time - newest.at) / printTime, 0, 1)
      : 0
    const switched = folded !== !!s.foldTray
    folded = !!s.foldTray
    for (const m of catcher) m.visible = folded
    mounted.visible = folded
    buyTray.visible = !folded
    cleanKey.visible = markedCount(s) > 0
    const ink = bind(s, roll, size)
    const scuffed = creases !== s.paperCreases
    if (scuffed) step.load((creases = s.paperCreases))
    layout(length, feed, ink || scuffed || switched)
  }
  return {
    update,
    hold,
    peeling,
    pairPose,
    grips,
    turn,
    showClip,
    remake: () => !!visible?.first.remake,
    command: (single) => (visible ? clipId(visible.first, { single }) : null),
  }
}

// One reusable print surface per bag model, allocated on the first lift.
export function bagSlip(parent) {
  let mesh, ctx, previous
  return (bag) => {
    if (!bag.slip?.length) {
      if (mesh) mesh.visible = false
      return
    }
    if (!mesh) {
      const paper = stock(384, 88)
      ctx = paper.ctx
      mesh = new T.Mesh(new T.PlaneGeometry(0.36, 0.0825), paper.material)
      mesh.position.set(0, 0.122, 0.253)
      parent.add(mesh)
    }
    mesh.visible = true
    const text = '#' + bag.cups[0].label.id + '  |  ' + bag.slip.join(' · ')
    if (previous === text) return
    previous = text
    ctx.fillStyle = '#fff7dd'
    ctx.fillRect(0, 0, 384, 88)
    ctx.fillStyle = '#13534a'
    ctx.font = 'bold 52px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, 192, 62, 362)
    mesh.material.map.needsUpdate = true
  }
}
