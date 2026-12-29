import { supplyIntent } from '../../src/supply-intent.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room, pourSignals } from '../../src/coop.js'
import { tick } from '../../src/shop.js'

function shift() {
  const s = room()
  s.positions[0].x = -3.9
  s.positions[1].x = -3.1
  const connection = pourSignals()
  const drag = (id, melonStep, melonPress = 1, h = 0) =>
    connection.run(s, 1, { id, melonStep, melonPress, h }, 0)
  const peer = (id, h = 0) => command(s, 0, { id, h })
  peer('取瓜')
  peer('洗瓜')
  tick(s, 2)
  return { s, drag, peer }
}

test('两人抢同一颗净瓜，落空的拖送和续刀都不能切到搭档的瓜', () => {
  const { s, drag, peer } = shift()
  peer('洗瓜')
  peer('切瓜')
  assert.match(drag('洗瓜', 'pick'), /不在原位/)
  assert.match(drag('切瓜', 'place'), /没接到/)
  assert.match(drag('切瓜', 'cut'), /换了/)
  assert.equal(s.prep.board.cuts, 0)
  assert.equal(s.prep.stroke, undefined)
})

test('伙伴报废并换瓜，未增加切完计数，旧刀仍被拦下', () => {
  const { s, drag, peer } = shift()
  drag('洗瓜', 'pick')
  drag('切瓜', 'place')
  drag('切瓜', 'cut')
  assert.equal(s.prep.board.cuts, 1)
  peer('取瓜')
  peer('洗瓜')
  tick(s, 2)
  peer('弃板瓜')
  peer('洗瓜', 1)
  peer('切瓜', 1)
  assert.equal(s.prep.finished, 0)
  assert.match(drag('切瓜', 'cut'), /换了/)
  assert.equal(s.prep.board.cuts, 0)
})

test('空筐没取到瓜不能捞走原有净瓜，错手和断线续发不能代放', () => {
  const { s, drag, peer } = shift()
  peer('取瓜')
  drag('取瓜', 'pick')
  assert.match(drag('洗瓜', 'place'), /没接到/)
  assert.ok(s.prep.sink)
  drag('洗瓜', 'pick', 2)
  assert.match(drag('切瓜', 'place', 2, 1), /没接到/)
  assert.match(
    pourSignals().run(
      s,
      1,
      { id: '切瓜', h: 0, melonStep: 'place', melonPress: 2 },
      0,
    ),
    /没接到/,
  )
  assert.equal(s.prep.board, null)
  assert.equal(s.partner.hands[0].washed, true)
  drag('切瓜', 'place', 2)
  assert.equal(s.prep.board.cuts, 0)
})

for (const seat of [0, 1]) {
  for (const occupied of [false, true]) {
    test(`席位 ${seat + 1} 取瓜回执前连续送洗，${occupied ? '搭档占槽仍须拒绝' : '按本次握持放入原空槽'}`, () => {
      const s = room()
      s.positions[seat].x = -3.85
      s.positions[1 - seat].x = -3.2
      const connection = pourSignals()
      const h = 1
      const supplyPass = supplyIntent(s, '洗瓜', h)
      const run = data => connection.run(s, seat, { h, melonPress: 1, ...data }, 0)
      run({ id: '取瓜', melonStep: 'pick' })
      const hands = (seat ? s.partner : s).hands
      const fruit = hands[h]
      assert.equal(fruit.tool, '整瓜')
      if (occupied) {
        for (const id of ['取瓜', '洗瓜']) command(s, 1 - seat, {id, h: 0})
        assert.ok(s.prep.sink)
      }
      const sink = s.prep.sink
      const result = run({ id: '洗瓜', melonStep: 'place', supplyPass })
      if (occupied) {
        assert.match(result, /重新确认/)
        assert.equal(hands[h], fruit)
        assert.equal(s.prep.sink, sink)
      } else {
        assert.equal(hands[h], null)
        assert.ok(s.prep.sink.remaining > 0)
      }
    })
  }
}
