import {
  bitter, tankStage,
  liftRemaining,
  liftWarning,
  liftPrice,
  loaderPrice,
} from './brew.js'
import { teaExpired } from './freshness.js'

export function basketLamp(tank, now, idle = 0) {
  if (tankStage(tank, now)) return 0x18ccff
  if (tank.brew) return 0xe68c03
  if (bitter(tank, now) || teaExpired(tank, now)) return 0xff1700
  const left = liftRemaining(tank, now)
  if (left == null) return idle
  if (left <= liftWarning) return now % 1 < 0.5 ? 0xff9900 : 0x9e4500
  return 0x22ff73
}
export function brewFace(mesh, idle) {
  let previous
  return (v, now) => {
    const left = liftRemaining(v, now)
    const label = tankStage(v, now) || (v.brew
      ? (v.autoLift ? '自动提篮' : '浸泡') + ' ' + Math.ceil(v.brew) + '秒'
      : left === 0
        ? '泡苦 · 弃茶'
        : left != null
          ? '提篮剩' + left + '秒'
          : teaExpired(v, now)
            ? '茶已到期'
            : v.tea
              ? v.tea < 50
                ? '不足50ml'
                : '约' + Math.round(v.tea / 50) * 50 + ' ml'
              : v.leaves.spent
                ? '先取茶渣'
                : v.leaves.rinse
                  ? '冲洗中'
                  : idle)
    if (previous === label) return
    previous = label
    const map = mesh.material.map,
      canvas = map.image,
      ctx = canvas.getContext('2d')
    const danger = left === 0 || teaExpired(v, now)
    const warn = left != null && left <= liftWarning
    ctx.fillStyle = danger
      ? '#b43421'
      : warn || v.brew
        ? '#ffcc55'
        : left != null
          ? '#147644'
          : '#07564a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = !danger && (warn || v.brew) ? '#302408' : '#fff6dc'
    ctx.fillText(
      label,
      canvas.width / 2,
      canvas.height / 2,
      canvas.width * 0.93,
    )
    map.needsUpdate = true
  }
}
export function brewView(box, round, sign) {
  const id = '泡茶'
  const face = brewFace(
    sign('泡茶 / 提篮', 0, 1.585, 0.078, 0.48, 0.144, undefined, undefined, id),
    '泡茶 / 提篮',
  )
  const basket = round(0, 1.78, -0.24, 0.219, 0.21, 0xa3a5a1, id)
  const rim = round(0, 1.89, -0.24, 0.248, 0.04, 0x213c36, id)
  const handle = box(0, 1.94, -0.24, 0.22, 0.064, 0.082, 0xffc049, id)
  const lamp = box(0, 1.735, 0.072, 0.39, 0.05, 0.035, 0x35423f, id)
  const motor = box(0.295, 1.88, -0.18, 0.118, 0.43, 0.16, 0xe5b143, id)
  const buy = sign(
    '自动提篮 ¥' + liftPrice,
    -0.52,
    0.69,
    0.614,
    0.64,
    0.158,
    '#07564a',
    '#fff6dc',
    '自动提篮',
  )
  const installed = sign(
    '提篮器已装',
    -0.52,
    0.69,
    0.614,
    0.64,
    0.158,
    '#35423f',
    '#fff6dc',
    '自动提篮',
  )
  const loader = dryHopper(box, sign)
  let y = 0.22
  return (s, dt) => {
    loader(s)
    face(s, s.time)
    const down = (s.brew > 0 && !tankStage(s, s.time)) || s.steepedAt != null
    y += ((down ? 0 : 0.22) - y) * (1 - Math.exp(-14 * dt))
    basket.position.y = 1.78 + y
    rim.position.y = 1.89 + y
    handle.position.y = 1.94 + y
    lamp.material.emissive.setHex(basketLamp(s, s.time))
    motor.visible = installed.visible = !!s.autoLift
    buy.visible = !s.autoLift
  }
}

// The dry packets rest above the boiler, separate from the wet basket.
function dryHopper(box, sign) {
  const x = -0.49,
    y = 2.155
  const labels = [
    '预投仓 ¥' + loaderPrice,
    '放干茶包',
    '已放 1 升',
    '已放 2 升',
    '已放 3 升',
  ].map((text, i) =>
    sign(
      text,
      x,
      y,
      0.06,
      0.45,
      0.127,
      i > 1 ? '#f2ba43' : '#12574a',
      i > 1 ? '#342518' : '#fff5dc',
      i > 1 ? '取回预投' : i ? '预投茶包' : '装预投仓',
    ),
  )
  const frame = [
    box(x, y, -0.11, 0.46, 0.14, 0.3, 0x165247),
    box(x, y + 0.14, -0.228, 0.46, 0.22, 0.05, 0x395654),
    box(x - 0.215, y + 0.15, -0.095, 0.03, 0.17, 0.24, 0xd6d8c7),
    box(x + 0.215, y + 0.15, -0.095, 0.03, 0.17, 0.24, 0xd6d8c7),
    box(-0.23, y - 0.033, -0.16, 0.2, 0.042, 0.175, 0xc6c6bb),
  ]
  const bags = [0, 1, 2].map(() => [
    box(0, 0, 0, 0.105, 0.19, 0.07, 0xffebc9),
    box(0, 0, 0, 0.107, 0.045, 0.074, 0xf2b638),
  ])
  return (s) => {
    const n = s.loader?.packet?.litres ?? 0
    labels.forEach(
      (m, i) => (m.visible = !!s.autoLift && i === (s.loader ? n + 1 : 0)),
    )
    frame.forEach((m) => (m.visible = !!s.loader))
    const age = s.loader?.day === s.day ? s.time - s.loader.firedAt : Infinity
    const flight = !n && age >= 0 && age < 0.35
    const t = flight ? age / 0.35 : 0
    bags.forEach((bag, i) =>
      bag.forEach((m, j) => {
        m.visible = i < (n || (flight ? s.batch / 1000 : 0))
        if (!m.visible) return
        m.position.set(
          x + (i - 1) * 0.125 + t * 0.49,
          y + 0.16 + 0.19 * Math.sin(Math.PI * t) - 0.34 * t * t + j * 0.035,
          -0.095 - t * 0.13,
        )
      }),
    )
  }
}
