import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
// Time the downstream station only. All five drinks enter on the same clock edge.
const modes = ['手动', '双头摇茶', '先摆杯后启用压盖', '进杯即压盖']
const trials = modes.map((name, mode) => {
  let s = fresh()
  s.money = 200
  for (const id of [
    ...(mode ? ['摇茶机'] : []),
    ...(mode >= 2 ? ['装压盖', '封杯', '左盖仓', '封杯', '右盖仓'] : []),
    '请店员',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  let o = s.book.queue[0]
  Object.assign(o, { drink: 'latte', sugar: 1, ice: false, qty: 5, left: 5 })
  s.printer.roll = []
  if (mode === 2) act(s, '压盖开关', 0)
  for (let n = 1; n <= 5; n++) {
    s.hands[0] = {
      ...cup(),
      tea: 220,
      milk: 130,
      sugar: 1,
      until: 90,
      label: { id: o.id, n, qty: 5, drink: 'latte', sugar: 1, ice: false },
    }
    act(s, 7 + n, 0)
  }
  if (mode === 2) act(s, '压盖开关', 0)
  let last
  let trail = []
  for (let i = 0; i < 500 && s.served < 5; i++) {
    tick(s, 0.1)
    if (last !== s.staff.task) trail.push((last = s.staff.task))
  }
  assert.equal(s.served, 5)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.missed, 0)
  const pressed = s.shaker?.feed?.finished ?? 0
  if (mode >= 2)
    assert.equal(s.shaker.feed[11] + s.shaker.feed[12] + pressed, 10)
  return {
    name,
    seconds: +s.time.toFixed(1),
    pressed,
    machineShakes: s.shaker?.finished ?? 0,
    handLids: trail.filter((t) => t === '封杯').length,
    staffLoads: trail.filter((t) => t === '上压盖机').length,
  }
})
console.table(trials)
