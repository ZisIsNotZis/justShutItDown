import { approachKey } from '../../src/wayfinding.js'
import { passStep, clearance, staffPassDelay } from '../../src/aisle.js'
import { keepInShop } from '../../src/stance.js'
import assert from 'node:assert/strict'
let cases = 0,
  failed = 0
const timings = []
for (const held of [false, true])
  for (const pair of [false, true])
    for (const direction of [-1, 1])
      for (const z of [0.95, 1.35, 1.72, 2.1, 2.52])
        for (const goalZ of [0.27, 3.05])
          for (const angle of [-0.55, 0, 0.55])
            for (const frames of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) {
              const target = { x: 3.5 * direction, z: goalZ }
              const obstacles = [{ x: 0, z }]
              if (pair) obstacles.push({ x: direction * 1.18, z: 3.44 - z })
              const yaw = (-direction * Math.PI) / 2 + angle
              let position = { x: -direction * 1.25, z, yaw }
              let key,
                walkingFor = 0,
                trail = ''
              for (
                let i = 0;
                i < 60 &&
                Math.hypot(position.x - target.x, position.z - target.z) > 2;
                i++
              ) {
                const start = performance.now()
                const previous = key
                key = approachKey(
                  { position, rotation: { y: yaw } },
                  target,
                  key,
                  obstacles,
                )
                timings.push(performance.now() - start)
                if (!key) break
                if (!held || previous !== key) walkingFor = 0
                trail += key
                const [r, b] = { A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1] }[
                  key
                ]
                const c = Math.cos(yaw),
                  s = Math.sin(yaw)
                for (let j = 0; j < frames; j++) {
                  const dest = keepInShop({
                    x: position.x + 0.045 * (r * c + b * s),
                    z: position.z + 0.045 * (b * c - r * s),
                    yaw,
                  })
                  walkingFor += 0.02
                  position = passStep(
                    position,
                    dest,
                    null,
                    obstacles,
                    walkingFor >= staffPassDelay ? obstacles : [],
                  )
                  assert.ok(
                    obstacles.every(
                      (o) =>
                        Math.hypot(position.x - o.x, position.z - o.z) >=
                        clearance - 1e-7,
                    ),
                  )
                }
              }
              cases++
              if (
                Math.hypot(position.x - target.x, position.z - target.z) > 2
              ) {
                failed++
                if (failed <= 4)
                  console.log({
                    held,
                    direction,
                    z,
                    goalZ,
                    angle,
                    frames,
                    trail,
                  })
              }
            }
timings.sort((a, b) => a - b)
console.log({ cases, failed, p95: timings[Math.floor(timings.length * 0.95)] })
assert.equal(failed, 0)
