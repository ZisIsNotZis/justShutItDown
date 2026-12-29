import * as T from 'three'
import { fresh } from '../../src/shop.js'
import { fixedPads, pads, cup } from '../../src/prep.js'
import { transfers } from '../../src/transfer-view.js'
import assert from 'node:assert/strict'
const cam = new T.PerspectiveCamera()
cam.rotation.order = 'YXZ'
const models = [new T.Group(), new T.Group()]
cam.add(...models)
const s = fresh()
const shift = new T.Vector3()
const pos = models.map(() => new T.Vector3())
const results = {}
const wide = process.argv.includes('--wide')
const turn = process.argv.includes('--reverse')
  ? -1
  : Number(process.argv.includes('--turn'))
const fps = Number(
  process.argv.find((a) => a.startsWith('--fps='))?.slice(6) ?? 200,
)
assert.ok(Number.isFinite(fps) && fps > 0)
let maxTravel = 0,
  swept = 0,
  minGap = Infinity
let maxJump = 0,
  jumps = 0
for (const crossed of [false, true])
  for (const offset of [0, 4, 10, 16, 24, 32]) {
    const row = (results[(crossed ? '交叉' : '顺手') + offset] = {
      tested: 0,
      overlap: 0,
      neighbor: 0,
      shelf: 0,
    })
    for (const start of [3, 4, 5, 6, 8, 9, 10, 11, 13, 15, 17, 19, 21])
      for (const depth of start === 21
        ? wide
          ? [2.1, ...Array.from({ length: 13 }, (_, i) => 1.51 + i * 0.09)]
          : [1.54, 2.1, 2.59]
        : wide
          ? [0.96, 1.25, 1.48]
          : [0.85, 1.12, 1.54])
        for (const dx of wide && start === 21
          ? [
              -0.85,
              -0.2,
              0.2,
              0.85,
              ...Array.from({ length: 19 }, (_, i) => (i - 9) * 0.095),
            ]
          : wide
            ? [-0.85, -0.2, 0.2, 0.85]
            : [-0.38, 0, 0.38])
          for (const first of [0, 1])
            for (const taking of [
              [true, true],
              [false, false],
              [true, false],
              [false, true],
            ]) {
              const ids = crossed ? [start + 1, start] : [start, start + 1]
              const motion = transfers()
              const previous = pos.map(() => new T.Vector3())
              const last = pos.map(() => new T.Vector3())
              for (const h of [0, 1]) {
                s.slots[ids[h]] = taking[h] ? null : cup()
                s.hands[h] = taking[h] ? cup() : null
              }
              cam.position.set(
                (pads[start][0] + pads[start + 1][0]) / 2 + dx,
                1.57,
                depth,
              )
              let lastX,
                lastY,
                lastZ,
                hit = false
              let clash = false,
                near = false,
                shelf = false
              for (
                let frame = 0;
                frame < Math.ceil(((79 + offset) * fps) / 200);
                frame++
              ) {
                const i = (frame * 200) / fps
                const t = T.MathUtils.smoothstep(i, 0, offset || 1)
                cam.lookAt(
                  T.MathUtils.lerp(
                    pads[ids[first]][0],
                    pads[ids[1 - first]][0],
                    t,
                  ),
                  1.06,
                  pads[start][1],
                )
                if (turn)
                  cam.rotation.y +=
                    turn *
                    (first ? 1 : -1) *
                    Math.PI *
                    T.MathUtils.smoothstep(i, offset, offset + 35)
                for (const h of [0, 1])
                  if (
                    frame ===
                    (h === first ? 0 : Math.ceil((offset * fps) / 200))
                  )
                    motion.start({ id: ids[h], h, taking: taking[h] })
                const moves = motion.advance(s, 1 / fps, [])
                for (const h of [0, 1]) {
                  const g = models[h]
                  g.position.set(h ? 0.23 : -0.23, -0.31, -0.58)
                  g.quaternion.identity()
                  const parked =
                    !moves[h] &&
                    (i < offset && h !== first ? taking[h] : !taking[h])
                  g.visible = !parked
                  if (parked)
                    g.position.copy(
                      cam.worldToLocal(
                        new T.Vector3(pads[ids[h]][0], 0.953, pads[start][1]),
                      ),
                    )
                  else motion.pose(cam, g, moves[h], s)
                }

                models.forEach((g, h) => g.getWorldPosition(pos[h]))
                motion.separate(cam, models)
                models.forEach((g, h) => {
                  g.getWorldPosition(shift).sub(pos[h])
                  const jump = last[h].distanceTo(shift)
                  maxJump = Math.max(jump, maxJump)
                  if (jump > 0.1) jumps++
                  last[h].copy(shift)
                })
                models.forEach((g, h) => g.getWorldPosition(pos[h]))
                for (const h of [0, 1]) {
                  if (frame)
                    maxTravel = Math.max(
                      maxTravel,
                      previous[h].distanceTo(pos[h]),
                    )
                  previous[h].copy(pos[h])
                }
                // Restrict closest approach in XZ to the part of the frame
                // during which the two upright cylinders overlap vertically.
                const ry = pos[0].y - pos[1].y,
                  rx = pos[0].x - pos[1].x,
                  rz = pos[0].z - pos[1].z
                if (frame) {
                  const vx = rx - lastX,
                    vz = rz - lastZ
                  const vy = ry - lastY
                  const lo = vy
                    ? Math.max(0, (-0.3 * Math.sign(vy) - lastY) / vy)
                    : 0
                  const hi = vy
                    ? Math.min(1, (0.3 * Math.sign(vy) - lastY) / vy)
                    : Math.abs(ry) < 0.3
                      ? 1
                      : -1
                  const u = T.MathUtils.clamp(
                    -(lastX * vx + lastZ * vz) / (vx * vx + vz * vz || 1),
                    lo,
                    hi,
                  )
                  const gap =
                    lo > hi
                      ? Infinity
                      : Math.hypot(lastX + u * vx, lastZ + u * vz)
                  minGap = Math.min(minGap, gap)
                  if (gap < 0.21) hit = true
                }
                lastX = rx
                lastY = ry
                lastZ = rz
                if (
                  start === 21 &&
                  pos.some(
                    (p) =>
                      Math.abs(p.x - 2.25) < 0.39 &&
                      p.z > 2.805 &&
                      p.y + 0.28 > 1.35,
                  )
                )
                  shelf = true
                if (
                  Math.abs(pos[0].y - pos[1].y) < 0.3 &&
                  Math.hypot(pos[0].x - pos[1].x, pos[0].z - pos[1].z) < 0.21
                )
                  clash = true
                if (
                  pos.some((p) =>
                    fixedPads.some(
                      ([x, z], j) =>
                        !ids.includes(j) &&
                        Math.hypot(x - p.x, z - p.z) < 0.21 &&
                        p.y < 1.26,
                    ),
                  )
                )
                  near = true
              }
              if (hit) swept++
              row.tested++
              if (clash) row.overlap++
              if (near) row.neighbor++
              if (shelf) row.shelf++
            }
  }
console.table(results)
console.log({ fps, maxTravel, maxJump, jumps, swept, minGap })
assert.equal(swept, 0)
if (!turn && fps === 200) assert.equal(jumps, 0)
for (const r of Object.values(results))
  assert.equal(r.overlap + r.neighbor + r.shelf, 0)
