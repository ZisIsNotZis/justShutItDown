import * as T from 'three'
import { cutoff } from './day.js'

export function wallClock(scene, box, shape, sign, light) {
  const x = 1.24,
    y = 1.82,
    z = -0.537
  shape(new T.CircleGeometry(0.242, 48), 0x135347, x, y, z - 0.003)
  shape(new T.CircleGeometry(0.224, 48), 0xfff4d7, x, y, z)
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const mark = box(
      x + 0.19 * Math.sin(angle),
      y + 0.19 * Math.cos(angle),
      z + 0.004,
      0.012,
      i % 3 ? 0.025 : 0.045,
      0.004,
      0x164335,
    )
    mark.rotation.z = -angle
  }
  function hand(length, color, depth) {
    const pivot = new T.Group()
    scene.add(pivot)
    pivot.position.set(x, y, z + depth)
    box(0, length / 2, 0, 0.014, length, 0.004, color, null, pivot)
    return pivot
  }
  const hour = hand(0.103, 0x132d26, 0.012),
    minute = hand(0.161, 0xea4537, 0.019)
  shape(new T.CircleGeometry(0.018, 12), 0x122d28, x, y, z + 0.025)
  const plates = [
    sign('开早 · 备料中', 0.63, 1.82, z, 0.62, 0.139, '#fae0a3', '#174036'),
    sign('营业中', 0.63, 1.82, z, 0.62, 0.139),
    sign('暂停接单', 0.63, 1.82, z, 0.62, 0.139, '#c94537'),
    sign('今日打烊', 0.63, 1.82, z, 0.62, 0.139, '#203632'),
  ]
  const dawn = new T.Color(0xffe1b2),
    noon = new T.Color(0xfff5ee),
    night = new T.Color(0xa4c3f5)
  return (s) => {
    const minutes = 420 + s.time / 2
    hour.rotation.z = (-Math.PI * minutes) / 360
    minute.rotation.z = (-Math.PI * minutes) / 30
    const state =
      s.phase === 'closed' || s.time >= cutoff
        ? 3
        : s.phase === 'prep'
          ? 0
          : s.book.accepting
            ? 1
            : 2
    plates.forEach((m, i) => (m.visible = i === state))
    const daylight = T.MathUtils.smoothstep(minutes, 420, 660)
    const sunset = T.MathUtils.smoothstep(minutes, 990, 1150)
    light.color.copy(dawn).lerp(noon, daylight).lerp(night, sunset)
    light.intensity = 1.4 + daylight * 0.35 - sunset * 0.83
  }
}
