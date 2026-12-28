// Two pairs of red milk tea precede eight jasmine drinks. Bit 0 delegates
// the first pair, bit 1 the second. Keep handoff pads and staffing fixed.
import assert from 'node:assert/strict'
import { redRush } from './simulate-red.mjs'
const rows = []
function record(options) {
  const { trips, work, ...r } = redRush(options)
  assert.equal(r.staffRedMl, [0, 500, 500, 1000][r.spout])
  assert.equal(r.served, 12)
  assert.equal(r.sales, 9200)
  assert.equal(r.waste + r.errors + r.red, 0)
  rows.push({ ...r, giveWay: !!options.giveWay })
}
for (const freePad of [true, false]) {
  for (const reach of [0, 0.35, 0.75, 1.25]) {
    for (const dual of [false, true]) {
      for (const spout of [0, 1, 2, 3]) {
        const options = {
          delegate: true,
          paired: true,
          rolling: true,
          pads: 5,
          dual,
          reach,
          spout,
          freePad,
        }
        try {
          record(options)
        } catch (e) {
          if (freePad || reach !== 0.75 || dual || spout !== 1) throw e
          const timeout = JSON.parse(e.message)
          assert.equal(timeout.staff.task, '借过一下！')
          assert.equal(timeout.staff.target, '接红茶')
          rows.push({ ...options, timeout })
          record({ ...options, giveWay: true })
        }
      }
    }
  }
}
console.log(JSON.stringify(rows, null, 2))
