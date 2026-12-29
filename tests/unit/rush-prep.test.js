import test from 'node:test'
import assert from 'node:assert/strict'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { act, tick, fresh } from '../../src/shop.js'
import { staffAlert } from '../../src/staff.js'
import { guide } from '../../src/guide.js'

function morning() {
  const s = fresh()
  s.money = 250
  s.book.visits = 3
  for (const id of [
    '备茶桶',
    '备桶提篮器',
    '空桶自补',
    '请备料员',
    '烧水机',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  act(s, '备桶提篮器', 1)
  s.teaDate = 300
  s.reserve.leaves.spent = true
  return s
}

test('湿茶包与首批瓜争同一双手，够做两杯先切，茶少或缺瓜就先取渣', () => {
  for (const [tea, stock, first] of [
    [600, 1, '取整瓜'],
    [599, 1, '取备桶茶渣'],
    [600, 0, '取备桶茶渣'],
  ]) {
    const s = morning()
    s.supply.stock = stock
    s.tea = tea
    tick(s, 0.2)
    assert.equal(s.prepper.task, first)
    if (first === '取整瓜') {
      for (let i = 0; i < 150 && s.melon < 5; i++) tick(s, 0.1)
      assert.equal(s.melon, 5)
      assert.ok(s.reserve.leaves.spent)
      tick(s, 16)
      assert.equal(s.prepper.teaWaste, 1)
    }
  }
})
test('百杯团单在半程读档，四种动作节奏和四种分工都交清，满皮桶趁有瓜先清', () => {
  const rows = []
  for (const pace of [0.22, 0.3, 0.42, 0.55])
    for (const cleanup of [false, true]) {
      for (const delegate of [false, true]) {
        let first
        const run = rush(
          100,
          'auto',
          pace,
          false,
          3,
          true,
          cleanup ? { recycle: true } : undefined,
          false,
          {
            atFinish: cleanup
              ? (s) => {
                  // Delivery can finish while the last liner is still in transit.
                  for (let i = 0; i < 1800 && s.ledger.trash?.peels !== 20; i++)
                    tick(s, 0.1)
                  assert.equal(s.ledger.trash?.peels, 20)
                }
              : undefined,
            upper: delegate,
            supply: delegate,
            observe(s, id) {
              if (!first && id === '清果皮')
                first = {
                  melon: s.melon,
                  alert: staffAlert(s, s.prepper),
                  hint: guide(s)[1],
                }
            },
          },
        )
        assert.equal(run.served, 100)
        assert.equal(run.staff, 100)
        assert.ok(run.saved && run.t < run.due)
        assert.deepEqual(
          [
            run.missed,
            run.errors,
            run.spilled,
            run.tea,
            run.loaded,
            run.received,
          ],
          [0, 0, 0, -3000, 20, 10],
        )
        assert.ok(run.teaLeft >= 0 && run.teaLeft < 1000)
        if (delegate) {
          assert.equal(run.restock, 30)
          assert.ok(run.upper >= 27 && run.manual <= 5)
        }
        if (cleanup) assert.equal(run.peels + run.pendingPeels, 20)
        if (!cleanup && pace === 0.3 && delegate) {
          assert.ok(first.melon > 0)
          assert.match(first.alert, /按 G/)
          assert.match(first.hint, /清空让小禾/)
        }
        rows.push({
          pace,
          cleanup,
          delegate,
          seconds: run.t,
          teaActions: run.manual,
          fruitWait: run.waits['等小禾备瓜'] * 0.12,
          teaLeft: Math.round(run.teaLeft),
        })
      }
    }
  console.table(rows)
})
