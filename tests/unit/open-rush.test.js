import { service } from '../../tools/sim/simulate-counter-service.mjs'
import { continuous } from '../../tools/sim/simulate-continuous.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { openRush } from '../../tools/sim/simulate-open.mjs'
import { guide } from '../../src/guide.js'
import { act } from '../../src/shop.js'

test('第七天百杯夹散单，基础工位和联动泵都能接完，早订缩短等奶', () => {
  for (const buffer of [25, Infinity]) {
    const { s } = financed(false, buffer)
    for (const cap of [1, 2, Infinity]) {
      const regular = openRush(s, false, cap)
      const early = openRush(s, true, cap)
      for (const r of [regular, early]) {
        assert.ok(Number.isFinite(r.net))
        assert.equal(r.remaining, 0)
        assert.equal(r.errors, 0)
        assert.equal(r.missed, 0)
        assert.ok(r.served > 100)
      }
      assert.ok(early.milkAt < regular.milkAt)
      assert.ok(early.wait < regular.wait)
      assert.equal(early.ordered, regular.ordered)
    }
  }
})
test('纸签报缺奶，过期寄售盒不算库存，实收在途、到货和可用库存不重订', () => {
  let preview
  openRush(financed(false).s, true, Infinity, 300, (s) => {
    preview = structuredClone(s)
  })
  const hint = (s) => guide(s, undefined, undefined, true, true, 'left')[1]
  assert.match(hint(preview), /#11 要鲜奶/)
  assert.ok(preview.dairy.shelf.every((c) => c.through < preview.day))
  for (const change of [
    (s) => (s.dairy.shelf[0].through = s.day),
    (s) => s.dairy.dock.push({ through: s.day }),
    (s) => (s.money = 9),
    (s) => (s.book.queue.find((o) => o.id === 11).due = s.time + 24),
    (s) => (s.printer.roll.find((l) => l.id === 11).void = true),
  ]) {
    const t = structuredClone(preview)
    change(t)
    assert.doesNotMatch(hint(t), /提前订两盒奶/)
  }
  act(preview, '订奶', 1)
  assert.equal(preview.dairy.eta, 24)
  assert.doesNotMatch(hint(preview), /提前订两盒奶/)
})

test('连单剩一份瓜，现有四杯已缺一份，玩家确认才发货', () => {
  let branch
  continuous(1, 2, true, (s, id, line) => {
    if (
      !branch &&
      s.melon === 1 &&
      id === '订瓜' &&
      line.startsWith('缺 1 份瓜')
    )
      branch = structuredClone(s)
  })
  assert.ok(branch)
  assert.equal(
    branch.book.queue.reduce((sum, o) => sum + o.left, 0),
    4,
  )
  assert.equal(branch.supply.eta, null)
  assert.equal(guide(branch, undefined, undefined, true, false)[0], '取杯')
  const balance = branch.money
  act(branch, '订瓜', 0)
  assert.equal(branch.money, balance - 8)
  assert.equal(branch.supply.eta, 18)
  assert.equal(branch.melon, 1)
})

test('第七天百杯与散客共用茶桶，接续不多泡，长时营业不预灌空排', () => {
  const { s } = financed(false)
  for (const [seconds, cups, waste, net] of [
    [300, 126, 220, 670.37],
    [900, 173, 670, 963.41],
  ]) {
    let cupWaste, pharmacy
    const r = service(s, seconds, (state) => {
      cupWaste = state.ledger.cupWaste
      pharmacy = state.book.historyByGuest?.街口药房
    })
    if (seconds === 900) {
      assert.deepEqual(pharmacy.map((v) => [v.qty, v.outcome]),
        [[2, ''], [3, '久等'], [2, '']])
      assert.equal(cupWaste?.filled ?? 0, 0)
    }
    assert.equal(r.cups, cups)
    assert.equal(r.errors + r.missed + r.spilled, 0)
    assert.ok(r.restarts > 0 && r.pumped >= 80)
    assert.equal(r.wasteTea, waste)
    assert.equal(r.cash, net)
  }
})
