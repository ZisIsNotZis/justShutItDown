import * as T from 'three'
import {
  dockPoint,
  binPoint,
  arrived,
  dockBasket,
  basketVisible,
  isBasket,
  rinsing,
} from './citrus-stock.js'

export function citrusStockView(scene, cam, box, sign) {
  const rear = sign(
    '订收柠檬 · 四颗 ¥2',
    ...dockPoint,
    0.8,
    0.144,
    '#ddeb62',
    '#193827',
    '收柠檬',
  )
  rear.rotation.y = Math.PI
  const front = sign(
    '柠檬架',
    ...binPoint,
    0.349,
    0.126,
    '#205541',
    '#fffad2',
    '柠檬架',
  )
  const supports = new T.Group()
  scene.add(supports)
  for (const [x, y, z] of [dockPoint, binPoint])
    box(
      x,
      y,
      z + (z > 1 ? 0.122 : -0.122),
      0.36,
      0.141,
      0.23,
      0x254839,
      null,
      supports,
    )
  const basket = (...args) => citrusBasket(box, ...args)
  const dock = basket(scene, dockPoint[0], 2.36, 3.14)
  const rack = basket(scene, binPoint[0], 1.779, 0.15)
  const sink = basket(scene, -3.53, 1.105, 0)
  const hands = [-1, 1].map((side) => basket(cam, 0.215 * side, -0.165, -0.49))
  return (s) => {
    rear.visible = front.visible = supports.visible = basketVisible(s)
    const b = s.citrusStock
    const rearBasket = dockBasket(s)
    dock.display(rearBasket && arrived(s, rearBasket) && rearBasket)
    rack.display(b?.place === 'rack' && b)
    sink.display(b?.place === 'sink' && b)
    sink.rotation.y = rinsing(s, b) ? 0.08 * Math.sin(18 * s.time) : 0
    hands.forEach((m, h) => m.display(isBasket(s.hands[h]) && s.hands[h]))
    return hands
  }
}

const geo = new T.SphereGeometry(0.045, 16, 12)
const skin = new T.MeshStandardMaterial({ color: 0xf3e02d })
export function citrusBasket(box, parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  const rail = (...args) => box(...args, 0x248065, null, g)
  rail(0, -0.043, 0, 0.218, 0.016, 0.211)
  for (const side of [-1, 1]) {
    rail(0.104 * side, 0, 0, 0.013, 0.1, 0.21)
    for (const h of [-0.03, 0, 0.03])
      rail(0, h, 0.102 * side, 0.208, 0.016, 0.01)
  }
  const fruit = Array.from({ length: 4 }, (_, i) => {
    const m = new T.Mesh(geo, skin)
    g.add(m)
    m.position.set(i % 2 ? 0.048 : -0.048, 0.016, i > 1 ? 0.046 : -0.046)
    m.scale.y = 1.16
    m.rotation.z = i * 0.5
    return m
  })
  g.display = (b) => {
    g.visible = !!b
    if (b) fruit.forEach((m, i) => (m.visible = i < b.count))
  }
  return g
}
