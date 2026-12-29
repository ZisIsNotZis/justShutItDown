import * as T from 'three'
import { streetDay } from './traffic.js'
import { stationAudio } from './station-audio.js'

// The awning keeps the nearest customer dry. All geometry is outside
// the service hatch and excluded from the interaction ray.
function drizzle(scene) {
  const n = 460
  const vertices = new T.BufferAttribute(new Float32Array(n * 6), 3)
  vertices.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', vertices)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(3.7, 1.9, -4.2), 5)
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color: 0xc6e5ff,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    }),
  )
  scene.add(lines)
  return (wet, time) => {
    lines.visible = wet
    if (!wet) return
    for (let i = 0; i < n; i++) {
      const y = 4 - ((time * (5 + (i % 5) * 0.44) + i * 1.618) % 4)
      const x = 0.9 + ((i * 2.817) % 5.8) + y * 0.11
      const z = -2.08 - ((i * 1.359) % 4.5)
      vertices.setXYZ(2 * i, x, y, z)
      vertices.setXYZ(2 * i + 1, x + 0.018, y + 0.16, z)
    }
    vertices.needsUpdate = true
  }
}

function rainSound(ctx) {
  const bus = stationAudio(ctx)
  const source = ctx.createBufferSource()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let smooth = 0
  for (let i = 0; i < data.length; i++) {
    smooth = 0.88 * smooth + 0.12 * (Math.random() * 2 - 1)
    data[i] = smooth * 0.095
  }
  source.buffer = buffer
  source.loop = true
  source.connect(bus.input)
  source.start()
  return { source, bus }
}

export function streetWeather(scene, box, sign) {
  const pavement = box(3, -0.06, -4, 12, 0.12, 7, 0xb0aca2).material
  const wall = box(3, 2, -7, 12, 5, 0.14, 0xf5c792).material
  const glass = []
  for (let i = 0; i < 7; i++)
    glass.push(box(i, 1.22, -6.9, 0.86, 2.36, 0.08, 0x577781).material)
  sign('兰 州 拉 面', 3.7, 2.98, -6.85, 3, 0.77, '#b73624')
  box(3.7, 2.52, -6.66, 3.18, 0.12, 0.58, 0x802b23)
  box(3.7, 1.8, -6.82, 2.92, 0.055, 0.08, 0x483439)
  const light = box(3.7, 2.441, -6.48, 2.69, 0.036, 0.07, 0xfff7cc).material
  const rain = drizzle(scene)
  const streetNight = new T.Color(0x243552),
    windowLight = new T.Color(0xffad54)
  let sound, day, daily
  function silence() {
    if (!sound) return
    sound.source.stop()
    sound.source.disconnect()
    sound.bus.disconnect()
    sound = undefined
  }
  function update(s, cam, ctx) {
    if (day !== s.day) {
      day = s.day
      daily = streetDay(day)
    }
    const wet = daily.sky === '雨'
    const night = T.MathUtils.smoothstep(
      s.time,
      daily.sunset - 85,
      daily.sunset + 75,
    )
    const shade = wet
      ? 0.5
      : daily.sky === '阴'
        ? 0.23
        : daily.sky === '冷'
          ? 0.34
          : 0
    const dim = shade + (1 - shade) * night
    pavement.color.setHex(wet ? 0x667c89 : 0xb0aca2).lerp(streetNight, dim)
    wall.color
      .setHex(daily.sky === '热' ? 0xffd084 : 0xf5c792)
      .lerp(streetNight, dim)
    for (const [i, g] of glass.entries()) {
      g.color.setHex(0x577781).lerp(streetNight, dim)
      if (i === 3 || i === 4 || i === 6)
        g.emissive.copy(windowLight).multiplyScalar(dim * 0.88)
    }
    light.emissive.copy(windowLight).multiplyScalar(dim)
    rain(wet, s.time)
    if (!wet || !ctx) return silence()
    sound ??= rainSound(ctx)
    sound.bus.locate(cam, 3.7, -1.9)
  }
  return { update, silence }
}
