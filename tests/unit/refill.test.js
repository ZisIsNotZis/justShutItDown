import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command, asSeat } from '../../src/coop.js'
import { act, fresh, restore } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { line } from '../../tools/sim/simulate-line.mjs'
function equip(s, hand = 0) {
  prepareFive(s)
  act(s, '五连杯', hand)
  act(s, '瓜盆', 1 - hand)
}
test('补位按剩余份数用料，左右手互换，重放和存档不吞料', () => {
  for (const h of [0, 1]) {
    let s = fresh()
    equip(s, h)
    const expiry = s.hands[1 - h].dates[0]
    for (let i = 3; i <= 7; i++) {
      assert.equal(act(s, '补位' + i, h), '鲜瓜一份')
      s = restore(JSON.parse(JSON.stringify(s)))
      act(s, '补位' + i, h)
      assert.equal(s.slots[i].until, expiry)
      assert.equal(s.hands[1 - h].count, 7 - i)
    }
    assert.equal(s.hands[h], null)
  }
})
test('双人交叉操作，旧指令不碰新放的茶，远处和设备占用不能补', () => {
  const s = room()
  asSeat(s, 1, () => equip(s, 1))
  const go = () => command(s, 1, { id: '补位3', h: 1 })
  assert.match(go(), /太远/)
  s.positions[1].x = -2
  act(s, '取杯', 0)
  s.hands[0].tea = 380
  act(s, 3, 0)
  assert.match(go(), /腾空/)
  assert.equal(s.slots[3].fruit, false)
  act(s, 3, 0)
  s.press = { stage: 'strike', index: 3 }
  assert.match(go(), /松开/)
  s.press = null
  s.partner.dirty[0] = true
  assert.match(go(), /洗净/)
  s.partner.dirty[0] = false
  s.partner.hands[0].dates[0] = s.time
  assert.match(go(), /到期/)
  assert.equal(s.slots[3], null)
  assert.equal(s.partner.hands[1].count, 5)
})
test('十六组百杯动线从第六天冷机到打烊，计入行走、缺料和清场', () => {
  for (const stand of [1.54, 1.72])
    for (const pair of [true, false])
      for (const refill of [true, false]) {
        const results = [false, true].map((rolling) => {
          const { s, ...stats } = line({ stand, pair, refill, rolling })
          const d = s.history[0]
          assert.equal(d.day, 6)
          assert.equal(d.cups, 100)
          assert.equal(d.staffPacked, 100)
          assert.equal(d.water, 30)
          assert.equal(d.flows.售茶, 70000)
          assert.equal(d.flows.打包袋, -625)
          assert.equal(
            d.missed + d.errors + d.spilled + d.wasteFruit + d.wasteTea,
            0,
          )
          assert.deepEqual(d.trash, { bags: 5, peels: 20, tea: 10 })
          assert.equal(s.press.count, 400)
          assert.equal(s.supply.received, 10) // 前一晚订下首箱，营业中再补九箱
          assert.match(d.quote, /一百杯/)
          assert.ok(d.closed < 1680)
          const resumed = restore(JSON.parse(JSON.stringify(s)))
          act(resumed, '次日', 0)
          assert.equal(resumed.day, 7)
          assert.equal(resumed.history[0].cups, 100)
          return stats
        })
        console.log(
          stand,
          pair,
          refill,
          results.map((r) =>
            [r.seconds, r.waited, r.walked, r.staffMetres, r.blocked].map((v) =>
              v.toFixed(1),
            ),
          ),
        )
        assert.ok(results[1].seconds < results[0].seconds)
      }
})
