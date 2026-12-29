import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { stripIntent } from '../../src/prep.js'
import { stagedBasin, stagedStrip } from '../../tools/strip-fixture.mjs'

for (const h of [0, 1])
  test(
    '五连杯在' + (h ? '右' : '左') + '手，排签跳过旧杯和夹头，读档接着贴',
    () => {
      const s = stagedStrip(h)
      s.slots[4] = { tea: 200 }
      s.press = { stage: 'strike', index: 5 }
      act(s, '排签3', h)
      act(s, '排签4', h)
      act(s, '排签5', h)
      assert.equal(s.slots[4].tea, 200)
      assert.ok(!s.slots[4].label && !s.slots[5])
      assert.deepEqual(
        s.hands.map((x) => x.count),
        [4, 4],
      )
      s.press = null
      const t = restore(JSON.parse(JSON.stringify(s)))
      for (const i of [5, 6, 7, 8]) act(t, '排签' + i, h)
      assert.deepEqual(
        [3, 5, 6, 7, 8].map((i) => t.slots[i].label.n),
        [1, 2, 3, 4, 5],
      )
      assert.deepEqual(t.hands, [null, null])
    },
  )
test('脏手、废签、改签、错工具都不能吞杯或把空杯落台', () => {
  for (const spoil of [
    (s) => (s.clean.hands[0] = true),
    (s) => (s.clean.hands[1] = true),
    (s) => (s.hands[1].strip[0].void = true),
    (s) => (s.hands[1].strip[0].drink = 'tea'),
  ]) {
    const s = stagedStrip()
    spoil(s)
    act(s, '排签3', 0)
    act(s, '补位3', 0)
    assert.ok(!s.slots[3])
    assert.deepEqual(
      s.hands.map((x) => x.count),
      [5, 5],
    )
  }
})
test('同一帧扫过五格，搭档抢放就跳格，连签尾号变了拒绝迟到操作', () => {
  const s = room(stagedStrip())
  s.positions[0].x = -1.4
  s.positions[1].x = -1.4
  const stripTail = stripIntent(s, 0)
  const send = (i) => command(s, 0, { id: '排签' + i, h: 0, stripTail })
  assert.match(send(3), /贴好/)
  s.partner.hands[1] = { tea: 100 }
  command(s, 1, { id: 4, h: 1 })
  assert.match(send(4), /腾空/)
  assert.match(send(5), /贴好/)
  s.hands[1].strip.pop()
  s.hands[1].count--
  assert.match(send(6), /已换/)
  assert.equal(s.slots[5].label.n, 2)
  assert.equal(s.hands[0].count, 3)
})

for (const h of [0, 1])
  test('扫已摆好的混单，纯茶不耗瓜，读档保留批次 ' + h, () => {
    let s = stagedBasin(h)
    for (let i = 3; i <= 7; i++) {
      if (i === 5) s = restore(JSON.parse(JSON.stringify(s)))
      assert.match(act(s, '签瓜' + i, h), /贴好/)
      assert.equal(s.slots[i].label.n, i - 2)
    }
    assert.deepEqual(
      s.slots.slice(3, 8).map((c) => c.until),
      [90, undefined, 110, 150, undefined],
    )
    assert.equal(s.hands[h].count, 0)
    assert.equal(s.hands[1 - h], null)
  })

test('瓜不够、接触污染、夹头、改签或已放料，均不撕签不耗瓜', () => {
  for (const change of [
    (s) => (s.hands[0].dates[0] = 0),
    (s) => (s.hands[0].count = 0),
    (s) => (s.clean.hands[1] = true),
    (s) => (s.clean.hands[0] = true),
    (s) => (s.slots[3].tainted = true),
    (s) => (s.slots[3].tea = 10),
    (s) => (s.press = { stage: 'strike', index: 3 }),
    (s) => (s.book.queue[0].items[0].ice = false),
  ]) {
    const s = stagedBasin()
    change(s)
    const before = structuredClone(s.hands)
    act(s, '签瓜3', 0)
    assert.deepEqual(s.hands, before)
    assert.ok(!s.slots[3].label)
  }
})

test('联机扫混单时同伴已加料、换卷、重传都不能重复消耗', () => {
  const s = room(stagedBasin())
  s.positions[0].x = -1.4
  const stripTail = stripIntent(s, 0)
  const send = (i) => command(s, 0, { id: '签瓜' + i, h: 0, stripTail })
  assert.match(send(3), /贴好/)
  send(3)
  s.slots[4].tea = 200
  send(4)
  assert.match(send(5), /贴好/)
  s.hands[1].strip.pop()
  s.hands[1].count--
  assert.match(send(6), /已换/)
  assert.equal(s.slots[5].label.n, 2)
  assert.equal(s.hands[0].count, 2)
})
