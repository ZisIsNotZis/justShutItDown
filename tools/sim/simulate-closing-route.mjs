import { afterSaleWalk } from '../../src/after-sale-walk.js'
import assert from 'node:assert/strict'
import { firstShift } from './simulate-pair-opening.mjs'
import { operator } from './simulate-operator.mjs'
import { closingGuide } from '../../src/closing-guide.js'
import { act } from '../../src/shop.js'

export const stations = ['左一', '左二', '右一', '右二', '后台']

// Replay the same first sale, then benchmark the closing walk only.
// The second player leaves empty-handed. Layout setup is not timed.
export function closeRoute(layout, crew, reach = 0.45) {
  const { s } = firstShift(false, -1, 1, shop => {
    shop.money += 60
    shop.ledger.opening += 6000
    act(shop, '动线屏', 0)
    act(shop, '当班手环', 0)
  })
  assert.ok(stations.includes(layout))
  assert.equal(s.served, 1)
  assert.deepEqual(s.partner.hands, [null, null])
  assert.deepEqual(s.partner.dirty, [false, false])
  delete s.partner
  delete s.positions
  const swap = Object.keys(s.layout).find(k => s.layout[k] === layout)
  if (swap) s.layout[swap] = '左一'
  s.layout.加瓜 = layout
  if (crew) {
    act(s, '请备料员', 0)
    act(s, '店员清皮', 0)
    assert.ok(s.prepper.autoClean)
  }
  const worker = s.prepper
  const start = s.time
  let blocked = 0
  const op = operator(s, 1.54, (state, dt) => {
    if (state.prepper?.task === '借过一下！') blocked += dt
  }, reach, true, true)
  for (let n = 0; n < 250 && s.phase !== 'closed'; n++) {
    const [id, hint] = closingGuide(s)
    if (id == null) op.wait(0.2)
    else op.use(id, +hint.startsWith('右键'))
  }
  if (s.phase !== 'closed')
    throw Error([layout, crew, reach, closingGuide(s)[1], s.prepper?.target].join(' '))
  const { walked, actions } = op.stats()
  const round = n => +n.toFixed(1)
  const tail = afterSaleWalk(s.history[0])
  assert.equal(tail.rows['1 号位'], round(walked))
  if (crew) assert.equal(tail.rows.小禾, round(worker.walked))
  return {
    layout, crew, reach, actions,
    metres: round(walked),
    staffMetres: round(worker?.walked ?? 0),
    blocked: round(blocked),
    seconds: round(s.time - start),
    wipes: worker?.wipes ?? 0,
  }
}

if (import.meta.main) {
  for (const reach of [0, 0.25, 0.45, 0.6, 0.75])
    console.table(stations.flatMap(id => [false, true].map(c => closeRoute(id, c, reach))))
}
