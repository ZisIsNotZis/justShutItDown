import { finishPearls } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { act, restore, tick } from '../../src/shop.js'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
import { ladleTime, pearlWarning } from '../../src/drinks.js'
function ready(left = 3) {
  const s = room()
  s.time = 20
  s.kitchen.pot = { stage: 'ready', end: 12, left, stirs: 3 }
  return s
}
test('途中存档，搭档不能重复舀、洗掉或取走尚未落地的料', () => {
  let s = ready(1)
  command(s, 0, { id: '珍珠盒', h: 0 })
  tick(s, 0.2)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.kitchen.pot.left, 0)
  assert.equal(s.kitchen.tray.left, 0)
  for (const id of ['珍珠盒', '洗珍珠盒'])
    assert.match(command(s, 1, { id, h: 0 }), /正在/)
  s.positions[1].x = 0
  command(s, 1, { id: '取杯', h: 1 })
  command(s, 1, { id: '珍珠盒', h: 1 })
  assert.ok(!s.partner.hands[1].pearls)
  tick(s, 1)
  command(s, 1, { id: '珍珠盒', h: 1 })
  command(s, 1, { id: '珍珠盒', h: 1 })
  assert.equal(s.partner.hands[1].pearls, 1)
  assert.equal(s.partner.hands[1].until, 258)
  assert.equal(s.kitchen.tray.stage, 'dirty')
  assert.ok(tasks(s).includes('洗珍珠盒'))
  act(s, '清锅', 0)
  assert.equal(closingGuide(s)[0], '洗珍珠盒')
  act(s, '洗珍珠盒', 0)
  assert.equal(s.ledger.wastePearls || 0, 0)
})
test('舀起后到期仍须报废，分帧不延寿，洗盒只记一次', () => {
  for (const steps of [[1], [0.2, 0.3, 0.5]]) {
    const s = ready(1)
    s.time = 257.9
    act(s, '珍珠盒', 0)
    for (const dt of steps) tick(s, dt)
    assert.equal(s.kitchen.tray.stage, 'expired')
    act(s, '取杯', 1)
    act(s, '珍珠盒', 1)
    assert.ok(!s.hands[1].pearls)
    act(s, '洗珍珠盒', 0)
    act(s, '洗珍珠盒', 0)
    assert.equal(s.ledger.wastePearls, 1)
  }
})
test('满盒、脏手、满杯和新旧混装均不扣料，洗盒与清锅各自结算', () => {
  const s = ready(6)
  s.clean.hands[0] = true
  act(s, '珍珠盒', 0)
  assert.ok(!s.kitchen.tray)
  s.clean.hands[0] = false
  for (let i = 0; i < 4; i++) {
    act(s, '珍珠盒', 0)
    tick(s, ladleTime)
  }
  assert.equal(s.kitchen.pot.left, 3)
  assert.equal(s.kitchen.tray.left, 3)
  act(s, '取杯', 1)
  s.hands[1].tea = 480
  act(s, '珍珠盒', 1)
  assert.equal(s.kitchen.tray.left, 3)
  act(s, '清锅', 0)
  assert.equal(s.ledger.wastePearls, 3)
  s.boiler.on = true
  s.boiler.litres = 2
  act(s, '珍珠锅', 0)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    act(s, '珍珠锅', 0)
  }
  tick(s, 18)
  finishPearls(s)
  assert.match(act(s, '珍珠盒', 0), /两锅别混/)
  assert.equal(s.kitchen.pot.left, 6)
  act(s, '洗珍珠盒', 0)
  assert.equal(s.ledger.wastePearls, 6)
  act(s, '珍珠盒', 0)
  tick(s, 1)
  assert.equal(s.kitchen.tray.left, 1)
  assert.equal(s.kitchen.pot.left, 5)
})
test('分装占用发起席位的右手，读档后落盒释放，不会清掉搭档同侧杯子', () => {
  let s = ready()
  command(s, 1, { id: '珍珠盒', h: 1 })
  s.positions[1].x = 0
  assert.match(command(s, 1, { id: '取杯', h: 1 }), /正在分装/)
  assert.match(command(s, 1, { id: '加冰', h: 0, move: true }), /双手/)
  command(s, 0, { id: '取杯', h: 1 })
  command(s, 1, { id: '取杯', h: 0 })
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, ladleTime)
  assert.equal(s.partner.hands[1], null)
  assert.ok(s.hands[1] && s.partner.hands[0])
  assert.equal(s.kitchen.tray.left, 1)
  assert.equal(s.kitchen.pot.left, 2)
})
test('手持珍珠勺独占，拒绝封杯、脏杯、满杯，保留较早期限；空勺再取，送洗结算', () => {
  const s = ready()
  act(s, '珍珠锅', 0)
  command(s, 1, { id: '珍珠锅', h: 1 })
  assert.equal(s.partner.hands[1], null)
  act(s, '珍珠盒', 1)
  assert.ok(!s.kitchen.tray)
  assert.equal(s.kitchen.pot.left, 2)
  for (const bad of [
    { lid: true },
    { tea: 460 },
    { stale: true },
    { tainted: true },
    { until: s.time },
  ]) {
    s.slots[0] = { tea: 0, ...bad }
    act(s, 0, 0)
    assert.equal(s.hands[0].count, 1)
    assert.equal(s.slots[0].pearls, undefined)
  }
  s.slots[0] = { tea: 120, until: 120 }
  act(s, 0, 0)
  act(s, 0, 0)
  tick(s, 0.45)
  assert.equal(s.slots[0].pearls, 1)
  assert.equal(s.slots[0].until, 120)
  act(s, '珍珠锅', 0)
  act(s, '珍珠盒', 0)
  assert.equal(s.kitchen.tray.left, 1)
  act(s, '珍珠锅', 0)
  assert.equal(s.kitchen.pot.stage, 'dirty')
  tick(s, 239)
  assert.match(act(s, '珍珠盒', 0), /过期/)
  assert.ok(tasks(s).includes('珍珠勺送洗'))
  assert.equal(closingGuide(s)[0], '清洗站')
  act(s, '清洗站', 0)
  assert.equal(s.ledger.wastePearls, 1)
  assert.equal(s.hands[0], null)
})
function startDrop() {
  const s = ready()
  s.slots[1] = { tea: 300 }
  command(s, 1, { id: '珍珠锅', h: 1 })
  command(s, 1, { id: 1, h: 1 })
  assert.ok(s.partner.hands[1].drop)
  return s
}
test('翻勺前取杯保留整勺，途中不能洗勺，翻勺后杯子移走则原垫报废一份', () => {
  for (const late of [false, true]) {
    let s = startDrop()
    tick(s, late ? 0.25 : 0.15)
    assert.match(command(s, 1, { id: '清洗站', h: 1 }), /等勺/)
    act(s, 1, 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 0.6)
    assert.equal(s.partner.hands[1].count, late ? 0 : 1)
    assert.equal(s.partner.hands[1].drop, undefined)
    assert.equal(s.hands[0].pearls, undefined)
    assert.equal(s.ledger.wastePearls || 0, late ? 1 : 0)
    if (late) assert.deepEqual(s.ledger.pearlLoss, { missed: 1 })
    assert.equal(s.pearlCue?.missed, late ? true : undefined)
    assert.equal(s.pearlCue?.seq, late ? 1 : undefined)
    if (late) {
      assert.equal(s.clean.pearls[1], 1)
      assert.ok(tasks(s).some((t) => t.includes('杯垫')))
      act(s, '抹布', 1)
      act(s, 0, 1)
      assert.equal(s.clean.pearls[1], 1)
      act(s, 1, 1)
      assert.equal(s.clean.pearls[1], undefined)
      assert.equal(s.clean.cloth, 1)
    }
  }
})
test('空中换杯由实际接料杯承接，未增加勺数，新杯原期限不变', () => {
  const s = startDrop()
  tick(s, 0.27)
  act(s, 1, 0)
  s.hands[1] = { tea: 200, until: 60 }
  act(s, 1, 1)
  tick(s, 1)
  assert.equal(s.slots[1].pearls, 1)
  assert.equal(s.slots[1].until, 60)
  assert.equal(s.hands[0].pearls, undefined)
  assert.equal(s.kitchen.pot.left, 2)
  assert.equal(s.partner.hands[1].count, 0)
})
test('茶阀在落料过程中继续注茶，分帧与长步在满杯边界一致', () => {
  for (const tea of [420, 425, 445]) {
    for (const hz of [1, 30, 144]) {
      const s = startDrop()
      s.slots[1].tea = tea
      s.tea = 500
      s.open = true
      for (let j = 0; j < hz; j++) tick(s, 1 / hz)
      assert.equal(s.slots[1].pearls || 0, tea === 420 ? 1 : 0)
      assert.equal(s.ledger.wastePearls || 0, tea === 425 ? 1 : 0)
      assert.equal(s.partner.hands[1].count, tea === 445 ? 1 : 0)
      assert.ok(Math.abs(s.slots[1].tea + s.spill - tea - 80) < 1e-6)
    }
  }
})
import { cup } from '../../src/prep.js'
function packed() {
  const s = ready()
  for (let i = 0; i < 3; i++) {
    act(s, '珍珠盒', 0)
    tick(s, 0.43)
    s.slots[i] = cup()
  }
  return s
}
test('端盒与勺同时离架，搭档不能隔空取洗，撤杯不重复扣料', () => {
  let s = packed()
  s.clean.hands[1] = true
  act(s, '端珠盒', 0)
  assert.equal(s.hands[0], null)
  s.clean.hands[1] = false
  act(s, '端珠盒', 0)
  assert.ok(tasks(s).includes('端回珍珠盒'))
  for (const id of ['端珠盒', '洗珍珠盒', '珍珠盒'])
    assert.match(command(s, 1, { id, h: 1 }), /端走/)
  s.slots[0].tea = 490
  act(s, 0, 0)
  assert.equal(s.kitchen.tray.left, 3)
  act(s, 1, 0)
  assert.match(act(s, '端珠盒', 0), /落稳/)
  s.slots[1] = null
  tick(s, 0.5)
  assert.equal(s.hands[1].count, 1)
  act(s, 2, 0)
  tick(s, 0.3)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.3)
  assert.equal(s.slots[2].pearls, 1)
  assert.equal(s.slots[2].until, 258)
  assert.equal(s.kitchen.tray.left, 2)
  act(s, '端珠盒', 0)
  act(s, '清洗站', 1)
  act(s, '洗珍珠盒', 0)
  assert.equal(s.ledger.wastePearls, 2)
})
test('右手端盒，翻勺后撤杯洒落，剩余两勺过期归架清掉', () => {
  const s = packed()
  act(s, '端珠盒', 1)
  act(s, 0, 1)
  tick(s, 0.43)
  s.slots[0] = null
  tick(s, 0.3)
  assert.equal(s.clean.pearls[0], 1)
  s.time = 258
  tick(s, 0.1)
  act(s, 2, 1)
  assert.equal(s.kitchen.tray.left, 2)
  act(s, '端珠盒', 1)
  act(s, '清洗站', 0)
  act(s, '洗珍珠盒', 1)
  assert.equal(s.ledger.wastePearls, 3)
})

test('双手接珠，手中杯到落珠后才能松开，双份逐勺保留早期限', () => {
  for (const h of [0, 1]) {
    const s = ready()
    act(s, '珍珠锅', h)
    act(s, '取杯', 1 - h)
    const cup = s.hands[1 - h]
    cup.until = 120
    for (let n = 1; n <= 2; n++) {
      if (n === 2) act(s, '珍珠锅', h)
      act(s, '手中落珠', h)
      assert.match(act(s, 1, 1 - h), /落稳/)
      tick(s, 0.3)
      assert.equal(s.hands[h].count, 0)
      assert.equal(cup.pearls ?? 0, n - 1)
      assert.match(act(s, '清洗站', h), /落稳/)
      assert.match(act(s, '封杯', 1 - h), /落稳/)
      tick(s, 0.12)
      assert.equal(cup.pearls, n)
      assert.equal(cup.until, 120)
    }
    assert.equal(s.kitchen.pot.left, 1)
    assert.equal(s.slots[1], null)
  }
})
test('联机右勺落左杯，读档后只进搭档杯，店主照常取放', () => {
  let s = ready()
  s.positions[1].x = 0
  for (const [id, h] of [
    ['珍珠锅', 1],
    ['取杯', 0],
    ['手中落珠', 1],
  ])
    command(s, 1, { id, h })
  tick(s, 0.27)
  act(s, '取杯', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.5)
  assert.equal(s.partner.hands[0].pearls, 1)
  assert.equal(s.partner.hands[0].until, 258)
  assert.equal(s.hands[0].pearls, undefined)
  assert.equal(s.partner.hands[1].count, 0)
  assert.equal(s.partner.hands[1].drop, undefined)
})
test('接杯手脏、杯满、已封或落珠前到期，原勺不动', () => {
  const s = ready()
  act(s, '珍珠锅', 1)
  for (const c of [
    { tea: 456 },
    { lid: true },
    { until: 20.4 },
    { tainted: true },
    { tool: '抹布' },
  ]) {
    s.hands[0] = { tea: 0, ...c }
    act(s, '手中落珠', 1)
    assert.equal(s.hands[1].drop, undefined)
  }
  s.hands[0] = { tea: 0 }
  s.clean.hands[0] = true
  assert.match(act(s, '手中落珠', 1), /洗净/)
  assert.equal(s.hands[1].count, 1)
})

test('洗前只推荐能接下的余珠，跨档后洗锅洗盒不重复入账', () => {
  const s = ready(5)
  assert.match(pearlWarning(s, '清锅'), /可移 3 勺/)
  act(s, '珍珠锅', 0)
  assert.match(pearlWarning(s, '清洗站'), /可先点珍珠盒/)
  act(s, '珍珠盒', 0)
  act(s, '清洗站', 0)
  const u = restore(JSON.parse(JSON.stringify(s)))
  assert.match(pearlWarning(u, '清锅'), /弃 4 勺.*可移 2 勺/)
  u.kitchen.tray.end--
  assert.doesNotMatch(pearlWarning(u, '清锅'), /可移/)
  assert.match(pearlWarning(u, '洗珍珠盒'), /弃 1 勺/)
  for (const id of ['清锅', '洗珍珠盒', '清锅', '洗珍珠盒']) act(u, id, 0)
  assert.deepEqual(u.ledger.pearlLoss, { pot: 4, tray: 1 })
  assert.equal(u.ledger.wastePearls, 5)
})
