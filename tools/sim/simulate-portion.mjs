// Start the clock at handoff. Manual work before handoff is counted
// separately, not assumed to take zero time in a real session.
import { examples } from '../pearl-lesson-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
for (const double of [false, true]) {
  for (const route of ['手工', '锅取', '盒取']) {
    const teach = route !== '手工'
    const stock = route === '盒取' ? 1 + Number(double) : 0
    const s = examples(double)
    s.staff.assignment = 3
    if (stock) {
      s.kitchen.pot.left -= stock
      s.kitchen.tray = { stage: 'ready', left: stock, end: 20 }
    }
    const scoop = () => {
      for (let i = 0; i <= Number(double); i++) act(s, '珍珠锅', 1)
    }
    scoop()
    if (teach) act(s, '店员奶糖', 1)
    act(s, 8, 1)
    if (!teach) {
      act(s, 9, 1)
      scoop()
      act(s, 9, 1)
    }
    const start = s.time
    const manual = 6 - stock - s.kitchen.pot.left
    assert.equal(manual, (1 + Number(double)) * (teach ? 1 : 2))
    while (s.staff.served < 2 && s.time - start < 40) tick(s, 0.05)
    assert.equal(s.staff.served, 2)
    assert.equal(s.kitchen.pot.left, double ? 2 : 4)
    assert.equal(s.ledger.staffTrayPearls ?? 0, stock)
    assert.equal(s.kitchen.tray?.left ?? 0, 0)
    console.log(
      double ? '双份' : '单份',
      route,
      '店主舀料',
      manual,
      '阿满舀料',
      s.ledger.staffPearls || 0,
      '交接后秒数',
      (s.time - start).toFixed(2),
    )
  }
}
