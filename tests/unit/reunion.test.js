import { guestSlips } from '../../src/reunion.js'
import { reconcileTickets } from '../../src/order-finder.js'
import test from 'node:test'
import { visit } from '../../tools/sim/simulate-neighborhood.mjs'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { resetStations } from '../../src/simulate-prep.js'
import { recipe, description } from '../../src/drinks.js'
import { latteMorning } from '../../tools/sim/simulate-regular.mjs'
import { shake } from '../../tools/sim/simulate-foam.mjs'
function booking() {
  let s = visit()
  act(s, '次日', 0)
  act(s, '街坊作证', 0)
  assert.deepEqual(
    s.book.host.party,
    s.calls.plaque.bags.flatMap((b) => b.lines),
  )
  act(s, '街坊作证', 1)
  assert.ok(!s.book.host)
  act(s, '街坊作证', 0)
  return restore(JSON.parse(JSON.stringify(s)))
}
test('梁叔按两天街坊票请客，分袋收款，交接中读档', () => {
  let s = booking()
  const use = (id, h = 0) => act(s, id, h)
  use('奶架')
  if (!s.leaves.packets) {
    use('收茶')
    use('茶包')
  }
  if (!s.dairy.shelf.length) {
    use('订奶')
    tick(s, 24)
  }
  latteMorning(s)

  use('接单开关')
  use('接单开关')
  const o = s.book.queue[0]
  assert.equal(o.guest, '梁叔')
  tick(s, Math.max(1, o.pickupAt - s.time - 12))
  for (let bag = 1; bag <= 2; bag++) {
    use('打包袋', 1)
    use('甲位', 1)
    for (let j = 0; j < 4; j++) {
      use('取杯')
      use('标签机')
      const c = s.hands[0]
      const r = recipe(c.label)
      use(1)
      use('茶阀')
      tick(s, r.tea / 80 + 0.01)
      use(1)
      if (r.milk) use('鲜奶')
      for (let n = 0; n < c.label.sugar; n++) use('糖泵')
      if (c.label.ice) use('加冰')
      use('封杯')
      if (r.milk || r.foam) shake(s)

      const result = use('甲位')
      assert.equal(s.hands[0], null, result)
    }
    tick(s, Math.max(0, o.pickupAt - s.time) + 3.1)
    assert.equal(s.served, bag * 4)
    assert.equal(
      s.ledger.flows.售茶,
      s.calls.plaque.bags
        .slice(0, bag)
        .flatMap((b) => b.lines)
        .reduce((sum, l) => sum + recipe(l).price, 0),
    )
    if (bag === 1) {
      const order = s.book.queue[0]
      const slips = guestSlips(s.calls.plaque, order.items, description)
      assert.equal(slips.length, 1)
      assert.match(slips[0], /^第9天 · 5号 .*8号 /)
      const scan = reconcileTickets({ ...s, rushPrinter: true }, order.id)
      assert.match(scan, /签夹 5–6 号/)
      assert.doesNotMatch(scan, /[1-4] 号/)
      const missed = restore(JSON.parse(JSON.stringify(s)))
      tick(missed, o.due - s.time + 1)
      assert.equal(missed.ledger.reunion.paid, 4)
      assert.equal(missed.ledger.missed, 4)
      assert.ok(!missed.calls.plaque.served)
      assert.equal(missed.ledger.flows.售茶, s.ledger.flows.售茶)
    }
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  assert.equal(s.calls.plaque.served?.paid, 8, s.ledger.reunion?.quote)
  resetStations(s)
  use('打烊')
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].reunion.good, true)
  assert.ok(!s.history[1].plaque.served)
  use('次日')
  use('街坊作证')
  assert.ok(!s.book.host)
})

test('下架口味不强制出单，旧匾须重新积累街坊票', () => {
  const s = booking()
  s.book.off.foam = true
  act(s, '接单开关', 0)
  assert.ok(!s.book.queue.some((o) => o.guest === '梁叔'))
  const old = visit()
  delete old.calls.plaque.bags
  act(old, '次日', 0)
  assert.match(act(old, '街坊作证', 0), /再做 2 天/)
  assert.ok(!old.book.host)
})
