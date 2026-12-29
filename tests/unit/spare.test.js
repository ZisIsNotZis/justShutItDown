import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
import { command, room } from '../../src/coop.js'
import { rackReport } from '../../src/rack.js'

test('前筐补满后从池里收瓜，跨日存取重洗，寄售只扣一次', () => {
  let s = fresh()
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  act(s, '取瓜', 1)
  act(s, '存瓜', 1)
  act(s, '订瓜', 0)
  tick(s, 19)
  act(s, '收货', 0)
  assert.match(act(s, '打烊', 0), /瓜箱/)
  act(s, '取瓜', 0)
  assert.match(act(s, '打烊', 0), /池里/)
  assert.equal(closingGuide(s)[0], '洗瓜')
  act(s, '洗瓜', 0)
  assert.equal(closingGuide(s)[0], '存瓜')
  act(s, '存瓜', 0)
  assert.equal(rackReport(s).cells[2][1], '4 颗')
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '次日', 0)
  const money = s.money
  act(s, '存瓜', 1)
  assert.equal(s.supply.spare, 1)
  assert.equal(s.hands[1].washed, false)
  assert.match(act(s, '切瓜', 1), /先洗瓜/)
  assert.equal(s.money, money)
  assert.equal(s.supply.stock, 2)
})

test('搭档手里的整瓜阻止打烊，两席争取最后一颗不能复制或赊瓜', () => {
  const s = room(fresh())
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('取瓜')
  assert.match(act(s, '打烊', 0), /整瓜/)
  peer('存瓜')
  act(s, '取瓜', 0)
  s.money = 0
  assert.match(act(s, '取瓜', 1), /后门/)
  peer('存瓜')
  act(s, '存瓜', 1)
  assert.equal(s.hands[1], null)
  assert.equal(s.partner.hands[1].tool, '整瓜')
  assert.equal(s.money, 0)
})

test('前后架都满才可整瓜报废，手被污染，账上五份损耗', () => {
  const s = fresh()
  s.hands[1] = { tool: '整瓜', washed: true }
  act(s, '厨余桶', 1)
  assert.ok(s.hands[1])
  s.supply.spare = 2
  act(s, '存瓜', 1)
  assert.equal(closingGuide(s)[0], '厨余桶')
  act(s, '厨余桶', 1)
  assert.equal(s.hands[1], null)
  assert.equal(s.ledger.wasteFruit, 5)
  assert.ok(tasks(s).includes('洗手'))
  act(s, '存瓜', 1)
  assert.equal(s.supply.spare, 2)
})

test('阿满前筐空时走到后架，洗切后恰好五份，不再收钱', () => {
  const s = fresh()
  for (const id of [
    '取瓜',
    '存瓜',
    '取瓜',
    '存瓜',
    '接单开关',
    '接单开关',
    '请店员',
    '店员备瓜',
  ]) {
    if (id === '请店员') s.money = 24
    act(s, id, 0)
  }
  tick(s, 20)
  assert.equal(s.melon, 5)
  assert.equal(s.supply.spare, 1)
  assert.equal(s.money, 0)
})

test('旧档已关门却还拿着净瓜，次日手中和池里都重新洗', () => {
  const s = fresh()
  act(s, '打烊', 0)
  s.prep.sink = { remaining: 0 }
  s.hands[1] = { tool: '整瓜', washed: true }
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '次日', 0)
  assert.equal(t.hands[1].washed, false)
  assert.match(act(t, '洗瓜', 0), /还在冲洗/)
  tick(t, 2)
  act(t, '洗瓜', 0)
  assert.equal(t.hands[0].washed, true)
})
