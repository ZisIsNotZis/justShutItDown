import { cartonWarning, milkSlots } from './milk-lots.js'
import * as T from 'three'
import {
  canBorrow,
  exposureLeft,
  milkPrice,
  smallMilkPrice,
  cartonVolume,
  shelfSize,
} from './milk-stock.js'
// Reuse one texture per visible slot. Holding a carton or rotating the
// shelf changes the ink only when the actual printed lot changes.
function cartonStamp(group, rear, side) {
  const sheet = document.createElement('canvas')
  sheet.width = 256
  sheet.height = 168
  const ctx = sheet.getContext('2d')
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  const face = new T.Mesh(
    new T.PlaneGeometry(0.121, 0.08),
    new T.MeshBasicMaterial({ map }),
  )
  face.position.set(0, 0.048, rear ? -0.06 : 0.06)
  if (rear) face.rotation.y = Math.PI
  group.add(face)
  let previous
  return (pack) => {
    const key = pack.through * 2 + Number(!!pack.small)
    if (previous === key) return
    previous = key
    ctx.fillStyle = '#fff4d5'
    ctx.fillRect(0, 0, 256, 168)
    // Leave the outside edge free for the gripping thumb.
    const center = 128 - side * 20
    const width = side ? 199 : 244
    ctx.textAlign = 'center'
    ctx.fillStyle = '#164660'
    ctx.font = 'bold 82px sans-serif'
    ctx.fillText(cartonVolume(pack) + 'ml', center, 78, width)
    ctx.fillStyle = '#16624e'
    ctx.font = 'bold 64px sans-serif'
    ctx.fillText('至第' + pack.through + '天', center, 150, width)
    map.needsUpdate = true
  }
}
export function cartonModel(parent, box, x, y, z, id = null, grips) {
  const g = new T.Group()
  parent.add(g)
  grips?.push(g)
  g.position.set(x, y, z)
  const clip = milkSlots.includes(id)
    ? box(-0.027, 0.125, -0.045, 0.058, 0.035, 0.048, 0xffb407, null, g)
    : null
  if (clip) {
    box(0, 0.031, -0.012, 0.048, 0.038, 0.009, 0xffdc54, null, clip)
    box(0, 0.031, 0.012, 0.048, 0.038, 0.009, 0xffdc54, null, clip)
  }
  const stamp = cartonStamp(g, !!id, grips ? Math.sign(x) : 0)
  const paper = box(0, 0, 0, 0.126, 0.202, 0.118, 0xfff4d5, id, g)
  const stripe = box(0, -0.034, 0, 0.128, 0.076, 0.12, 0x429bcc, id, g)
  const seal = box(0, 0.105, 0, 0.128, 0.019, 0.12, 0x215a76, id, g)
  const cap = box(0.031, 0.125, 0, 0.044, 0.021, 0.046, 0xeef6ec, id, g)
  return (pack, day) => {
    g.visible = !!pack
    if (!pack) return
    if (clip) clip.visible = !!pack.clip
    stamp(pack)
    g.scale.y = pack.small ? 0.64 : 1
    g.position.y = y - (id && pack.small ? 0.036 : 0)
    const color = pack.consigned ? 0x215a9e : 0x00965c
    seal.material.color.set(color)
    cap.material.color.set(color)
    const left = exposureLeft(pack)
    stripe.material.color.set(
      !left || pack.through < day
        ? 0xbc3121
        : left <= cartonWarning || pack.through === day
          ? 0xffac21
          : 0x429bcc,
    )
    paper.material.color.set(!left || pack.through < day ? 0xe4b09a : 0xfff4d5)
  }
}
export function milkView(scene, cam, box, sign, grips) {
  function plate(text, x, y, z, w, id, bg = '#164f61') {
    const m = sign(text, x, y, z, w, 0.115, bg, '#fffaea', id)
    m.rotation.y = Math.PI
    return m
  }
  function rack(x, y, z, n, id) {
    const w = n * 0.16 + 0.045
    box(x, y, z, w, 0.305, 0.062, 0x163953, id)
    box(x, y - 0.14, z - 0.09, w, 0.03, 0.21, 0xa4d8e3, id)
    const items = Array.from({ length: n }, (_, i) =>
      cartonModel(
        scene,
        box,
        x + (i - (n - 1) / 2) * 0.159,
        y - 0.018,
        z - 0.09,
        id === '奶架' ? milkSlots[i] : id,
      ),
    )
    return (packs, day) => items.forEach((draw, i) => draw(packs[i], day))
  }
  const shelf = rack(0.86, 0.473, 2.805, shelfSize, '奶架')
  const dock = rack(-1.52, 0.41, 2.836, 2, '收奶')
  const label = plate('奶架 · 入柜 / 撤货', 0.86, 0.69, 2.77, 0.555, '奶架')
  const credit = plate(
    '赊奶 2 盒 ¥14',
    0.86,
    0.69,
    2.77,
    0.555,
    '奶架',
    '#aa381e',
  )
  plate('收奶', -1.52, 0.235, 2.721, 0.36, '收奶')
  const buy = plate(
    '订奶 2 盒 ¥' + milkPrice,
    0.205,
    0.69,
    2.77,
    0.527,
    '订奶',
    '#ae4b22',
  )
  const assigned = plate(
    '小禾订奶 · 2盒 ¥' + milkPrice,
    0.205,
    0.69,
    2.77,
    0.527,
    '订奶',
    '#206451',
  )
  const small = plate(
    '小奶 2 盒 ¥' + smallMilkPrice,
    0.205,
    0.54,
    2.77,
    0.527,
    '订小奶',
    '#117364',
  )
  const enroute = plate('鲜奶配送中', 0.205, 0.69, 2.77, 0.527, '订奶')
  const arrived = plate(
    '到货 · 收茶台下',
    0.205,
    0.69,
    2.77,
    0.527,
    '订奶',
    '#11753a',
  )
  const hands = [-1, 1].map((side) =>
    cartonModel(cam, box, 0.22 * side, -0.174, -0.49, null, grips),
  )
  return (s) => {
    const m = s.dairy
    shelf(m.shelf, s.day)
    dock(m.dock, s.day)
    arrived.visible = m.dock.length > 0
    enroute.visible = m.eta !== null
    small.visible = !arrived.visible && !enroute.visible
    credit.visible = canBorrow(s)
    label.visible = !credit.visible
    assigned.visible = !!s.prepper?.milkOrders && small.visible
    buy.visible = !assigned.visible && !credit.visible && small.visible
    hands.forEach((draw, h) =>
      draw(s.hands[h]?.tool === '奶盒' ? s.hands[h] : null, s.day),
    )
  }
}
