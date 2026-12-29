import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { cupGap, needsCupCase } from '../../src/cup-stock.js'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { enqueue } from '../../src/labels.js'
function setup() {
  const s = fresh()
  s.money = 100
  act(s, '请备料员', 0)
  act(s, '店员备瓜', 0)
  const o = { id: 1, qty: 30, left: 30, drink: 'melon', due: 999 }
  s.book.queue = [o]
  enqueue(s, o)
  return s
}
test('按未贴签缺口订杯，双手签条、台面空杯和手中余摞分别计一次', () => {
  const s = setup()
  assert.equal(cupGap(s), 30)
  s.hands[1] = { tool: '标签', strip: s.printer.roll.splice(0, 4) }
  s.hands[0] = { tool: '五连杯', count: 3 }
  s.slots[0] = cup()
  assert.equal(cupGap(s), 26)
  assert.ok(needsCupCase(s))
  s.slots[1] = cup()
  assert.equal(cupGap(s), 25)
  assert.ok(!needsCupCase(s))
  s.slots[1].tainted = true
  assert.ok(needsCupCase(s))
  s.hands[1].strip[0].void = true
  assert.ok(!needsCupCase(s))
  s.cupDock = { packs: 3, eta: 18 }
  assert.equal(cupGap(s), 0)
})
test('只派搬运不花钱，途中撤派、玩家先订或余额不足都不重扣', () => {
  for (const mode of ['撤派', '抢先', '缺钱', '撤单', '正常']) {
    const s = setup()
    act(s, '店员补杯', 0)
    tick(s, 5)
    assert.equal(s.cupDock, undefined)
    act(s, '店员补杯', 1)
    tick(s, 0.3)
    assert.equal(s.prepper.task, '订空杯')
    if (mode === '撤派') act(s, '店员补杯', 1)
    if (mode === '抢先') act(s, '订杯', 0)
    if (mode === '缺钱') s.money = 6.29
    if (mode === '撤单') s.book.queue = []
    tick(s, 6)
    assert.equal(s.prepper.cupCases || 0, mode === '正常' ? 1 : 0)
    assert.equal(
      s.ledger.flows.杯材 || 0,
      ['正常', '抢先'].includes(mode) ? -630 : 0,
    )
  }
})
test('百杯同时管茶、瓜、清皮和空杯，按三档节奏对照，半程读档', () => {
  for (const pace of [0.18, 0.3, 0.5]) {
    for (const cups of [null, 'single', 'twin']) {
      let last
      const r = rush(
        100,
        'auto',
        pace,
        false,
        3,
        true,
        { recycle: true },
        false,
        {
          upper: true,
          supply: true,
          cups,
          observe(s) {
            last = s
          },
        },
      )
      assert.equal(r.served, 100)
      assert.ok(r.saved)
      assert.equal(r.upper, 27)
      assert.equal(r.loaded, 20)
      assert.equal(r.spilled + r.errors + r.missed, 0)
      assert.equal(last.ledger.flows.杯材, cups ? -2190 : -3000)
      if (cups)
        assert.deepEqual(
          [r.cupCases, r.cupLoads, r.stock, r.dock],
          [3, 9, 0, 0],
        )
    }
  }
})
