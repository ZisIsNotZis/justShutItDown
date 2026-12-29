import { motorIntent } from '../../src/citrus-prep.js'
import { guide, focusTicket } from '../../src/guide.js'
import { act, tick, restore } from '../../src/shop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { earnedRow, prepareInvestment } from '../../tools/sim/simulate-citrus-cash.mjs'
import { equipmentQuote } from '../../src/equipment-quote.js'

test('从加盟首日挣出四杯混果的设备钱，招工前能看见当班亏损', () => {
  const initial = earnedRow()
  let cash = 3000
  for (const d of [...initial.history].reverse()) {
    assert.equal(d.opening, cash)
    cash += Object.values(d.flows).reduce((a, b) => a + b, 0)
    assert.equal(d.closing, cash)
  }
  assert.equal(cash, 21526)
  const solo = prepareInvestment(initial)
  const team = prepareInvestment(initial, { hire: true })
  assert.equal(solo.money, 56.26)
  assert.equal(team.money, 32.26)
  for (const id of ['请店员', '请备料员']) {
    assert.match(equipmentQuote(solo, id), /发薪后余 ¥32.26 .*至少亏 ¥3.08/)
  }
  const o = solo.book.queue[0]
  o.items = Array.from({ length: 4 }, () => ({ drink: o.drink }))
  o.items[0].done = true
  o.left--
  assert.match(equipmentQuote(solo, '请店员'), /至少亏 ¥13.08/)
  solo.book.accepting = true
  assert.doesNotMatch(equipmentQuote(solo, '请店员'), /至少亏/)
})

test('整筐洗好后持杯空手切七片，半颗读档不重取，夹果不拆包', () => {
  for (const h of [0, 1]) {
    let s = prepareInvestment(earnedRow(), { machine: false })
    for (const id of ['取杯', '标签机']) act(s, id, h)
    for (let n = 0; n < 7; n++) {
      const [id, line] = guide(s)
      assert.equal(id, '切柠檬')
      assert.equal(line, (h ? '左键' : '右键') + '按住切柠檬 · ' + n + '/7')
      act(s, id, 1 - h)
      tick(s, 0.2)
      s = restore(structuredClone(s))
    }
    assert.equal(s.citrusStock.count, 3)
    assert.equal(guide(s)[0], '柠檬片')
    act(s, '只夹自切', h)
    assert.ok(s.hands[h].lemon)
    assert.equal(s.money, 203.96)
    assert.equal(s.ledger.flows.杯材, -30)
  }
})

test('拿单杯前开电切，贴签时压头不停，出完一份就夹，不多用下一颗', () => {
  const s = prepareInvestment(earnedRow())
  assert.deepEqual(guide(s).slice(0, 2), ['切柠檬', 'Shift + 左键电切一颗'])
  act(s, '电切一颗', 0)
  for (const id of ['取杯', '标签机']) {
    assert.equal(guide(s)[0], id)
    act(s, id, 0)
    tick(s, 0.22)
  }
  assert.match(guide(s)[1], /等电切入盘/)
  tick(s, 1)
  assert.equal(guide(s)[0], '柠檬片')
  assert.equal(s.citrusStock.count, 3)
  assert.equal(s.ledger.motorLoads, 1)
})

test('散客用掉尾杯的瓜，剩余两三杯仍能按签成排捣，缺料杯留在原位', () => {
  for (const count of [2, 3]) {
    let s = prepareInvestment(earnedRow())
    s.melon = count
    s.fruitDates.length = count
    for (let n = 3; n < 7; n++) {
      for (const id of ['取杯', '标签机', n]) act(s, id, 0)
    }
    for (let i = 0; i < 110; i++) {
      const [id, line] = guide(
        s,
        undefined,
        null,
        false,
        true,
        false,
        true,
        false,
        'left',
      )
      if (id === '五杯锤') {
        act(s, id, 0)
        break
      }
      const h = Number(line.includes('右键'))
      if (id != null) act(s, id === '切柠檬' ? motorIntent(s, h) : id, h)
      tick(s, 0.2)
      s = restore(structuredClone(s))
    }
    tick(s, 15)
    assert.equal(s.press.count, 8 * count)
    assert.equal(s.ledger.motorLoads, count)
    assert.equal(s.melon, 0)
    assert.deepEqual(
      s.slots.slice(3, 7).map((c) => c.label.n),
      [1, 2, 3, 4],
    )
    for (const c of s.slots.slice(3 + count, 7)) {
      assert.ok(!c.fruit && !c.ice && !c.lemon && !c.hits)
    }
  }
})

test('阀下那杯已有瓜，浸泡时能替后续杯备瓜，关掉提前备料或没空洗池则留守', () => {
  const s = prepareInvestment(earnedRow())
  for (const id of ['取杯', '标签机', '切柠檬']) {
    act(s, id, id === '切柠檬' ? 1 : 0)
    tick(s, 0.25)
  }
  for (let i = 1; i < 7; i++) {
    act(s, '续切柠檬', 1)
    tick(s, 0.25)
  }
  for (const id of [
    '只夹自切',
    '加冰',
    '暴锤',
    '暴锤',
    '捶皮',
    '捶皮',
    '加瓜',
    '暴锤',
    '暴锤',
    '暴锤',
    '暴锤',
    1,
  ]) {
    act(s, id, 0)
    tick(s, 0.25)
  }
  assert.ok(s.slots[1].fruit)
  s.melon = 0
  s.fruitDates = []
  s.tea = 0
  s.brew = 8
  s.batch = 1000
  s.leaves.spent = false
  const suggest = (early) =>
    guide(s, focusTicket(s, true), null, true, early)[0]
  assert.equal(suggest(true), '取瓜')
  assert.equal(suggest(false), '泡茶')
  s.brew = 2
  assert.equal(suggest(true), '泡茶')
  s.brew = 8
  s.citrusStock.place = 'sink'
  s.citrusStock.remaining = 1
  assert.notEqual(suggest(true), '取瓜')
})
