import test from 'node:test'
import assert from 'node:assert/strict'
import { melonParty } from '../../tools/melon-party.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { focusTicket } from '../../src/guide.js'
test('十二杯混单中先备冰摇，漏捣不跳过，接着做第五杯，读档交给阿满装第一袋', () => {
  const s = melonParty()
  const use = (id) => act(s, id, 0)
  use('请店员')
  use('店员装袋')
  tick(s, 2)
  for (let i = 0; i < 4; i++) {
    for (const id of [
      '取杯',
      '标签机',
      '加瓜',
      '暴锤',
      '暴锤',
      '暴锤',
      '暴锤',
      1,
      '茶阀',
    ])
      use(id)
    tick(s, 3.1)
    for (const id of ['茶阀', 1, '糖泵', 8 + i]) use(id)

    assert.equal(focusTicket(s)?.n, i + 2)
    if (i === 0) {
      const base = s.slots[8]
      base.hits = 3
      assert.equal(focusTicket(s).n, 1)
      base.hits = 4
    }
  }
  assert.equal(s.slots.filter((c) => c?.fruit && !c.ice).length, 4)
  for (const id of ['请店员', '店员装袋']) {
    use(id)
    assert.equal(focusTicket(s).n, 1)
    use(id)
    assert.equal(focusTicket(s).n, 5)
  }
  use('接杯区域')
  assert.equal(focusTicket(s).n, 1)
  for (let i = 0; i < 3; i++) use('接杯区域')
  assert.equal(focusTicket(s).n, 5)
  const resumed = restore(JSON.parse(JSON.stringify(s)))
  tick(resumed, 90)
  assert.equal(resumed.served, 4)
  assert.equal(resumed.staff.packed, 4)
  assert.equal(resumed.ledger.flows.售茶, 3600)
  assert.equal(resumed.book.queue[0].left, 8)
  assert.equal(focusTicket(resumed).n, 5)
})
