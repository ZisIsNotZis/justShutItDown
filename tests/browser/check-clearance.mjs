import * as T from 'three'
import assert from 'node:assert/strict'
import { fixedPads, pads } from '../../src/prep.js'
import { transfers } from '../../src/transfer-view.js'
import { fresh } from '../../src/shop.js'
import { spots } from '../../src/layout.js'

// Reproduce ordinary unshaken cups with the same local rest pose as main.js.
// Sample disks along the axis to catch both the bottom and the lip.
const cam = new T.PerspectiveCamera(),
  cup = new T.Group(),
  s = fresh(),
  motion = transfers()
const other = new T.Group(),
  rest = new T.Vector3()
cam.add(cup, other)
const sample = new T.Vector3(),
  axis = new T.Vector3()
const results = {}
for (const kind of ['单杯', '暂放', '后架', '杯架']) {
  const r = (results[kind] = {
    paths: 0,
    row: 0,
    counter: 0,
    parked: 0,
    center: 0,
    cross: 0,
    maxTilt: 0,
  })
  const targets =
    kind === '单杯'
      ? fixedPads
      : kind === '暂放'
        ? pads.slice(13, 21)
        : kind === '后架'
          ? pads.slice(21)
          : [spots.左一, spots.左二, spots.右一, spots.右二]
  for (const [i, [x, z]] of targets.entries()) {
    if (kind === '杯架') s.layout.取杯 = Object.keys(spots)[i]
    const id =
      kind === '单杯'
        ? i
        : kind === '暂放'
          ? 13 + i
          : kind === '后架'
            ? 21 + i
            : '取杯'
    const obstacles =
      typeof id === 'number' && id >= 13
        ? [...fixedPads, pads[id % 2 ? id + 1 : id - 1]]
        : fixedPads
    for (const dx of Array.from({ length: 21 }, (_, i) => (i - 10) * 0.13))
      for (const depth of kind === '后架'
        ? [1.15, 1.32, 1.44, 1.54, 1.75, 1.91, 2.1, 2.31, 2.45, 2.59]
        : [0.85, 0.9, 0.98, 1.04, 1.15, 1.23, 1.35, 1.4, 1.54, 1.75])
        for (const h of [0, 1]) {
          cam.position.set(x + dx, 1.57, depth)
          cam.lookAt(x, id === '取杯' ? 1.285 : 1.06, id === '取杯' ? 0.272 : z)
          cam.rotation.reorder('YXZ')
          const hits = new Set()
          other.position.set(h ? -0.23 : 0.23, -0.31, -0.58)
          other.quaternion.identity()
          motion.pose(cam, other, null, s)
          other.getWorldPosition(rest)
          for (let frame = 0; frame <= 38; frame++) {
            cup.position.set(h ? 0.23 : -0.23, -0.31, -0.58)
            cup.quaternion.identity()
            motion.pose(
              cam,
              cup,
              frame === 38 ? null : { id, h, t: frame / 38 },
              s,
            )
            if (frame === 38 && (h ? 1 : -1) * cup.position.x < 0.135)
              hits.add('center')
            cup.updateWorldMatrix(true, false)
            axis.set(0, 1, 0).transformDirection(cup.matrixWorld)
            if (frame === 38)
              r.maxTilt = Math.max(
                r.maxTilt,
                Math.round((180 * Math.acos(Math.min(1, axis.y))) / Math.PI),
              )
            for (let j = 0; j <= 8; j++) {
              sample.set(0, j * 0.035, 0).applyMatrix4(cup.matrixWorld)
              const bottom = sample.y - 0.1 * Math.hypot(axis.x, axis.z)
              if (
                kind === '后架' &&
                Math.abs(sample.x - 2.25) < 0.39 &&
                sample.z > 2.805 &&
                sample.y > 1.35
              )
                hits.add('counter')
              if (sample.z < 0.66 && bottom < 0.92) hits.add('counter')
              if (
                bottom < rest.y + 0.3 &&
                sample.y >= rest.y &&
                Math.hypot(rest.x - sample.x, rest.z - sample.z) < 0.21
              )
                hits.add('cross')
              if (bottom > 1.26) continue
              if (
                obstacles.some(
                  ([px, pz], k) =>
                    k !== id && Math.hypot(px - sample.x, pz - sample.z) < 0.21,
                )
              ) {
                hits.add('row')
                if (frame === 38) hits.add('parked')
              }
            }
          }
          r.paths++
          for (const hit of hits) r[hit]++
        }
  }
}
console.log(results)
for (const r of Object.values(results))
  assert.equal(r.row + r.counter + r.center + r.cross + r.maxTilt, 0)
