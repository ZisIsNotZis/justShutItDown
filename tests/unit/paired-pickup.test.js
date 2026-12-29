import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { startShift, reload } from '../../tools/sim/simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { pairedPickup } from '../../src/paired-pickup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { recipe } from '../../src/drinks.js'
let strikeMorning
function setup(offset = 0, strike = false) {
  if (strike && !strikeMorning) {
    strikeMorning = runFestival().s
    act(strikeMorning, '次日', 0)
    act(strikeMorning, '接校庆', 0)
  }
  const s = strike ? structuredClone(strikeMorning) : festivalMorning()
  for (const id of ['撑袋架', '整摞袋', '撑袋架', '定量阀', '订奶', '订干珠'])
    act(s, id, 0)
  startShift(s)
  s.tea = 3000
  s.teaDate = 300
  s.printer.roll = s.printer.roll.slice(offset)
  tick(s, 15)
  s.ice.bin = 12
  s.kitchen.milk = 780
  s.kitchen.milkUntil = 300
  s.kitchen.pot = { stage: 'ready', left: 6, end: 1 }
  s.syrup.left = 20
  act(s, '五连杯', 0)
  act(s, '标签机', 1)
  for (let i = 8; i <= 12; i++) {
    act(s, i, 0)
    act(s, i, 1)
  }
  act(s, 8, 0)
  s.hands[0].tea = recipe(s.hands[0].label).tea
  s.hands[0].until = 300
  return s
}
const pair = (s) => pairedPickup(s, s.book.queue[0], '甲位', 'right')
for (const event of ['校庆', '撤场班组'])
  for (const offset of [0, 20, 40, 60, 80])
    test(event + '同袋 ' + (offset + 1), () => {
      let s = setup(offset, event === '撤场班组')
      assert.equal(s.book.queue[0].event, event)
      assert.equal(pair(s)?.[0], 9)
      for (let i = 0; i < 32 && s.bays.甲位?.cups.length !== 2; i++) {
        const [id, t] = guide(s, undefined, [], false, true, 'right')
        if (s.open) tick(s, 5)
        else if (t.includes('按住 Q 和 E')) {
          for (let j = 0; j < 4; j++) {
            act(s, '摇匀', 0)
            act(s, '摇匀', 1)
            tick(s, 0.25)
          }
        } else act(s, id, t.startsWith('右键') ? 1 : 0)
        if (s.open || s.hands.every(Boolean) || s.bays.甲位) s = reload(s)
      }
      assert.deepEqual(
        s.bays.甲位?.cups.map((c) => c.label.n),
        [offset + 1, offset + 2],
      )
      assert.equal(s.opener.left, 9)
    })
test('校庆只剩一格、缺料、临期或标签作废时不凑双杯', () => {
  for (const change of [
    (s) => (s.bays.甲位 = { cups: [{}, {}, {}] }),
    (s) => (s.opener.left = 0),
    (s) => (s.auto = false),
    (s) => (s.clean.sensorSmear = true),
    (s) => (s.tea = 0),
    (s) => (s.hands[0].until = s.time + 10),
    (s) => (s.book.queue[0].due = s.time + 10),
    (s) => (s.hands[0].label.void = true),
    (s) => s.slots.slice(9, 13).forEach((c) => (c.label.void = true)),
    (s) => (s.kitchen.milk = 130),
    (s) => (s.ice.bin = 1),
    (s) => (s.kitchen.pot.left = 2),
  ]) {
    const s = setup(80)
    assert.ok(pair(s))
    change(s)
    assert.equal(pair(s), undefined, String(change))
  }
})
test('右手取杯后按实际库存和票号重新判断', () => {
  const s = setup()
  act(s, 9, 1)
  assert.equal(pair(s)[0], 1)
  s.tea = 0
  assert.equal(pair(s), undefined)
  s.tea = 3000
  s.hands[1].label.void = true
  assert.equal(pair(s), undefined)
})
