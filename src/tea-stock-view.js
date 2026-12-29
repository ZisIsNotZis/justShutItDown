import { basketPanel } from './basket-view.js'
import * as T from 'three'
import { teaBoxSize, cartonBags } from './tea-stock.js'
const gold = 0xf2b638,
  paper = 0xffebc9
// The same packing slip is visible on the receiving dock and in either
// hand. Only repaint on a change of contents (including partial returns).
function cartonSlip(mesh) {
  const map = mesh.material.map
  const canvas = map.image
  canvas.width = 480
  canvas.height = 240
  const ctx = canvas.getContext('2d')
  let previous
  return (bags, dry = false) => {
    mesh.visible = bags > 0
    if (!mesh.visible || (dry ? -bags : bags) === previous) return
    previous = dry ? -bags : bags
    ctx.fillStyle = '#fff4d2'
    ctx.fillRect(0, 0, 480, 240)
    if (dry) {
      ctx.fillStyle = '#12473c'
      ctx.fillRect(0, 0, 480, 75)
      ctx.fillStyle = '#fff4d2'
      ctx.font = 'bold 55px sans-serif'
      ctx.fillText('茉莉  ·  半升装', 46, 57, 395)
      ctx.fillStyle = '#12473c'
      ctx.font = '900 92px sans-serif'
      ctx.fillText(bags + ' 升', 25, 169)
      ctx.font = 'bold 55px sans-serif'
      ctx.fillText('共' + bags * 2 + '份', 294, 166, 162)
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle =
          i < bags * 2 ? (i % 2 ? '#138376' : '#12574a') : '#dfcfab'
        ctx.fillRect(26 + i * 73, 193, 62, 28)
      }
      map.needsUpdate = true
      return
    }
    ctx.fillStyle = bags < teaBoxSize * 3 ? '#136c70' : '#12473c'
    ctx.fillRect(0, 0, 165, 240)
    ctx.save()
    ctx.translate(82, 118)
    for (let j = 0; j < 7; j++) {
      ctx.rotate((2 * Math.PI) / 7)
      ctx.fillStyle = '#fff4d2'
      ctx.beginPath()
      ctx.ellipse(0, -32, 16, 30, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.fillStyle = '#ffc742'
    ctx.beginPath()
    ctx.arc(0, 0, 16, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#12473c'
    ctx.font = '900 83px sans-serif'
    ctx.fillText('茉莉茶', 198, 111)
    ctx.fillStyle = bags < teaBoxSize * 3 ? '#136c70' : '#a7341f'
    ctx.font = 'bold 54px sans-serif'
    ctx.fillText(
      (bags < teaBoxSize * 3 ? '余 ' : '整盒 ') + bags + ' 升',
      198,
      198,
    )
    map.needsUpdate = true
  }
}
export function teaStockView(cam, box, sign) {
  const green = 0x12574a
  const rack = 0.625
  box(rack, 1.345, -0.14, 0.45, 0.07, 0.34, green, '茶包')
  box(rack, 1.15, -0.27, 0.065, 0.4, 0.06, green, '茶包')
  const packets = Array.from({ length: teaBoxSize }, (_, i) => {
    const x = rack + (i - 2) * 0.081
    return [
      box(x, 1.51, -0.1, 0.071, 0.25, 0.15, paper, '茶包'),
      box(x, 1.58, -0.1, 0.073, 0.056, 0.16, gold, '茶包'),
    ]
  })
  const pickup = sign(
    '空架 · 后场收茶',
    rack,
    1.43,
    0.052,
    0.44,
    0.13,
    '#ad3c22',
    '#fff6dc',
    '茶包',
  )
  const rackLabel = sign(
    '茉莉茶包',
    rack,
    1.43,
    0.052,
    0.44,
    0.13,
    '#07564a',
    '#fff6dc',
    '茶包',
  )
  sign(
    '订茶 · 五包',
    rack,
    1.24,
    0.052,
    0.415,
    0.118,
    '#ffc247',
    '#203833',
    '订茶',
  )
  const singles = Array.from({ length: 5 }, (_, i) =>
    box(rack, 1.52, -0.084 + i * 0.029, 0.072, 0.21, 0.022, 0x35c7bc, '小茶包'),
  )
  const litre = sign(
    '取小袋 +1升',
    rack,
    1.078,
    0.052,
    0.425,
    0.118,
    '#12617a',
    '#fff6dc',
    '小茶包',
  )
  const half = sign(
    '小袋 +0.5升',
    rack,
    1.078,
    0.052,
    0.425,
    0.118,
    '#803341',
    '#fff6dc',
    '小茶包',
  )
  const panel = basketPanel(box, sign, 0, 1.992, 0.02, '取茶渣')
  box(-1.52, 0.43, 3.22, 0.76, 0.86, 0.61, green, '收茶')
  const cargo = box(-1.52, 0.956, 3.114, 0.292, 0.192, 0.124, 0xc28943, '收茶')
  const band = box(-1.52, 0.987, 3.114, 0.3, 0.056, 0.128, gold, '收茶')
  sign(
    '收茶',
    -1.52,
    0.712,
    2.9,
    0.45,
    0.14,
    '#ffbd36',
    '#143c34',
    '收茶',
  ).rotation.y = Math.PI
  const sticker = sign(
    '',
    -1.52,
    0.956,
    3.047,
    0.252,
    0.126,
    '#fff4d2',
    '#12473c',
    '收茶',
  )
  sticker.rotation.y = Math.PI
  const atDock = cartonSlip(sticker)
  const models = []
  const held = [-1, 1].map((side) => {
    const parcel = teaParcel(cam, box, sign, side)
    models.push(parcel.g)
    return parcel.draw
  })
  return (s) => {
    const b = s.leaves
    half.visible = !!b.half
    litre.visible = !b.half
    pickup.visible = b.eta === 0 && !b.packets && !b.singles
    rackLabel.visible = !pickup.visible
    packets.forEach((pair, i) =>
      pair.forEach((m) => (m.visible = i < b.packets)),
    )
    singles.forEach((m, i) => {
      m.visible = i < 2 * (b.singles || 0)
      m.position.x = rack + (b.packets - 2) * 0.081
    })
    panel(b)
    cargo.visible = band.visible = b.eta === 0
    atDock(cargo.visible ? (b.dockBags ?? teaBoxSize * 3) : 0)
    band.material.color.setHex(b.dockBags < teaBoxSize * 3 ? 0x35c7bc : gold)
    held.forEach((draw, h) => draw(s.hands[h]))
    return models
  }
}

export function teaParcel(parent, box, sign, side, peer = false) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(side * 0.24, -0.24, -0.57)
  g.rotation.z = side * 0.13
  const face = sign('', 0, 0, 0.032, 0.126, 0.126)
  g.add(face)
  const inHand = cartonSlip(face)
  const wrap = box(0, 0, 0, 0.146, 0.192, 0.06, paper, null, g)
  const strip = box(0, 0.031, 0, 0.15, 0.056, 0.062, gold, null, g)
  if (peer) g.rotation.y = Math.PI
  const draw = (item) => {
    const kind = item?.tool
    g.visible = ['茶包', '红茶包', '湿茶包', '茶盒'].includes(kind)
    if (!g.visible) return
    const carton = kind === '茶盒'
    if (peer) g.position.set(0, 0, 0)
    else
      g.position.set(
        side * (carton ? 0.305 : 0.24),
        carton ? -0.163 : -0.213,
        carton ? -0.685 : -0.57,
      )
    const dry = kind === '茶包'
    inHand(carton ? cartonBags(item) : dry ? (item.litres ?? 3) : 0, dry)
    face.scale.y = dry ? 0.56 : 1
    face.position.y = dry ? -0.042 : 0
    const size = kind === '茶包' ? (item.litres ?? 3) / 3 : 1
    g.scale.set(carton ? 2 : 0.5 + size / 2, 1, carton ? 0.124 / 0.06 : size)
    strip.material.color.setHex(
      (carton && cartonBags(item) < teaBoxSize * 3) || size < 1
        ? 0x35c7bc
        : gold,
    )
    wrap.material.color.setHex(
      carton
        ? 0xc28943
        : kind === '红茶包'
          ? 0xbc3e20
          : kind === '湿茶包'
            ? 0x77502d
            : paper,
    )
    strip.visible = kind !== '湿茶包'
  }
  return { g, draw }
}
