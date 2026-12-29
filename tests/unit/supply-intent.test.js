import test from 'node:test'
import assert from 'node:assert/strict'
import { asSeat, command, room } from '../../src/coop.js'
import { supplyIntent } from '../../src/supply-intent.js'
import { act, tick } from '../../src/shop.js'

function capture(s, seat, id, h = 0) {
  const supplyPass = asSeat(s, seat, () => supplyIntent(s, id, h))
  assert.ok(supplyPass)
  return () => command(s, seat, { id, h, supplyPass })
}
function stale(s, click, reason = /重新确认收发货/) {
  const before = structuredClone(s)
  assert.match(click(), reason)
  assert.deepEqual(s, before)
}

test('两席同撤最后一批过期奶，第二次不变成赊购，重新确认才记款', () => {
  const s = room()
  s.money = 3
  s.dairy.shelf.forEach((c) => (c.through = s.day - 1))
  const a = capture(s, 0, '奶架')
  const b = capture(s, 1, '奶架')
  assert.match(a(), /撤下到期奶/)
  stale(s, b, /没有赊购 ¥14 的奶/)
  assert.equal(s.money, 3)
  assert.match(capture(s, 1, '奶架')(), /赊购/)
  assert.equal(s.money, -11)
})

test('前筐只剩一颗，另一席旧点击不向邻店赊瓜', () => {
  const s = room()
  Object.assign(s.supply, {
    stock: 1,
    consigned: 0,
    stockLots: [{ through: 2 }],
  })
  s.money = 5
  const b = capture(s, 1, '取瓜')
  capture(s, 0, '取瓜')()
  assert.equal(s.hands[0].tool, '整瓜')
  stale(s, b, /没有赊购 ¥6 的瓜/)
  assert.equal(s.money, 5)
  assert.match(capture(s, 1, '取瓜')(), /赊瓜/)
})

test('同批两盒奶可同时提走，同一只手迟到的点击不再退回，换日期则重新核对', () => {
  for (const day of [2, 3]) {
    const s = room()
    s.dairy.dock = [{ through: 2 }, { through: day }]
    const a = capture(s, 0, '收奶')
    const b = capture(s, 1, '收奶', 1)
    a()
    assert.equal(s.hands[0].through, 2)
    stale(s, a)
    if (day === 3) stale(s, b)
    else {
      b()
      assert.equal(s.partner.hands[1].through, 2)
      assert.equal(s.dairy.dock.length, 0)
    }
  }
})

test('过期筐两人同退，迟到指令不扣第二筐的钱', () => {
  const s = room()
  act(s, '上架lemon', 0)
  act(s, '收柠檬', 0)
  tick(s, 25)
  s.citrusStock.through = 0
  s.positions[0].x = -3.7
  s.positions[1].x = -2.7
  const b = capture(s, 1, '收柠檬')
  assert.match(capture(s, 0, '收柠檬')(), /过期/)
  stale(s, b, /没有再订 ¥2 的柠檬/)
  assert.equal(s.ledger.wasteLemon, 4)
  assert.equal(s.ledger.flows.整筐柠檬, -200)
})

test('双手从同批拿两颗瓜，退架与重新取瓜要各自确认', () => {
  const s = room()
  const left = capture(s, 0, '取瓜')
  const right = capture(s, 0, '取瓜', 1)
  left()
  right()
  assert.ok(s.hands.every((c) => c?.tool === '整瓜'))
  assert.equal(s.ledger.flows.整瓜, -1000)
  stale(s, left)
  const giveBack = capture(s, 0, '取瓜')
  giveBack()
  assert.equal(s.supply.stock, 1)
  stale(s, giveBack)
})

test('收茶、收干珠的提货请求迟到不把原盒退回去', () => {
  for (const id of ['收茶', '收干珠']) {
    const s = room()
    s.positions[0].x = -1.45
    if (id === '收茶') s.leaves.eta = 0
    else Object.assign(s.dry, { eta: 0, dock: 3 })
    const take = capture(s, 0, id)
    const reply = take()
    assert.ok(s.hands[0], reply)
    stale(s, take)
    capture(s, 0, id)()
    assert.equal(s.hands[0], null)
  }
})

test('瓜箱提起后重复点击不退箱，入筐后的旧点击不拿走一颗瓜', () => {
  const s = room()
  s.positions[0] = { x: -3.72, z: 2, yaw: Math.PI }
  Object.assign(s.supply, { stock: 0, eta: 0, crates: 2, dockThrough: 3 })
  const lift = capture(s, 0, '收货')
  assert.match(lift(), /双手搬运/)
  stale(s, lift)
  const unload = capture(s, 0, '取瓜')
  assert.match(unload(), /两颗入筐/)
  stale(s, unload)
  assert.equal(s.supply.stock, 2)
})

test('柠檬上架前的收货点击不会在菜单打开后变成下单', () => {
  const s = room()
  s.positions[0].x = -3.7
  const click = capture(s, 0, '收柠檬')
  asSeat(s, 1, () => act(s, '上架lemon', 0))
  stale(s, click, /没有再订 ¥2 的柠檬/)
  assert.equal(s.ledger.flows.整筐柠檬, undefined)
  capture(s, 0, '收柠檬')()
  assert.equal(s.ledger.flows.整筐柠檬, -200)
})
