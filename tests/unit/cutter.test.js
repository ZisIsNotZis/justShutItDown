import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import {
  cutterCycle as cycle,
  cutterHint,
  boardReadout,
  storedPortions,
  washSeconds,
} from '../../src/melon.js'
import { fruitWindow } from '../../src/freshness.js'
import { line } from '../../tools/sim/simulate-line.mjs'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function load(s = fresh()) {
  s.money = 60
  act(s, '切配机', 0)
  act(s, '取瓜', 0)
  assert.match(act(s, '切瓜', 0), /先洗/)
  act(s, '洗瓜', 0)
  tick(s, washSeconds)
  act(s, '洗瓜', 0)
  act(s, '切瓜', 0)
  return s
}
test('整段、细步和中途存档同一颗瓜，按首刀计期，手点不能额外出料', () => {
  const s = load()
  const t = reload(s)
  const start = s.time
  tick(s, 10)
  tick(t, cycle * 2.5)
  assert.equal(t.prep.board.cuts, 2)
  act(t, '切瓜', 1)
  assert.equal(t.melon, 0)
  const u = reload(t)
  for (let i = 0; i < 100; i++) tick(u, 0.1)
  for (const state of [s, u]) {
    assert.equal(state.melon, 5)
    assert.deepEqual(
      state.fruitDates,
      Array(5).fill(start + cycle + fruitWindow),
    )
    assert.equal(state.clean.board, 5)
    assert.equal(state.prep.rinds, 1)
    assert.equal(state.prep.cutter.finished, 1)
    assert.equal(state.ledger.flows.设备, -4800)
  }
})
test('皮桶满停在对半，清桶后重新走一拍，不追补停机时间；过期后只能弃瓜', () => {
  const s = load()
  s.prep.rinds = 4
  tick(s, 20)
  assert.equal(s.prep.board.cuts, 1)
  assert.match(cutterHint(s), /皮桶满/)
  const t = reload(s)
  act(s, '清果皮', 0)
  tick(s, cycle - 0.01)
  assert.equal(s.prep.board.cuts, 1)
  tick(s, 0.02)
  assert.equal(s.prep.board.cuts, 2)
  assert.equal(s.prep.rinds, 1)
  tick(t, fruitWindow)
  act(t, '清果皮', 0)
  tick(t, 3)
  assert.match(cutterHint(t), /到期/)
  act(t, '弃板瓜', 1)
  tick(t, 5)
  assert.equal(t.melon, 0)
  assert.equal(t.ledger.wasteFruit, 5)
})
test('搭档手上瓜盆占容量，腾一份只出一份，切回手动保留原进度', () => {
  const s = room(load())
  s.melon = 9
  s.fruitDates = Array(9).fill(100)
  const peer = (id) => command(s, 1, { id, h: 0 })
  peer('瓜盆')
  tick(s, 8)
  assert.equal(storedPortions(s), 10)
  assert.equal(s.prep.board.cuts, 3)
  assert.match(cutterHint(s), /已满/)
  act(s, '取杯', 0)
  act(s, '加瓜', 0)
  tick(s, 3)
  assert.equal(s.prep.board.cuts, 4)
  peer('瓜盆')
  peer('切配机')
  tick(s, 3)
  assert.equal(s.prep.board.cuts, 4)
  act(s, '取杯', 1)
  act(s, '加瓜', 1)
  peer('切瓜')
  assert.equal(s.prep.board.cuts, 5)
  peer('切配机')
  assert.equal(s.ledger.flows.设备, -4800)
})
test('百杯逐格补位，机切从第五颗接手，少走112次手切动作，多一次安装', () => {
  const manual = line({ rolling: true }),
    auto = line({ rolling: true, cutter: true })
  assert.equal(auto.s.prep.cutter.finished, 16)
  assert.equal(manual.actions - auto.actions, 111)
  assert.equal(auto.s.served, 100)
  assert.equal(auto.s.ledger.errors, 0)
  assert.equal(auto.s.money, manual.s.money - 48)
})

test('搭档搬走加瓜台时分流，盒拿走停料，归盒再出瓜，合计十份', () => {
  const s = room(load())
  const move = (id) => command(s, 1, { id, h: 0, move: true })
  tick(s, cycle * 4)
  assert.equal(s.melon, 2)
  s.positions[1].x = -2.1
  move('加瓜')
  tick(s, cycle * 2)
  assert.equal(s.melon, 2)
  assert.equal(s.prep.catchDates.length, 2)
  command(s, 0, { id: '接瓜盒', h: 0 })
  tick(s, 1)
  assert.match(cutterHint(s), /没放回来/)
  s.positions[1].x = 2
  move('后台')
  s.positions[1].x = -2.1
  assert.match(command(s, 1, { id: '接瓜盒', h: 0 }), /端走/)
  const u = room(reload(s))
  act(u, '加瓜', 0)
  assert.equal(u.melon, 4)
  act(u, '接瓜盒', 0)
  tick(u, 1)
  assert.equal(u.prep.catchDates.length, 1)
  assert.equal(storedPortions(u), 5)
  assert.deepEqual(u.fruitDates, Array(4).fill(u.prep.catchDates[0]))
  act(u, '取瓜', 0)
  act(u, '洗瓜', 0)
  tick(u, 2)
  act(u, '洗瓜', 0)
  act(u, '切瓜', 0)
  tick(u, 4)
  assert.match(cutterHint(u), /接瓜盒满/)
  act(u, '接瓜盒', 1)
  act(u, '加瓜', 1)
  act(u, '接瓜盒', 1)
  tick(u, 1)
  assert.equal(storedPortions(u), 10)
  assert.equal(u.melon, 9)
  assert.equal(u.prep.finished, 2)
})
test('接瓜盒扫杯保留首刀日期，过期余瓜归盒只扣一次', () => {
  const s = load()
  s.layout.加瓜 = '后台'
  tick(s, 4)
  const date = s.prep.catchDates[0]
  s.clean.hands[1] = true
  assert.match(act(s, '接瓜盒', 1), /洗手/)
  act(s, '接瓜盒', 0)
  act(s, '取杯', 0)
  assert.ok(s.hands[0].catchTray)
  s.clean.hands[1] = false
  act(s, '取杯', 1)
  act(s, 3, 1)
  act(s, 3, 0)
  assert.equal(s.slots[3].until, date)
  assert.equal(s.hands[0].count, 4)
  tick(s, fruitWindow)
  assert.match(act(s, '加瓜', 0), /过期/)
  act(s, '接瓜盒', 0)
  act(s, '接瓜盒', 0)
  act(s, '接瓜盒', 0)
  assert.equal(s.ledger.wasteFruit, 4)
  assert.equal(storedPortions(s), 0)
})
test('远端瓜台不从黄牌架隔空取料，普通盆空手带去装料，收工清接瓜盒', () => {
  const s = load()
  s.layout.加瓜 = '后台'
  tick(s, 4)
  act(s, '接瓜盒', 0)
  act(s, '加瓜', 0)
  act(s, '接瓜盒', 0)
  act(s, '瓜盆', 1)
  assert.equal(s.hands[1].count, 0)
  assert.equal(s.melon, 5)
  act(s, '加瓜', 1)
  assert.equal(s.hands[1].count, 5)
  assert.match(act(s, '瓜盆', 1), /倒回/)
  act(s, '加瓜', 1)
  act(s, '瓜盆', 1)
  s.prep.catchDates = [200, 200]
  s.prep.rinds = 0
  s.clean.board = 0
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.ledger.wasteFruit, 7)
  assert.deepEqual(s.prep.catchDates, [])
})

test('切配机牌面区分满盒、缺盒、十份库存、过期与小瓜进度', () => {
  const s = load()
  s.prep.board.mini = true
  assert.equal(boardReadout(s).text, '剖开中')
  tick(s, cycle)
  assert.equal(boardReadout(s).text, '去皮中')
  tick(s, cycle * 2)
  assert.equal(boardReadout(s).text, '已切 1/2')
  const home = s.layout.加瓜
  s.layout.加瓜 = '后台'
  s.prep.catchDates = Array(5).fill(50)
  assert.equal(boardReadout(s).text, '接瓜盒满')
  act(s, '接瓜盒', 1)
  assert.equal(boardReadout(s).text, '缺接瓜盒')
  s.melon = 5
  s.fruitDates = Array(5).fill(50)
  s.layout.加瓜 = home
  assert.equal(boardReadout(s).text, '果料满')
  s.time = s.prep.board.until
  assert.equal(boardReadout(s).text, '瓜已到期')
})
