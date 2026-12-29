import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { cup } from '../../src/prep.js'
function setup(h = 0) {
  const s = fresh()
  s.book.locals = 10
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.6)
  act(s, '接单开关', 0)
  s.tea = 760
  s.teaDate = 300
  act(s, '取杯', h)
  act(s, '标签机', h)
  act(s, 1, h)
  act(s, '茶阀', h)
  tick(s, 5.5)
  act(s, '茶阀', h)
  act(s, 1, h)
  return s
}
for (const h of [0, 1])
  test(
    '两杯共760 ml，首杯多接60，' + (h ? '右' : '左') + '手分走，读档补齐第二杯',
    () => {
      let s = setup(h)
      const actions = []
      for (let i = 0; i < 180 && !s.served; i++) {
        const [id, msg] = guide(s)
        actions.push(msg)
        if (msg.includes('细倒')) {
          assert.match(msg, h ? /Shift \+ E/ : /Shift \+ Q/)
          for (let j = 0; j < 10; j++) {
            tick(s, 0.1)
            act(s, '细倒' + id, h, 0.1)
            if (j === 2) s = restore(JSON.parse(JSON.stringify(s)))
          }
          assert.match(
            guide(s, undefined, h ? [null, id] : [id, null])[1],
            /松开.*380 ml/,
          )
          assert.equal(s.slots[id].until, 300)
          assert.equal(s.hands[h].label.n, 1)
          continue
        }
        if (/等骑手|盯住/.test(msg)) {
          tick(s, 0.3)
          continue
        }
        act(s, id, msg.includes('右键') ? 1 : 0)
        tick(s, 0.25)
      }
      assert.equal(s.served, 2, actions.slice(-8).join(','))
      assert.ok(actions.some((a) => a.includes('取回余茶 60')))
      assert.equal(s.ledger.cupWaste, undefined)
      assert.equal(s.ledger.flows.杯材, -60)
      assert.equal(s.tea, 0)
      assert.equal(s.spill, 0)
    },
  )
test('分茶避开其他批次、废杯、有效签和受污染的杯子', () => {
  const s = setup()
  for (const [i, bad] of [
    { tea: 40, until: 60 },
    { stale: true },
    { label: { id: 2 } },
    { tainted: true },
    { milk: 130 },
    { lid: true },
    { until: 0 },
  ].entries())
    s.slots[i + 2] = { ...cup(), ...bad }
  assert.equal(guide(s)[0], '取杯')
  s.slots[10] = cup()
  assert.equal(guide(s)[0], 10)
  for (const bad of [
    { ice: true },
    { sugar: 1 },
    { lid: true },
    { tainted: true },
    { stale: true },
    { until: 0 },
  ]) {
    const t = structuredClone(s)
    Object.assign(t.hands[0], bad)
    assert.equal(guide(t)[0], '倒掉')
  }
})
test('无法撑到骑手核单的余茶不推荐贴签', () => {
  const s = setup()
  act(s, '标签机', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 0.2)
  s.tea = 1000
  s.slots[0] = { ...cup(), tea: 80, until: 68 }
  assert.equal(guide(s)[0], '取杯')
  s.slots[0].until = 300
  assert.equal(guide(s)[0], 0)
})

test('连贴排内撤单留下的净茶，揭签后保留原期限。杯口污染或过不了核单就不用', () => {
  const s = setup()
  act(s, '标签机', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 0.2)
  s.tea = 1000
  const old = {
    ...cup(),
    tea: 220,
    until: 300,
    label: { id: 999, n: 10, void: true },
  }
  const next = () =>
    guide(s, undefined, undefined, false, true, false, true, false, 'left')
  for (const bad of [
    { tainted: '退杯' },
    { stale: true },
    { until: 68 },
    { until: 0 },
    { sugar: 1 },
    { milk: 130 },
    { pearls: 1 },
    { lid: true },
    { tea: 440 },
    { label: { id: 999, n: 10 } },
  ]) {
    s.slots[3] = { ...old, ...bad }
    assert.notEqual(next()[0], 3)
  }
  s.slots[3] = old
  assert.equal(next()[0], 3)
  assert.match(next()[1], /揭废签/)
  act(s, 3, 0)
  assert.equal(next()[0], '标签机')
  act(s, '标签机', 0)
  assert.ok(!s.hands[0].label)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label.id, s.book.queue[0].id)
  assert.equal(s.hands[0].until, 300)
  assert.equal(s.hands[0].tea, 220)
})
