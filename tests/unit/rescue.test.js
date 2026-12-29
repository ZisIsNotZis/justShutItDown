import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, restore } from '../../src/shop.js'
import { clipId, rescueHint } from '../../src/labels.js'
import { room, command } from '../../src/coop.js'
import { spillPhoto } from '../../tools/rescue-fixture.mjs'

test('翻签、单撕、读档、换签后原签仍可用，持杯左右手均能操作', () => {
  for (const h of [0, 1]) {
    let s = spillPhoto()
    if (h) s.hands.reverse()
    assert.match(rescueHint(s), /翻到 #3-3/)
    const l = s.printer.roll[1]
    assert.match(
      rescueHint(s, clipId(l)),
      h ? /Shift \+ 左键/ : /Shift \+ 右键/,
    )
    act(s, clipId(l, { single: true }), 1 - h)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.match(rescueHint(s), h ? /右键换签/ : /左键换签/)
    act(s, '标签机', h)
    assert.equal(rescueHint(s), undefined)
    assert.equal(s.hands[h].label.n, 3)
    assert.equal(s.hands[1 - h].strip[0].n, 1)
    act(s, '标签机', 1 - h)
    assert.deepEqual(
      s.printer.roll.map((l) => l.n),
      [1, 2, 4, 5],
    )
  }
})
test('普通点击撕两张，可整条退回再单撕。错误糖量和赶不上取餐的杯不建议改贴', () => {
  const s = spillPhoto()
  const c = s.hands[0]
  act(s, '选签3/3', 1)
  assert.equal(s.hands[1].count, 2)
  assert.match(rescueHint(s), /连签/)
  act(s, '标签机', 1)
  c.sugar = 1
  assert.match(rescueHint(s), /暂无/)
  c.sugar = 2
  c.until = s.book.queue[0].pickupAt
  assert.match(rescueHint(s), /暂无/)
  c.until = s.time
  assert.match(rescueHint(s), /回收/)
})
test('搭档抢签不能顺走下一张，连签撕尽或取消后停止提示', () => {
  const s = room(spillPhoto())
  s.positions[1].x = -1.7
  const cmd = { id: '选签单3/3', h: 1 }
  command(s, 1, cmd)
  assert.match(command(s, 0, cmd), /有变/)
  assert.equal(s.hands[1], null)
  assert.match(rescueHint(s), /#3-4/)
  command(s, 1, { id: '选签单3/4', h: 0 })
  assert.match(rescueHint(s), /暂无/)
  tick(s, 300)
  assert.equal(rescueHint(s), undefined)
})
test('尚未出纸不显示签号，持错签提示退回', () => {
  const s = spillPhoto()
  for (const l of s.printer.roll) l.at = s.time + 0.2
  assert.match(rescueHint(s), /暂无/)
  tick(s, 0.25)
  act(s, '选签单3/2', 1)
  assert.match(rescueHint(s), /右键点标签机退签/)
})

test('多打一泵先看封杯状态，换给全糖客，半糖原签还得重做', () => {
  const s = spillPhoto(true)
  const c = s.hands[0]
  c.lid = false
  assert.equal(rescueHint(s), undefined)
  c.lid = true
  assert.match(rescueHint(s), /糖量不对.*#3-3/)
  act(s, '选签单3/3', 1)
  act(s, '标签机', 0)
  assert.equal(rescueHint(s), undefined)
  assert.equal(c.sugar, 2)
  assert.equal(c.label.sugar, 2)
  assert.equal(s.hands[1].strip[0].sugar, 1)
  assert.equal(s.book.queue[0].left, 5)
})
test('去冰单加冰找正常冰签，不能把摇散的茶推荐给分层客', () => {
  const s = spillPhoto(true)
  const c = s.hands[0]
  Object.assign(c.label, { ice: false, sugar: 2 })
  Object.assign(s.book.queue[0].items[0], { ice: false, sugar: 2 })
  assert.match(rescueHint(s), /说了去冰呀.*#3-3/)
  s.printer.roll = s.printer.roll.filter((l) => l.n === 3)
  s.printer.roll[0].drink = s.book.queue[0].items[2].drink = 'sunset'
  assert.match(rescueHint(s), /暂无/)
})
