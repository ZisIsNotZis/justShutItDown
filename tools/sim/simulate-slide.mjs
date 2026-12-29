import { five } from './simulate-motion.mjs'
import { moveStation as move } from '../../src/layout.js'
import { act, tick } from '../../src/shop.js'
for (const a of [0, 4, 8])
  for (const b of [-8, -4, 0, 4, 8, 12]) {
    const s = five()
    for (const [id, to, n] of [
      ['加冰', '右一', a],
      ['封杯', '右二', b],
    ]) {
      move(s, id)
      for (let i = 0; i < Math.abs(n); i += 4) move(s, to, Math.sign(n))
      move(s, to)
    }
    if ((s.offsets?.封杯 || 0) !== b) continue
    act(s, '动线屏', 0)
    act(s, '请店员', 0)
    for (let k = 0; k < 450 && s.staff.served < 5; k++) tick(s, 0.1)
    console.log(
      a,
      b,
      s.staff.served,
      s.time.toFixed(1),
      s.staff.walked.toFixed(2),
    )
  }
