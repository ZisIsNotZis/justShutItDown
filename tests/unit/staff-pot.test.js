import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { sportsMorning, startShift } from '../../tools/sim/simulate-sports.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { staffAlert } from '../../src/staff.js'
import { potNeed } from '../../src/staff-pot.js'
import { potInfo } from '../../src/drinks.js'
import { room, command } from '../../src/coop.js'

function shift() {
  const s = sportsMorning()
  for (const id of ['请备料员', '店员备瓜', '烧水机', '店员煮珠']) act(s, id, 0)
  startShift(s)
  return s
}
function until(s, done, max = 350) {
  for (let i = 0; i < max && !done(); i++) tick(s, 0.05)
  assert.ok(done(), JSON.stringify([s.time, s.prepper.task, s.kitchen.pot]))
}
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('手煮、提篮和拌糖中途各读一次，动作归小禾；沥水时不跑回瓜台', () => {
  let s = shift()
  until(s, () => s.kitchen.pot.stirs === 2)
  assert.equal(s.kitchen.pot.stroke.seat, 'prepper')
  assert.match(potInfo(s), /小禾搅拌/)
  s = reload(s)
  until(s, () => s.kitchen.pot.stage === 'straining', 500)
  const walked = s.prepper.walked
  s = reload(s)
  until(s, () => s.kitchen.pot.folds === 1)
  assert.equal(s.prepper.walked, walked)
  s = reload(s)
  tick(s, 5)
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.equal(s.kitchen.pot.left, 6)
  assert.equal(s.prepper.pots, 1)
  assert.equal(s.ledger.water, 2)
  assert.equal(s.dry.count, 2)
  assert.equal(s.ledger.flows.珍珠, -300)
})
test('到锅前撤单或玩家抢先开煮不重复扣水扣货，玩家先提篮仍完成拌糖', () => {
  for (const mode of ['撤单', '抢先']) {
    const s = shift()
    until(s, () => s.prepper.task === '开珍珠锅' && s.prepper.progress === 2)
    if (mode === '撤单') {
      s.book.queue = []
      tick(s, 5)
      assert.equal(s.dry.count, 4)
      assert.equal(s.kitchen.pot.stage, 'empty')
      continue
    }
    act(s, '珍珠锅', 1)
    until(s, () => s.kitchen.pot.stage === 'drain', 500)
    act(s, '珍珠锅', 1)
    tick(s, 5)
    assert.equal(s.kitchen.pot.stage, 'ready')
    assert.equal(s.kitchen.pot.stirs, 3)
    assert.equal(s.ledger.water, 2)
    assert.equal(s.prepper.pots, undefined)
    assert.deepEqual(s.prepper.hands, [null, null])
  }
})
test('只剩三份需求时只煮半锅，余珠仍够时不清锅，不碰远期预订', () => {
  const s = shift()
  const o = s.book.queue[0]
  o.items = o.items.slice(0, 3)
  o.left = o.qty = 3
  o.pickupAt = s.time + 240
  tick(s, 10)
  assert.equal(s.kitchen.pot.stage, 'empty')
  o.pickupAt = s.time + 30
  assert.equal(potNeed(s), 1)
  tick(s, 32)
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.equal(s.kitchen.pot.left, 3)
  assert.equal(s.prepper.potScoops, 3)
  assert.equal(s.prepper.outputs.reduce((n,r) => n + (r.tasks?.potScoops ?? 0),0), 3)
  assert.equal(s.ledger.water, 1)
  assert.equal(s.dry.count, 3)
})
test('两席共用锅，玩家占位时不能隔空搅；临时收回后手工补搅，重新派工提篮', () => {
  const s = room(shift())
  s.positions[1] = { x: 1.45, z: 2.4, yaw: Math.PI }
  tick(s, 6, s.positions, true)
  assert.equal(s.kitchen.pot.stage, 'empty')
  assert.match(staffAlert(s, s.prepper, 1), /你这边.*锅前/)
  command(s, 1, { id: '店员煮珠', h: 1 })
  assert.equal(s.prepper.potDuty, false)
  command(s, 1, { id: '珍珠锅', h: 0 })
  for (let i = 0; i < 3; i++) {
    tick(s, 0.3, s.positions, true)
    command(s, 1, { id: '珍珠锅', h: 0 })
  }
  assert.equal(s.kitchen.pot.stroke.seat, 1)
  command(s, 1, { id: '店员煮珠', h: 0 })
  s.positions[1].x = 3
  tick(s, 26, s.positions, true)
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.equal(s.kitchen.pot.stroke.seat, 'prepper')
})
test('眼前只有三份，另一桌远期珠单不能把这锅撑大，缺水时提醒但不偷开设备', () => {
  const s = shift()
  const o = s.book.queue[0]
  const far = { ...o, id: 98, pickupAt: s.time + 400 }
  o.items = o.items.slice(0, 3)
  o.left = o.qty = 3
  s.book.queue.push(far)
  assert.equal(potNeed(s), 1)
  act(s, '烧水机', 0)
  assert.match(staffAlert(s, s.prepper), /烧水机/)
  tick(s, 8)
  assert.equal(s.kitchen.pot.stage, 'empty')
  assert.equal(s.dry.count, 4)
  assert.equal(s.boiler.on, false)
})
test('到期才清理，保留仍可用的最后一份，清锅后按真实余量煮', () => {
  const s = shift()
  Object.assign(s.kitchen.pot, { stage: 'ready', end: s.time - 240, left: 1 })
  tick(s, 5)
  assert.equal(s.kitchen.pot.left, 1)
  assert.equal(s.ledger.wastePearls || 0, 0)
  tick(s, 31)
  assert.equal(s.ledger.wastePearls, 1)
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.equal(s.kitchen.pot.left, 6)
})
for (const milk of [false, true]) {
  test(
    '校庆百杯十锅六十份，对照手煮、委托、搅拌器和自动提篮 · ' +
      (milk ? '小禾兼收奶' : '玩家收奶'),
    () => {
      const start = festivalMorning()
      for (const id of ['请备料员', '店员备瓜', '店员干珠']) act(start, id, 0)
      if (milk) act(start, '店员收奶', 0)
      const runs = [0, 1, 2, 3].map((mode) => {
        const s = structuredClone(start)
        if (mode) act(s, '店员煮珠', 0)
        if (mode > 1) act(s, '珍珠搅拌器', 0)
        if (mode > 2) act(s, '珍珠提篮器', 0)
        assert.equal(!!s.stirrer, mode > 1)
        assert.equal(!!s.pearlLift, mode > 2)
        const r = runFestival(s, true, 1, false, 'manual', { physical: true })
        const day = s.history[0]
        assert.equal(s.served, 100)
        assert.equal(r.pots, 10)
        assert.equal(day.prepper.milkShelved, milk ? 10 : undefined)
        assert.equal(day.prepper.dryShelved, 20)
        assert.equal(day.prepper.pots, mode ? 10 : undefined)
        assert.equal(day.prepper.potScoops, mode ? 60 : undefined)
        assert.equal(day.flows.鲜奶进货, -5000)
        assert.equal(day.flows.订干珠, -2500)
        assert.equal(day.wastePearls || 0, 0)
        assert.equal(day.wasteMilk || 0, 0)
        return [r.work.actions, r.end, day.net]
      })
      assert.equal(runs[0][0] - runs[1][0], 79)
      assert.equal(new Set(runs.map((r) => r[2])).size, 1)
      console.log(milk ? '兼收奶' : '自己收奶', runs)
    },
  )
}
test('校庆开场二十杯纯茶，即使水料齐全也不提前煮最后几组的珍珠', () => {
  const s = festivalMorning()
  for (const id of ['请备料员', '店员备瓜', '店员煮珠', '烧水机', '订干珠'])
    act(s, id, 0)
  startShift(s)
  tick(s, 20)
  act(s, '收干珠', 0)
  act(s, '干珠架', 0)
  tick(s, 15)
  assert.equal(s.dry.count, 4)
  assert.equal(s.boiler.litres, 5)
  assert.equal(s.kitchen.pot.stage, 'empty')
  assert.equal(potNeed(s), 0)
})
