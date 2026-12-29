import { pearlBed } from './pearl-motion.js'
import { melonHits, citrusMl } from './lemon.js'
import { lemonSlices } from './lemon-view.js'
import { cupExpired, cupWarning } from './freshness.js'
import * as T from 'three'
import { mixProgress, milkBands } from './mixing.js'
import {
  menu,
  stratified,
  slushLeft,
  slushWindow,
  foamDepth,
  handPeriod,
} from './drinks.js'
import { meltWater } from './cup-ice.js'
import { liquidView } from './slosh.js'
import { pulpView, melonChunks } from './pulp-view.js'
const pinkTint = new T.Color(0xffaba4),
  citrusTint = new T.Color(0xf4ca39),
  blackMilkTint = new T.Color(0xbf804b),
  liquidTint = new T.Color(0xe4b585),
  red = 0xe43935
// Matching rings let the layers shear together under acceleration.
// A flat ring disappears behind a lid when seen from across the bench.
const lip = new T.LatheGeometry(
  [new T.Vector2(0.092, 0), new T.Vector2(0.1, 0), new T.Vector2(0.1, -0.013)],
  32,
)
const column = new T.CylinderGeometry(0.088, 0.088, 1, 32)

const bubbleGeometry = new T.SphereGeometry(0.006, 8, 6)
export function strokeLift(c, now) {
  const t = now - (c.shakenAt ?? -1)
  return t >= 0 && t < handPeriod
    ? Math.sin((t * Math.PI * 2) / handPeriod) * 0.057
    : 0
}
export function cupContents(g, hand, box, round, camera) {
  const rim = new T.Mesh(
    lip,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
  )
  rim.position.y = 0.278
  g.add(rim)
  function layer(color) {
    const mesh = new T.Mesh(column, new T.MeshStandardMaterial({ color }))
    g.add(mesh)
    return mesh
  }
  const liquid = layer(red),
    blend = layer(0xffffff)
  const pulp = pulpView(g, melonChunks(g), camera)
  const { pearls, show: showPearls } = pearlBed(g)
  const head = round(0, 0, 0, 0.089, 0.03, 0xffefc4, null, g)
  const bubbles = new T.InstancedMesh(
    bubbleGeometry,
    new T.MeshStandardMaterial({ color: 0xfff8d3, roughness: 0.45 }),
    64,
  )
  for (let n = 0; n < 64; n++) {
    const angle = n * 2.4,
      radius = 0.082 + 0.003 * Math.sin(n * 5),
      size = 0.55 + (0.55 * (n % 5)) / 4
    bubbles.setMatrixAt(
      n,
      new T.Matrix4()
        .makeScale(size, size, size)
        .setPosition(
          radius * Math.cos(angle),
          0.003 * Math.sin(n * 1.7),
          radius * Math.sin(angle),
        ),
    )
  }
  g.add(bubbles)
  const milkLayer = layer(0xffefd1)
  const sugarMarks = [0, 1, 2].map((j) =>
    box(
      0,
      0.209 + j * 0.02,
      0.1,
      0.088,
      0.013,
      0.009,
      j === 2 ? 0xe73320 : 0xf19b08,
      null,
      g,
    ),
  )

  const fluid = liquidView(g, hand, liquid, milkLayer, head, bubbles, blend)
  let slices
  function fill(s, c, job, audio = null, motor = 0, milkAmount = c.milk) {
    if (c.lemon) slices ??= lemonSlices(g)
    slices?.(s, c)
    rim.material.color.set(
      c.stale || c.tainted || cupExpired(s, c)
        ? 0xb71918
        : cupWarning(s, c)
          ? 0xff9800
          : 0xfff0cf,
    )
    const sugar = job?.field === 'sugar' ? job.amount : c.sugar
    sugarMarks.forEach((m, j) => (m.visible = sugar >= j + 1))
    showPearls(s, c, motor)
    const base = (c.pearls || 0) * 45 * 0.0004
    pulp(s, c, base, audio)
    const layered = stratified(c) || c.milkBelow
    const syrup = (sugar || 0) * 10
    const milk = job?.field === 'milk' ? job.amount : milkAmount
    const milkHeight =
      ((milk || 0) + (layered ? syrup + (c.fruit ? 100 : 0) : 0)) * 0.0004
    const tint = c.fruit ? pinkTint : c.black ? blackMilkTint : liquidTint
    const progress = milk ? mixProgress(c, s.time, motor) : 0
    const height =
      0.0004 *
        ((job?.field === 'tea' ? job.amount : c.tea) +
          (c.lemon ? citrusMl : 0) +
          meltWater(c, s.time) +
          (layered ? 0 : syrup)) +
      (c.fruit && !layered ? 0.04 * Math.min(1, melonHits(c) / 4) : 0)
    const bands = milkBands(c, milkHeight, height, progress)
    liquid.visible = bands.tea > 0
    liquid.scale.y = bands.tea
    liquid.position.y = base + bands.teaY + bands.tea / 2
    blend.visible = bands.blend > 0
    blend.scale.y = bands.blend
    blend.position.y = base + bands.blendY + bands.blend / 2
    blend.material.color.copy(tint)
    const frost = slushLeft(c, s.time) / slushWindow
    const depth = frost ? 0.026 * frost : foamDepth(c, s.time)
    head.visible = depth > 0
    bubbles.visible = head.visible
    if (head.visible) {
      head.material.color.set(frost || c.fruit ? 0xff999e : 0xffefc4)
      head.position.y = base + height + milkHeight + depth / 2
      head.scale.y = depth / 0.03
      bubbles.position.y = base + height + milkHeight + depth
      bubbles.count = Math.ceil((64 * depth) / 0.04)
    }
    milkLayer.visible = bands.milk > 0
    milkLayer.material.color
      .set(layered ? (c.fruit ? pinkTint : 0xfff8e4) : 0xffefd1)
      .lerp(tint, progress * 0.5)
    milkLayer.scale.y = bands.milk
    milkLayer.position.y = base + bands.milkY + bands.milk / 2
    liquid.material.color.set(
      c.fruit
        ? melonHits(c) >= 4
          ? 0xff5550
          : red
        : c.black
          ? 0x9c4019
          : 0xebad37,
    )
    if (c.lemon) {
      const goal = menu[c.label?.drink]?.infusion
      if (goal) liquid.material.color.lerp(citrusTint, (c.infused ?? 0) / goal)
      else liquid.material.color.set(c.fruit ? 0xff794a : 0xf4ca39)
    }
    if (c.slushUntil)
      liquid.material.color.setRGB(
        1,
        0.068 + 0.18 * frost,
        0.075 + 0.18 * frost,
      )
    else if (c.blended) liquid.material.color.set(0xff8391)
    else if (layered) liquid.material.color.set(0xc66a18)
    if (c.milk) liquid.material.color.lerp(tint, progress * 0.5)

    return { base, depth: height + milkHeight }
  }
  return { liquid, head, fluid, fill, rim, blend, milkLayer, pearls }
}
