import test from 'node:test'
import assert from 'node:assert/strict'
import {
  accounts,
  serveAccount,
  openAccount,
  tomorrow,
} from '../../tools/account-fixture.mjs'
import { tick } from '../../src/shop.js'
import { reservations } from '../../src/orders.js'
import { prepDemand } from '../../src/prep-screen.js'

function due() {
  let s = accounts()
  const o = serveAccount(s)
  assert.equal(o.qty, 12)
  assert.match(s.book.reviews[0].reason, /第5天/)
  assert.equal(s.ledger.flows.售茶, 9200)
  for (let i = 0; i < 2; i++) {
    s = tomorrow(s)
    assert.equal(prepDemand(s).cups, 0)
    assert.equal(openAccount(s), undefined)
    s.prepPage = 'tomorrow'
    assert.equal(prepDemand(s).cups, i ? 12 : 0)
  }
  return tomorrow(s)
}
test('四杯带来十二杯，三个科按上批口味隔三天续订，备料和收款逐日独立', () => {
  const s = due()
  assert.deepEqual(prepDemand(s), {
    cups: 12,
    tea: 3280,
    milk: 1040,
    pearls: 4,
    sugar: 8,
    ice: 8,
    fruit: 0,
  })
  const o = serveAccount(s)
  assert.equal(o.event, '对账日')
  assert.match(o.note, /#6/)
  assert.equal(s.ledger.flows.售茶, 9200)
  const t = tomorrow(s)
  assert.deepEqual(t.history[0].accounts, { count: 2, id: 7, next: 8 })
  assert.ok(reservations(t)[0].flavours.every((l) => !l.done))
  assert.equal(t.book.people.楼上会计.back, 8)
})
test('对账日开门缺品，事后补上架不能补发，下一日可重新做散客', () => {
  let s = due()
  s.book.off.boba = true
  assert.equal(prepDemand(s).cups, 0)
  assert.equal(openAccount(s), undefined)
  delete s.book.off.boba
  s = tomorrow(s)
  assert.match(s.history[0].accounts.stop, /下架了珍珠鲜奶茶/)
  assert.equal(s.history[0].missed, 0)
  assert.equal(reservations(s).length, 0)
  assert.ok(!s.book.people.楼上会计.rounds)
})
test('久等仍收齐茶款，取消不收款，均中断续订', () => {
  for (const late of [true, false]) {
    const s = due()
    if (late) serveAccount(s, 260)
    else {
      openAccount(s)
      tick(s, 400)
    }
    assert.equal(s.ledger.flows.售茶 ?? 0, late ? 9200 : 0)
    assert.equal(s.ledger.accounts.stop, late ? '久等' : '超时取消')
    assert.equal(reservations(s).length, 0)
  }
})
test('上批退过杯或客人看到果蝇，全部补齐也不续约', () => {
  for (const flag of ['rejected', 'sawFlies']) {
    const s = due()
    const o = openAccount(s)
    o[flag] = true
    serveAccount(s, 0, o)
    assert.equal(o.left, 0)
    assert.equal(
      s.ledger.accounts.stop,
      flag === 'rejected' ? '退杯' : '卫生扣分',
    )
    assert.equal(reservations(s).length, 0)
  }
})
