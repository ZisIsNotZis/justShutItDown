import { basketVisible } from './citrus-stock.js'
import { recipe } from './drinks.js'
import { cutSound } from './produce-view.js'
import {
  trayUsed,
  rinsePoint,
  sliceX,
  staleCitrus,
  slicePeriod,
} from './citrus-prep.js'
import * as T from 'three'
import { impactAge } from './pulp-view.js'
let slice, curved
function wheel(wall) {
  if (!slice) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.translate(64, 64)
    function paint(radius, color, from = 0, to = 2 * Math.PI) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(0, 0, radius, from, to)
      ctx.lineTo(0, 0)
      ctx.fill()
    }
    paint(64, '#77ad1b')
    paint(57, '#fffacf')
    for (let i = 0; i < 9; i++) {
      ctx.rotate((2 * Math.PI) / 9)
      paint(51, i % 2 ? '#ffc938' : '#f9e858', 0.035, 0.66)
    }
    paint(8, '#fffacf')
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    slice = new T.Mesh(
      new T.CircleGeometry(0.039, 24),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    )
  }
  const m = slice.clone()
  if (wall) {
    // Two slices press against the cup just outside the liquid mesh.
    // Bend their edges to fit inside the 98 mm cup radius.
    if (curved) {
      m.geometry = curved
      return m
    }
    m.geometry = curved = slice.geometry.clone()
    const points = m.geometry.attributes.position
    for (let i = 0; i < points.count; i++)
      points.setZ(i, Math.sqrt(0.091 ** 2 - points.getX(i) ** 2) - 0.091)
  }
  return m
}
export function lemonSlices(parent) {
  const group = new T.Group()
  parent.add(group)
  const slices = Array.from({ length: 7 }, (_, i) => {
    const m = wheel(i < 2)
    group.add(m)
    m.rotation.z = i < 2 ? 0 : 2 * i
    return m
  })
  return (s, c) => {
    group.visible = !!c.lemon
    if (!group.visible) return
    const bounce = Math.max(0, 1 - impactAge(s, c) / 0.25)
    const depth = 0.0004 * c.tea
    slices.forEach((m, i) => {
      const a = i * 2.4 + (c.zest || 0) * 0.37 + (i < 2 ? 0.7 : 0)
      const radius = i < 2 ? 0.091 : 0.041
      const height = Math.min(
        0.223,
        0.04 +
          i * 0.009 +
          depth * (i < 2 ? 0.85 : 0.77) +
          (c.fruit ? 0.035 : 0),
      )
      m.position.set(
        Math.cos(a) * radius,
        height + 0.014 * bounce,
        Math.sin(a) * radius,
      )
      m.rotation.y = i < 2 ? Math.PI / 2 - a : a
      m.rotation.x = i < 2 ? 0 : -1.33 + 0.28 * Math.sin(a) + bounce * 0.75
      m.scale.y = 1 - (c.juice || 0) * 0.115
    })
  }
}
export function lemonBench(scene, box, sign) {
  const group = new T.Group()
  scene.add(group)
  const rinse = sign(
    '撤盘冲洗',
    ...rinsePoint,
    0.29,
    0.094,
    '#a5301f',
    '#fff6df',
    '撤盘冲洗',
  )
  const post = box(
    rinsePoint[0],
    1.76,
    0.21,
    0.04,
    0.13,
    0.04,
    0x315635,
    null,
    group,
  )
  const jets = Array.from({ length: 5 }, (_, i) =>
    box(
      -1.35 + i * 0.05,
      1.79,
      0.23,
      0.008,
      0.095,
      0.008,
      0x78dfff,
      null,
      group,
    ),
  )
  const plates = []
  for (const [x, key, title] of [
    [sliceX, '切柠檬', '按住切片'],
    [-1.25, '柠檬片', '柠檬七片'],
    [-0.945, '捶皮', '沿壁捶皮'],
  ]) {
    box(x, 1.65, 0.211, 0.294, 0.133, 0.11, 0x285b21, key, group)
    plates.push(
      sign(
        title,
        x,
        1.65,
        0.27,
        0.284,
        0.12,
        key === '柠檬片' ? '#e8f76c' : '#ffbe38',
        '#18391b',
        key,
      ),
    )
  }
  const blade = box(
    sliceX + 0.014,
    1.81,
    0.2,
    0.014,
    0.107,
    0.126,
    0xddddcf,
    null,
    group,
  )
  const grip = box(
    sliceX + 0.014,
    1.87,
    0.2,
    0.038,
    0.022,
    0.132,
    0xd04420,
    null,
    group,
  )
  const housing = box(
    sliceX,
    1.973,
    0.18,
    0.19,
    0.12,
    0.153,
    0x315635,
    null,
    group,
  )
  const lamp = box(
    sliceX,
    1.975,
    0.26,
    0.119,
    0.027,
    0.012,
    0xffc355,
    null,
    group,
  )
  const piston = box(
    sliceX + 0.014,
    1.91,
    0.2,
    0.023,
    0.19,
    0.025,
    0xc7cfcf,
    null,
    group,
  )
  const fruit = new T.Mesh(
    new T.SphereGeometry(0.05, 18, 12),
    new T.MeshStandardMaterial({ color: 0xe9dd25 }),
  )
  group.add(fruit)
  const discs = Array.from({ length: 28 }, (_, i) => {
    const m = wheel(i < 2)
    group.add(m)
    m.rotation.z = i * 0.7
    if (i < 7) {
      m.rotation.y = 1.14
      m.position.set(sliceX + 0.045 + i * 0.012, 1.757, 0.22)
    } else {
      m.position.set(
        -1.349 + Math.floor((i - 7) / 7) * 0.1,
        1.756 + (i % 7) * 0.006,
        0.214 - (i % 7) * 0.009,
      )
      m.rotation.x = -0.86
    }
    return m
  })
  const lip = box(
    -1.25,
    1.728,
    0.269,
    0.289,
    0.018,
    0.013,
    0xdbe9c9,
    null,
    group,
  )
  let heard
  return (s, audio) => {
    const p = s.citrus
    const active =
      trayUsed(s) ||
      basketVisible(s) ||
      s.hands.some((c) => c?.lemon || recipe(c?.label)?.lemon)
    post.visible = rinse.visible = trayUsed(s)
    jets.forEach((m, i) => {
      m.visible = !!p?.wash
      if (m.visible) m.scale.y = 0.68 + 0.3 * Math.sin(i + s.time * 35)
    })
    group.visible = active
    if (active) {
      const n = p?.fruit?.n || 0
      if (
        audio &&
        p?.day === s.day &&
        p.last !== heard &&
        s.time - p.last < slicePeriod
      )
        cutSound(audio, { n: n || 7, citrus: true })
      heard = p?.last
      fruit.visible = !!n
      fruit.scale.x = (7 - n) * 0.21
      fruit.position.set(sliceX + 0.008 - 0.05 * fruit.scale.x, 1.767, 0.21)
      const t = p?.day === s.day ? (s.time - p.last) / slicePeriod : 1
      blade.position.y = 1.829 - 0.06 * Math.sin(Math.PI * Math.min(1, t))
      grip.position.y = blade.position.y + 0.06
      housing.visible = lamp.visible = piston.visible = !!s.sliceMotor
      piston.position.y = grip.position.y + 0.091
      lamp.material.color.setHex(
        p?.motor ? 0xff8e20 : p?.ready.length ? 0x71ff6a : 0x889797,
      )
      discs.forEach(
        (m, i) =>
          (m.visible = i < 7 ? i < n : i - 7 < (p?.ready.length || 0) * 7),
      )
      lip.material.color.setHex(
        staleCitrus(s, p?.ready[0]) ? 0xf03322 : 0xdbe9c9,
      )
    }
    for (const m of plates) m.visible = active
  }
}
