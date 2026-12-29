import { tankStage } from './brew.js'
import { basketPanel } from './basket-view.js'
import { price, feedPrice, feedKeys } from './reserve.js'
import { basketLamp, brewFace } from './brew-view.js'
import { liftPrice } from './brew.js'
export function reserveView(box, round, sign) {
  const x = 0.68,
    id = '备茶桶',
    green = 0x185446
  const buy = sign(
    '备茶桶 ¥' + price,
    x,
    1.85,
    0.075,
    0.52,
    0.14,
    '#8d4226',
    '#ffedc4',
    id,
  )
  const body = round(x, 1.995, -0.216, 0.265, 0.56, green, id)
  const foot = box(x, 1.7, -0.205, 0.55, 0.04, 0.52, 0xc3cbc4, id)
  const lid = round(x, 2.28, -0.216, 0.232, 0.062, 0xf6be50, id)
  const basket = round(x, 2.2, -0.216, 0.202, 0.15, 0xa4afae, id)
  const lamp = box(x, 2.19, 0.052, 0.32, 0.048, 0.025, 0x213432, id)
  const label = sign(
    '备茶 / 提篮',
    x,
    2.075,
    0.076,
    0.414,
    0.13,
    '#07564a',
    '#fff6dc',
    id,
  )
  const face = brewFace(label, '备茶 / 提篮')
  const liftId = '备桶提篮器'
  const mount = box(x + 0.223, 2.382, -0.01, 0.038, 0.34, 0.052, 0x345343)
  const motor = box(
    x + 0.27,
    2.345,
    -0.175,
    0.087,
    0.34,
    0.13,
    0xe5b143,
    liftId,
  )
  const upgrade = sign(
    '备桶提篮 ¥' + liftPrice,
    x,
    2.55,
    0.06,
    0.56,
    0.12,
    '#8d4226',
    '#fff6dc',
    liftId,
  )
  const installed = sign(
    '备桶自动提篮',
    x,
    2.55,
    0.06,
    0.56,
    0.12,
    '#185446',
    '#fff6dc',
    liftId,
  )
  const delegated = sign(
    '小禾 · 泡备茶',
    x,
    2.55,
    0.06,
    0.56,
    0.12,
    '#285776',
    '#fff6dc',
    liftId,
  )
  const outlet = sign(
    '下放 ↓',
    x,
    1.851,
    0.079,
    0.344,
    0.125,
    '#ffc247',
    '#203833',
    '备茶下放',
  )
  const dispensing = sign(
    '可接茶 ↓',
    x,
    1.851,
    0.079,
    0.344,
    0.125,
    '#097653',
    '#fff6dc',
    '备茶下放',
  )
  const panel = basketPanel(box, sign, x, 2.325, 0.053, '备桶取渣')
  const modes = [
    '空桶自补 ¥' + feedPrice,
    '自补 · 停',
    '自补 · 开',
    '下放中 ↓',
  ].map((title, i) =>
    sign(
      title,
      x,
      1.683,
      0.084,
      0.48,
      0.108,
      ['#853621', '#6a5250', '#145b53', '#1266ac'][i],
      '#fff6dc',
      feedKeys[Math.min(i, 2)],
    ),
  )
  const pipe = box(0.35, 1.815, 0.021, 0.22, 0.051, 0.05, 0x99afae, '备茶下放')
  const gauge = box(x + 0.214, 1.936, -0.031, 0.038, 0.386, 0.04, 0xeda035, id)
  const parts = [mount, body, foot, lid, basket, lamp, label, outlet, pipe]
  return (s, dt) => {
    const v = s.reserve
    const mode = s.autoFeed == null ? 0 : !s.autoFeed ? 1 : v?.flow ? 3 : 2
    modes.forEach((m, i) => (m.visible = !!v && i === mode))
    buy.visible = !v
    for (const m of parts) m.visible = !!v
    dispensing.visible = !!(v?.flow && s.tea)
    outlet.visible = !!v && !dispensing.visible
    panel(v?.leaves)
    gauge.visible = !!v?.tea
    motor.visible = !!v?.autoLift
    delegated.visible = motor.visible && !!s.prepper?.teaReserve
    installed.visible = motor.visible && !delegated.visible
    upgrade.visible = !!v && !v.autoLift
    if (!v) return
    face(v, s.time)
    const down = (v.brew && !tankStage(v, s.time)) || v.steepedAt != null
    lid.position.y +=
      ((down ? 2.28 : 2.41) - lid.position.y) * (1 - Math.exp(-14 * dt))
    basket.position.y = lid.position.y - 0.08
    gauge.scale.y = v.tea / 3000
    gauge.position.y = 1.743 + 0.193 * gauge.scale.y
    lamp.material.emissive.setHex(basketLamp(v, s.time, v.tea ? 0x119eb1 : 0))
    pipe.material.color.setHex(v.flow && !tankStage(s, s.time) ? 0xe39929 : 0x99afae)
  }
}
