import { melonHits } from './lemon.js'
import { trayHome } from './layout.js'
import { trayChunk } from './cut-motion.js'
import * as T from 'three'
import { receiveTea } from './decant-view.js'
import { pads } from './prep.js'
export function batchTool(box, round, parent, id, x, y, z) {
  const green = 0x096557,
    ink = 0x173932,
    cream = 0xfff0cf,
    red = 0xe43935
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  const pieces = []
  if (id === '捣棒') {
    round(0, 0.21, 0, 0.034, 0.42, 0xd69952, null, g)
    round(0, 0.045, 0, 0.058, 0.09, ink, null, g)
  } else if (id === '瓜盆') {
    round(0, 0.05, 0, 0.133, 0.1, green, null, g)
    round(0, 0.099, 0, 0.138, 0.015, cream, null, g)
    round(0, 0.107, 0, 0.124, 0.006, ink, null, g)
    for (let j = 0; j < 5; j++)
      pieces.push(
        box(
          ...trayChunk(j),
          0.063,
          0.065,
          0.063,
          j % 2 ? red : 0xff7464,
          null,
          g,
        ),
      )
  } else {
    round(0, 0.09, 0, 0.074, 0.18, cream, null, g)
    if (id === '整包杯') {
      round(0, 0.293, 0, 0.077, 0.238, 0xfff3d7, null, g)
      const film = round(0, 0.21, 0, 0.086, 0.421, 0xabf5e1, null, g)
      Object.assign(film.material, {
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
      round(0, 0.148, 0, 0.083, 0.105, green, null, g)
      round(0, 0.18, 0, 0.084, 0.014, 0xffca43, null, g)
    }
    for (let j = 0; j < (id === '整包杯' ? 10 : 5); j++)
      pieces.push(round(0, 0.182 + j * 0.024, 0, 0.08, 0.012, cream, null, g))
  }
  return {
    g,
    show(n) {
      g.visible = n != null
      pieces.forEach((m, j) => (m.visible = j < n))
    },
  }
}

const home = new T.Vector3(),
  tilt = new T.Quaternion(),
  axis = new T.Vector3(0, 0, 1)
const rest = new T.Quaternion()
export function receiveFruit(cam, model, c, h, s) {
  const drop = c.dropFruit
  if (
    drop?.pad !== '手中' ||
    drop.day !== s.day ||
    melonHits(c) ||
    c.lid ||
    c.dose ||
    c.atBlender
  )
    return false
  const age = s.time - drop.at
  if (age < 0 || age >= 0.48) return false
  const reach =
    T.MathUtils.smoothstep(age, 0, 0.085) *
    (1 - T.MathUtils.smoothstep(age, 0.39, 0.48))
  home.copy(model.position)
  rest.copy(model.quaternion)
  receiveTea(cam, model, h)
  model.position.lerp(home, 1 - reach)
  model.quaternion.slerp(rest, 1 - reach)
  return true
}
export function swapProgress(item, s) {
  const stamp = item?.exchange
  if (!stamp || stamp.day !== s.day || !item.count || item.tip) return 1
  return T.MathUtils.smoothstep(s.time - stamp.at, 0, 0.34)
}
export function tipBasin(cam, model, item, side, s, offset = 0) {
  const progress = swapProgress(item, s)
  if (progress < 1) {
    home.copy(model.position)
    rest.copy(model.quaternion)
    model.position.set(...trayHome)
    model.position.y += offset + 0.24 * Math.sin(Math.PI * progress)
    cam.worldToLocal(model.position)
    model.position.lerp(home, progress)
    model.quaternion.copy(cam.quaternion).invert().slerp(rest, progress)
    return true
  }
  const hit = item.tip
  const age = s.time - hit?.at
  if (hit?.day !== s.day || !(age >= 0 && age < 0.36)) return
  const approach = T.MathUtils.smoothstep(age, 0, 0.085)
  const retreat = (t) => T.MathUtils.smoothstep(t, 0.15, 0.36)
  const release = retreat(age)
  const carried = hit.from != null ? (1 - approach) * (1 - retreat(hit.gap)) : 0
  const reach = approach * (1 - release) + carried
  if (!reach) return
  if (hit.pad === '手中') {
    home.copy(model.position)
    rest.copy(model.quaternion)
    if (offset) {
      model.position.set(side * 0.075, 1.4, -0.44)
      model.quaternion.identity()
    } else {
      receiveTea(cam, model, side < 0 ? 1 : 0)
      model.translateX(side * 0.17)
      model.translateY(0.38)
    }
    model.rotateZ(side * 0.65)
    model.position.lerp(home, 1 - reach)
    model.quaternion.slerp(rest, 1 - reach)
    return true
  }
  const [tx, tz] = pads[hit.pad]
  const [fx, fz] = pads[hit.from] ?? pads[hit.pad]
  const x = tx + ((fx - tx) * carried) / reach,
    z = tz + ((fz - tz) * carried) / reach
  home.copy(model.position)
  model.position.set(x + side * 0.155, 1.41 + offset, z + 0.065)
  cam.worldToLocal(model.position)
  model.position.lerp(home, 1 - reach)
  model.quaternion
    .copy(cam.quaternion)
    .invert()
    .multiply(tilt.setFromAxisAngle(axis, side * 0.65))
    .slerp(tilt.identity(), 1 - reach)
  return true
}
