import { approachKey } from '../../src/wayfinding.js'
import { keepInShop } from '../../src/stance.js'
import { interactionRange } from '../../src/layout.js'
const targets = [
  [-0.525, 1.678, -0.135],
  [-1.52, 0.956, 3.114],
  [0.625, 1.43, 0.052],
  [-4.03, 1.06, 0.37],
  [-3.53, 1.044, 0.32],
  [-3, 1.1, 0.27],
  [2.34, 1.68, -0.29],
  [-2.4, 1.1, 0.27],
  [0, 1.41, 0.27],
  [3.54, 0.79, 2.907],
]
let cases = 0,
  fail = 0,
  steps = 0
for (const frames of [2, 5, 6, 8, 10, 15])
  for (const [x, y, z] of targets)
    for (let i = -4; i <= 4; i++)
      for (const depth of [0.85, 1.54, 2.55])
        for (let a = -3; a <= 3; a++) {
          const position = keepInShop({ x: i, z: depth })
          const yaw = Math.atan2(position.x - x, position.z - z) + a * 0.23
          const cam = { position, rotation: { y: yaw } }
          let key,
            n = 0
          while (
            Math.hypot(x - position.x, y - 1.57, z - position.z) >
              interactionRange &&
            n++ < 130
          ) {
            key = approachKey(cam, { x, z }, key)
            if (!key) break
            const [r, b] = { A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1] }[key]
            const c = Math.cos(yaw),
              s = Math.sin(yaw)
            for (let j = 0; j < frames; j++) {
              position.x += 0.045 * (r * c + b * s)
              position.z += 0.045 * (b * c - r * s)
              keepInShop(position)
            }
          }
          if (n) cases++
          steps += n
          if (
            Math.hypot(x - position.x, y - 1.57, z - position.z) >
            interactionRange
          ) {
            if (fail < 2) console.log(i, depth, a, { x, z }, position)
            fail++
          }
        }
console.log({ cases, fail, steps })
if (fail) throw Error('部分站位未进入伸手范围')
