import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { shortageReport } from '../../src/rack.js'
import { earnLemon } from '../../tools/sim/simulate-lemon.mjs'
import { chopInterval, closingFruit, washSeconds } from '../../src/melon.js'
import { fruitFlight } from '../../src/cut-motion.js'
import { miniLead } from '../../src/melon-lots.js'
import { tasks } from '../../src/hygiene.js'

const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function board(machine = false) {
  let s = fresh()
  s.money = 100
  if (machine) act(s, '切配机', 1)
  act(s, '订小瓜', 0)
  tick(s, miniLead)
  act(s, '取小瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, washSeconds)
  s = reload(s)
  act(s, '洗瓜', 1)
  act(s, '切瓜', 1)
  assert.equal(closingFruit(s), 2)
  return s
}
test('读档和双席共用黄篮，拿走的是同一颗，不会自动续订', () => {
  const s = room()
  s.money = 2.49
  act(s, '订小瓜', 0)
  assert.equal(s.supply.mini, undefined)
  s.money = 2.5
  for (const seat of [0, 1]) {
    s.positions[seat].x = -3.7
    command(s, seat, { id: '订小瓜', h: 0 })
  }
  assert.equal(s.money, 0)
  tick(s, miniLead)
  s.positions[0].x = 1
  assert.match(command(s, 0, { id: '取小瓜', h: 0 }), /走近/)
  for (const seat of [1, 0]) {
    s.positions[seat].x = -3.08
    command(s, seat, { id: '取小瓜', h: 0 })
  }
  assert.ok(s.partner.hands[0]?.mini)
  assert.equal(s.hands[0], null)
  assert.equal(s.ledger.flows.订小瓜, -250)
  assert.equal(s.supply.mini, undefined)
})
test('小瓜上板四刀，切一份停手弃板只报废另一份', () => {
  const s = board()
  for (let i = 0; i < 3; i++) {
    tick(s, chopInterval)
    act(s, '切瓜', 1)
  }
  assert.equal(s.melon, 1)
  assert.equal(fruitFlight(s).mini, true)
  assert.equal(closingFruit(s), 2)
  act(s, '弃板瓜', 0)
  assert.equal(s.ledger.wasteFruit, 1)
  assert.equal(closingFruit(s), 1)
})
test('切配机换小瓜，第一刀起算，读档后两份进接瓜盒', () => {
  let s = board(true)
  s.layout.加瓜 = '后台'
  tick(s, 0.5)
  const until = s.prep.board.until
  s = reload(s)
  tick(s, 1)
  assert.deepEqual(s.prep.catchDates, [until, until])
  assert.equal(s.prep.cutter.finished, 1)
  assert.equal(s.prep.rinds, 1)
  assert.equal(s.prep.board, null)
})
test('前后架与配送按实际份数算缺口，最后一两份可以单订', () => {
  const s = fresh()
  const row = (fruit) =>
    shortageReport(s, { cups: fruit, fruit, tea: 0, milk: 0 }).rows[2]
  assert.equal(row(12).orderCents, 250)
  assert.equal(row(13).orderCents, 800)
  act(s, '订小瓜', 1)
  assert.equal(row(12).gap, 0)
  tick(s, 12)
  act(s, '取小瓜', 1)
  assert.equal(row(12).gap, 2)
  act(s, '存瓜', 1)
  assert.equal(row(12).shelf, 12)
  act(s, '取瓜', 0)
  act(s, '存瓜', 1)
  act(s, '取瓜', 1)
  assert.equal(row(12).shelf, 7)
  assert.equal(s.supply.stockLots[0].mini, true)
  act(s, '取瓜', 1)
  assert.ok(s.hands[1].mini)
  assert.equal(s.ledger.flows.整瓜, -500)
})
test('隔日送到后门，过期要清掉，不能当五份算', () => {
  let s = fresh()
  act(s, '订小瓜', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.supply.mini.through, 5)
  s = reload(s)
  s.day = 6
  assert.ok(tasks(s).includes('清掉过期整瓜'))
  assert.equal(closingGuide(s)[0], '取小瓜')
  act(s, '取小瓜', 0)
  assert.match(act(s, '洗瓜', 0), /过期/)
  act(s, '厨余桶', 0)
  assert.equal(s.ledger.wasteFruit, 2)
})
test('小禾走到黄篮拿货，洗切后只出两份，不动寄售瓜', () => {
  const s = fresh()
  s.money = 100
  act(s, '订小瓜', 0)
  tick(s, 12)
  for (const id of ['接单开关', '接单开关', '请备料员']) act(s, id, 0)
  act(s, '店员备瓜', 1)
  for (let i = 0; i < 180; i++) tick(s, 0.1)
  assert.equal(s.melon, 2)
  assert.equal(s.supply.stock, 2)
  assert.ok(s.prepper.walked > 2)
})
test('四班同样八杯，次日清掉过期寄售瓜后再比较总损耗', () => {
  const runs = [0, 1, 2].map((max) => {
    const s = earnLemon(5, 1, 'melonLemon', max)
    const waste = s.history.reduce((n, d) => n + d.wasteFruit, 0)
    if (s.supply.stock) {
      act(s, '取瓜', 0)
      act(s, '厨余桶', 0)
    }
    return [s.money, waste, waste + s.ledger.wasteFruit]
  })
  assert.deepEqual(runs, [
    [54.63, 12, 12],
    [57.63, 6, 6],
    [60.13, 3, 8],
  ])
})
