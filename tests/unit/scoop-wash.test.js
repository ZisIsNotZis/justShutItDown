import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { scoopStage, washHint } from '../../src/wash-station.js'
import { fruitHint } from '../../src/melon.js'

function used() {
  const s = fresh()
  s.melon = 4
  s.fruitDates = Array(4).fill(180)
  s.hands[0] = cup()
  act(s, '加瓜', 0)
  act(s, 2, 0)
  return s
}
test('收尾时双手顺路带勺带棒，侧槽先洗完，主槽仍在洗棒', () => {
  const s = used()
  s.clean.rod = true
  assert.equal(closingGuide(s)[0], '加瓜')
  act(s, '加瓜', 0)
  assert.equal(closingGuide(s)[0], '捣棒')
  act(s, '捣棒', 1)
  assert.equal(s.hands[1].tool, '捣棒')
  assert.equal(closingGuide(s)[0], '清洗站')
  act(s, '清洗站', 0)
  act(s, '清洗站', 1)
  assert.deepEqual(s.hands, [null, null])
  tick(s, 1.61)
  assert.ok(s.clean.cycle > 0)
  assert.equal(s.clean.scoop, undefined)
  assert.equal(s.melon, 3)
  tick(s, 0.8)
  assert.deepEqual(tasks(s), [])
})
test('洗勺前不能打烊，拿起再挂回仍有残留，洗完不重复报废瓜', () => {
  let s = used()
  assert.match(act(s, '打烊', 0), /瓜勺/)
  act(s, '加瓜', 1)
  act(s, '加瓜', 1)
  assert.equal(s.clean.scoop, 'dirty')
  act(s, '加瓜', 0)
  act(s, '清洗站', 0)
  tick(s, 0.8)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(act(s, '打烊', 0), /瓜勺冲洗/)
  tick(s, 0.81)
  assert.equal(s.melon, 3)
  assert.deepEqual(tasks(s), [])
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].wasteFruit, 3)
})
test('联机共用一把勺，送洗期间瓜盆仍可取料，另一席不能重复取勺', () => {
  const s = room(used())
  s.positions[0].x = -2.4
  s.positions[1].x = -1.68
  command(s, 1, { id: '加瓜', h: 1 })
  assert.equal(s.partner.hands[1].tool, '瓜勺')
  command(s, 0, { id: '加瓜', h: 1 })
  assert.equal(s.hands[1], null)
  s.hands[0] = cup()
  assert.match(command(s, 0, { id: '加瓜', h: 0 }), /已取下/)
  s.positions[1].x = 2.94
  command(s, 1, { id: '清洗站', h: 1 })
  assert.match(command(s, 0, { id: '加瓜', h: 0 }), /冲洗中/)
  assert.equal(s.melon, 3)
  act(s, '瓜盆', 1)
  assert.equal(s.hands[1].count, 3)
  act(s, '手中加瓜', 1)
  assert.equal(s.hands[0].fruit, true)
  assert.equal(s.hands[1].count, 2)
})
test('空手先清到期瓜，第二次才取勺，污手不能领勺', () => {
  const s = used()
  tick(s, 181)
  assert.match(act(s, '加瓜', 0), /撤下到期瓜/)
  assert.equal(s.hands[0], null)
  s.clean.hands[0] = true
  assert.match(act(s, '加瓜', 0), /洗手/)
  act(s, '加瓜', 1)
  assert.equal(s.hands[1].tool, '瓜勺')
})


test('残留贴着实际接触的批次。杯内旧茶不缩勺期，补新瓜不续时，洗完再扣料', () => {
  let s = fresh()
  s.melon = 3
  s.fruitDates = [20, 180, 180]
  s.hands[0] = { ...cup(), tea: 80, until: 8 }
  act(s, '加瓜', 0)
  assert.equal(s.hands[0].until, 8)
  assert.equal(s.clean.scoopUntil, 20)
  act(s, 2, 0)
  tick(s, 10)
  assert.match(fruitHint(s, '加瓜'), /还剩 10 秒/)
  act(s, '取杯', 0)
  act(s, '加瓜', 0)
  assert.equal(s.clean.scoopUntil, 20)
  act(s, 3, 0)
  tick(s, 10)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '取杯', 0)
  const before = structuredClone(s.hands[0])
  assert.match(act(s, '加瓜', 0), /瓜勺残留到期/)
  assert.deepEqual(s.hands[0], before)
  assert.deepEqual(s.fruitDates, [180])
  assert.equal(s.melon, 1)
  act(s, '加瓜', 1)
  act(s, '加瓜', 1)
  assert.match(fruitHint(s, '加瓜'), /残留到期/)
  act(s, '加瓜', 1)
  act(s, '清洗站', 1)
  assert.equal(scoopStage(s.clean), '冲洗中')
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(washHint(s, '清洗站'), /侧槽瓜勺消毒中/)
  tick(s, 0.5)
  assert.equal(scoopStage(s.clean), '排水中')
  assert.match(act(s, '加瓜', 0), /排水中/)
  tick(s, 0.1)
  assert.equal(s.clean.scoopUntil, undefined)
  act(s, '加瓜', 0)
  assert.equal(s.clean.scoopUntil, 180)
  assert.equal(s.melon, 0)
})

test('旧档无日期的脏勺先洗，共用勺到期不影响另一席用瓜盆', () => {
  const old = used()
  delete old.clean.scoopUntil
  const s = room(old)
  s.positions[1].x = -2.4
  s.partner.hands[0] = cup()
  assert.match(command(s, 1, {id:'加瓜', h:0}), /瓜勺残留到期/)
  assert.equal(s.melon, 3)
  act(s, '瓜盆', 0)
  assert.equal(s.hands[0].count, 3)
})
