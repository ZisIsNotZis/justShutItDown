import { finishPearls } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { heatWater } from '../../src/simulate-prep.js'
import { ladleTime } from '../../src/drinks.js'

test('一升水能开半锅，缺水不扣费，漏搅三份结团，清锅才可改量', () => {
  const s = fresh()
  heatWater(s, 1)
  act(s, '珍珠锅', 0)
  assert.equal(s.kitchen.pot.stage, 'empty')
  assert.equal(s.money, 30)
  act(s, '珍珠份量', 0)
  act(s, '珍珠锅', 0)
  assert.equal(s.ledger.water, 1)
  assert.equal(s.money, 28.5)
  assert.match(act(s, '珍珠份量', 0), /先清锅/)
  tick(s, 18)
  assert.equal(s.kitchen.pot.stage, 'clumped')
  act(s, '清锅', 0)
  assert.equal(s.ledger.wastePearls, 3)
  act(s, '珍珠份量', 0)
  act(s, '珍珠锅', 0)
  assert.equal(s.kitchen.pot.left, 6)
  assert.equal(s.ledger.flows.珍珠, -450)
})
test('两席重复购机只付一次，机器按时间搅拌，读档与整步一致，次晨保留设置', () => {
  let s = room()
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  assert.match(use(0, '珍珠搅拌器'), /还差/)
  s.money = 60
  for (const seat of [0, 1]) use(seat, '珍珠搅拌器')
  assert.equal(s.ledger.flows.设备, -4600)
  heatWater(s, 1)
  use(1, '珍珠份量')
  use(0, '珍珠锅')
  for (let i = 0; i < 4; i++) use(1, '珍珠锅')
  assert.equal(s.kitchen.pot.stirs, 0)
  const t = structuredClone(s)
  tick(t, 18)
  tick(s, 1.25)
  assert.equal(s.kitchen.pot.stirs, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 16.75)
  assert.deepEqual(t.kitchen.pot, s.kitchen.pot)
  assert.equal(s.kitchen.pot.stage, 'drain')
  use(1, '珍珠锅')
  assert.equal(s.kitchen.pot.stage, 'straining')
  tick(s, 1.68)
  assert.equal(s.kitchen.pot.stage, 'ready')
  use(0, '清锅')
  use(0, '烧水机')
  use(0, '打烊')
  use(0, '次日')
  assert.equal(s.day, 2)
  assert.ok(s.stirrer && s.halfPot)
})
test('半锅全移入盒，整锅续煮时搭档取两勺旧料，期限独立，报废对账', () => {
  const s = room()
  s.money = 100
  heatWater(s, 1)
  for (const id of ['珍珠搅拌器', '珍珠份量', '珍珠锅']) act(s, id, 0)
  tick(s, 18)
  finishPearls(s)
  for (let i = 0; i < 3; i++) {
    act(s, '珍珠盒', 0)
    tick(s, ladleTime + 0.01)
  }
  assert.equal(s.kitchen.tray.left, 3)
  for (const id of ['清锅', '珍珠份量', '珍珠锅']) act(s, id, 0)
  s.positions[1].x = 0
  for (const id of ['取杯', '珍珠盒', '珍珠盒']) command(s, 1, { id, h: 0 })
  assert.equal(s.partner.hands[0].pearls, 2)
  assert.equal(s.partner.hands[0].until, 260)
  tick(s, 18)
  finishPearls(s)
  assert.equal(s.kitchen.pot.left, 6)
  assert.equal(s.kitchen.tray.left, 1)
  assert.equal(s.ledger.water, 3)
  act(s, '清锅', 0)
  act(s, '洗珍珠盒', 0)
  assert.equal(s.ledger.wastePearls, 7)
})

test('提篮离手，跨席拌糖需两次独立动作，重发不取勺，沥水不续期', () => {
  let s = room()
  heatWater(s, 2)
  const use = (seat, id = '珍珠锅') => command(s, seat, { id, h: 0 })
  use(0)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    use(0)
  }
  tick(s, 17.25)
  const end = s.kitchen.pot.end
  use(1)
  tick(s, 0.62)
  s.positions[1].x = 0
  use(1, '取杯')
  use(1)
  assert.equal(s.partner.hands[0].pearls, undefined)
  assert.equal(s.kitchen.pot.left, 6)
  s = room(JSON.parse(JSON.stringify(s)))
  tick(s, 1.18)
  assert.equal(s.kitchen.pot.stage, 'coating')
  use(0, '珍珠拌糖')
  use(1, 3)
  use(1, '珍珠拌糖')
  assert.equal(s.kitchen.pot.folds, 1)
  tick(s, 0.24)
  use(1, '珍珠拌糖')
  use(0, '珍珠拌糖')
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.equal(s.hands[0], null)
  use(1, 3)
  use(1)
  assert.equal(s.partner.hands[0].until, end + 246)
  assert.equal(s.kitchen.pot.left, 5)
})
test('临期提篮不延寿，清锅取消未完成的自动拌糖', () => {
  for (const cancel of [true, false]) {
    const s = fresh()
    s.stirrer = true
    heatWater(s, 2)
    act(s, '珍珠锅', 0)
    tick(s, cancel ? 18 : 257)
    act(s, '珍珠锅', 0)
    if (cancel) {
      tick(s, 2.05)
      assert.equal(s.kitchen.pot.folds, 1)
      act(s, '清锅', 0)
    }
    tick(s, 4)
    assert.equal(s.kitchen.pot.stage, cancel ? 'empty' : 'expired')
    if (!cancel) act(s, '清锅', 0)
    assert.equal(s.ledger.wastePearls, 6)
  }
})
