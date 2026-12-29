import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { bookedShop } from './simulate-slush.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { act, tick } from '../../src/shop.js'
import { strokeTime } from '../../src/blender.js'
import { schedule } from '../../src/pickup.js'

export function stagedIceRoute(mode, interval = 0.24) {
  const s = bookedShop(),
    walk = aisleWalk(),
    order = s.book.queue[0]
  if (mode === '双口') act(s, '装双口', 0)
  const start = s.time
  const wait = (dt) => {
    if (dt > 0) tick(s, dt, walk.pose)
  }
  let actions = 0
  function use(id, h = 0, duration = interval) {
    walk.approach(s, id)
    const message = act(s, id, h)
    actions++
    wait(duration)
    return message
  }
  wait(2)
  for (let i = 0; i < 4; i++) {
    for (const id of ['取杯', '标签机', '加瓜', 1]) use(id)
    use('茶阀', 0, 1.875)
    if (s.open) use('茶阀')
    use(1)
    use('糖泵')
    assert.equal(s.hands[0].tea, 150)
    if (i < 3) use(10 + i)
  }
  return { s, walk, wait, use, actionCount: () => actions, start, order }
}
export function runIceRoute(mode, interval = 0.24) {
  const { s, walk, wait, use, actionCount, start, order } = stagedIceRoute(
    mode,
    interval,
  )
  const base = s.time - start
  const distance = walk.metres()
  const first = actionCount()
  for (let pair = 0; pair < 2; pair++) {
    if (pair) use(11)
    use(pair ? 12 : 10, 1)
    wait(order.pickupAt - 45 - s.time + 0.01)
    if (mode === '双口') use('双口出冰', 0, Math.max(interval, 0.36))
    else
      for (const h of [0, 1])
        for (let i = 0; i < 3; i++) use(mode === '前台' ? '加冰' : '制冰机', h)
    for (const h of [0, 1]) {
      assert.equal(s.hands[h].ice, 3)
      wait(s.blender.until - s.time + 0.01)
      use('搅拌机', h, strokeTime + 0.01)
      wait(s.blender.until - s.time + 0.01)
      use('搅拌机', h, strokeTime + 0.01)
      assert.ok(s.hands[h].blended)
      use('封杯', h)
      use('甲位', h)
      use('搅拌机', h)
    }
  }
  const job = schedule(s)[0]
  const margin = Math.min(...s.bays.甲位.cups.map((c) => c.slushUntil)) - job.at
  const placed = s.bays.甲位.placed
  wait(Math.max(s.blender.until, job.at) - s.time + 0.01)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, 4800)
  const round = (n) => +n.toFixed(2)
  return {
    mode,
    interval,
    base: round(base),
    metres: round(walk.metres() - distance),
    actions: actionCount() - first,
    placed: round(placed - start),
    pickup: round(job.at - start),
    margin: round(margin),
    finished: round(s.time - start),
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.table(
    [0.12, 0.24, 0.4].flatMap((t) =>
      ['前台', '后机', '双口'].map((m) => runIceRoute(m, t)),
    ),
  )
