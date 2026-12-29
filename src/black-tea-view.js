import {
  redX,
  redZ,
  redGrace,
  redWarning,
  redLiftLeft,
} from './black-pot-state.js'
import { blackStage } from './black-tea.js'

// A wall shelf above the dry goods hatch. The glass, filter and liquid move
// independently of the three fixed interaction faces.
export function blackTeaView(box, round, plate) {
  const x = redX,
    z = redZ,
    metal = 0x274445,
    gold = 0xf5bc52
  box(x, 1.176, z, 0.343, 0.046, 0.44, metal)
  box(x, 1.61, z, 0.34, 0.03, 0.24, metal)
  const packs = Array.from({ length: 4 }, (_, i) =>
    box(x - 0.12 + i * 0.08, 1.73, z, 0.072, 0.213, 0.075, 0xb9371b, '红茶包'),
  )
  const parcel = box(x, 1.73, z, 0.32, 0.21, 0.115, 0xaf834b, '红茶包')
  const labels = ['取红茶包', '订四包', '配送中', '拆红茶包'].map((t) =>
    plate(t, x, 1.632, 2.88, 0.34, 0.093, '#863417', '#ffeca2', '红茶包'),
  )
  const glass = round(x, 1.344, z, 0.153, 0.26, 0xccfafa, null)
  Object.assign(glass.material, {
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  })
  const tea = round(x, 1.23, z, 0.142, 0.24, 0x9d3711, null)
  const filter = round(x, 1.4, z, 0.094, 0.105, 0x6a4623, null)
  const cap = round(x, 1.46, z, 0.157, 0.028, metal, '泡红茶')
  const knob = round(x, 1.49, z, 0.044, 0.054, gold, '泡红茶')
  box(x, 1.398, z - 0.12, 0.06, 0.06, 0.12, metal, '接红茶')
  const stages = [
    '空壶',
    '浸泡中',
    '提篮',
    '泡苦',
    '可接茶',
    '过期',
    '剩茶渣',
    '洗壶中',
  ]
  const signs = [
    '投红茶 ¥2',
    '浸泡中',
    '提篮！',
    '泡苦了',
    '提篮完成',
    '已过期',
    '待清渣',
    '洗壶中',
    '小禾来泡',
    '小禾 · 浸泡',
    '小禾提篮！',
  ].map((title, i) =>
    plate(
      title,
      x,
      1.488,
      2.833,
      0.422,
      0.106,
      i === 2 || i === 10
        ? '#057463'
        : i >= 8
          ? '#135d7a'
          : i === 0
            ? '#ab4521'
            : '#342926',
      '#fff4d3',
      '泡红茶',
    ),
  )
  const taps = ['接红茶', '阿满接茶'].map((text, i) =>
    plate(
      text,
      x + 0.124,
      1.18,
      2.81,
      0.223,
      0.095,
      i ? '#135d7a' : '#923510',
      '#fff5dc',
      '接红茶',
    ),
  )
  plate(
    '洗红壶',
    x - 0.124,
    1.18,
    2.81,
    0.223,
    0.095,
    '#175767',
    '#fff5dc',
    '洗红壶',
  )
  const bars = Array.from({ length: 5 }, (_, i) =>
    box(x - 0.18, 1.24 + i * 0.039, 2.88, 0.038, 0.029, 0.035, metal),
  )
  return (s) => {
    taps[1].visible = !!(s.staff?.active && s.staff.redTap)
    taps[0].visible = !taps[1].visible
    const stock = s.redStock
    packs.forEach((v, i) => (v.visible = i < stock.count))
    parcel.visible = stock.eta === 0
    labels.forEach(
      (v, i) =>
        (v.visible =
          i === (stock.count ? 0 : stock.eta == null ? 1 : stock.eta ? 2 : 3)),
    )
    const b = s.blackPot,
      stage = blackStage(s)
    const phase = stages.indexOf(stage)
    const face =
      s.prepper?.redOrder && phase < 3 ? stages.length + phase : phase
    signs.forEach((v, i) => (v.visible = i === face))
    const washing = stage === '洗壶中'
    const level = washing ? (b.wash - s.time) / 4 : (b?.ml ?? 0) / 1000
    tea.visible = level > 0
    tea.scale.y = Math.max(0.001, level)
    tea.position.y = 1.216 + 0.12 * level
    const steep = b?.ready ? Math.min(1, (s.time - b.ready + 12) / 12) : 0
    tea.material.color.set(
      washing ? 0x80e0f9 : stage === '泡苦' ? 0x481d17 : 0xb54418,
    )
    if (stage === '浸泡中')
      tea.material.color.setRGB(
        0.86 - 0.42 * steep,
        0.55 - 0.5 * steep,
        0.25 - 0.24 * steep,
      )
    filter.visible = !!b?.ready
    filter.position.y = b?.until ? 1.449 : 1.336
    cap.position.y = b?.until ? 1.51 : 1.46
    knob.position.y = cap.position.y + 0.03
    const lifting = stage === '提篮'
    const remaining = lifting ? redLiftLeft(s) : 0
    const fraction = lifting
      ? remaining / redGrace
      : stage === '浸泡中'
        ? steep
        : level
    const lit = lifting
      ? remaining <= redWarning
        ? 0xff6225
        : 0x13ff83
      : stage === '泡苦' || stage === '过期'
        ? 0xc22513
        : gold
    bars.forEach((v, i) =>
      v.material.color.set(i < Math.ceil(fraction * bars.length) ? lit : metal),
    )
  }
}
