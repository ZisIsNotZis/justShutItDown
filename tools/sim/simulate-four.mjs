import { scaleShift } from '../scale-shift.mjs'
import { room, pourSignals } from '../../src/coop.js'
import { act, tick } from '../../src/shop.js'
import { cup, pads } from '../../src/prep.js'
import { pouringLane } from '../../src/aisle.js'
export function fourShift(a, b) {
  const s = room(scaleShift())
  s.money = 24
  s.ledger.opening += 2400
  s.layout.加瓜 = '后台'
  s.prep.catchDates = Array(5).fill(200)
  act(s, '请备料员', 0)
  act(s, '店员补瓜', 0)
  s.positions = [
    { x: -1.86, z: a, yaw: 0 },
    { x: -0.85, z: b, yaw: 0 },
  ]
  s.hands[0] = { ...s.jug.dock, tea: 900, until: 360 }
  s.jug.dock = null
  s.partner.hands = [0, 1].map(() => ({ ...cup(), tea: 300, until: 360 }))
  s.tea -= 1500
  return s
}
export function four(a, b, delay = 0, trace = false) {
  const s = fourShift(a, b)
  const signals = [pourSignals(), pourSignals()]
  const orders = [
    [3, 4, 5],
    [7, 6],
  ]
  const seats = [s, s.partner]
  let overlap = 0,
    blocked = 0,
    min = Infinity,
    prev = '',
    remaining,
    at45
  for (let n = 0; n < 900; n++) {
    const now = n * 100
    const players = n < 450 ? s.positions : []
    if (n >= delay && players.length)
      for (const i of [0, 1]) {
        const k = orders[i][0]
        if (k == null) continue
        const msg = signals[i].run(
          s,
          i,
          { id: '分茶' + k, h: k === 6 ? 1 : 0 },
          now,
          s.positions[1 - i],
        )
        if (msg.includes('挡着')) blocked++
        if (s.slots[k]?.tea >= 300 - 1e-7) orders[i].shift()
      }
    const paths = players.flatMap((p, i) => {
      const target = signals[i].read(s, now, seats[i]).find(Number.isInteger)
      return pouringLane(p, pads[target])
    })
    if (
      paths.length > 2 &&
      players.every((p, i) =>
        signals[i].read(s, now, seats[i]).some(Number.isInteger),
      )
    )
      overlap++
    tick(s, 0.1, paths, players.length === 2)
    const w = s.staff,
      v = s.prepper
    min = Math.min(min, Math.hypot(w.x - v.x, w.z - v.z))
    for (const p of players)
      for (const worker of [w, v])
        min = Math.min(min, Math.hypot(worker.x - p.x, worker.z - p.z))
    const state = [w.task, w.target, v.task, v.target].join(' ')
    if (trace && prev !== state)
      console.log(
        n,
        state,
        [w.x, w.z, v.x, v.z].map((x) => x.toFixed(2)),
      )
    prev = state
    if (n === 449) {
      remaining = orders.flat().length
      at45 = w.served
    }
    if (w.served === 5 && v.fruitMoved >= 5 && !v.hands[0]) break
  }
  return {
    a,
    b,
    delay,
    overlap,
    blocked,
    min,
    remaining: remaining ?? orders.flat().length,
    at45: at45 ?? s.staff.served,
    served: s.staff.served,
    moved: s.prepper.fruitMoved,
    returned: !s.prepper.hands[0],
    revenue: s.ledger.flows.售茶,
    errors: s.ledger.errors + s.ledger.spilled,
    time: s.time,
  }
}
