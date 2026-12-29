import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { fresh, act, tick } from '../../src/shop.js'
import { crates } from '../../src/supply.js'

test('双人各搬一箱，最后一箱被抱走时不能重订，退箱不覆盖订单', () => {
  let s = room()
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  s.supply.stock = s.supply.consigned = 0
  s.money = 60
  use(0, '订三箱')
  use(1, '订瓜')
  tick(s, 18)
  use(0, '收货')
  use(1, '收货')
  assert.equal(crates(s.supply), 1)
  use(0, '取瓜')
  use(1, '取瓜')
  assert.equal(s.partner.hands[0].tool, '瓜箱')
  use(0, '收货')
  assert.equal(crates(s.supply), 0)
  use(1, '收货')
  use(0, '收货')
  assert.equal(crates(s.supply), 2)
  s = room(JSON.parse(JSON.stringify(s)))
  use(1, '收货')
  use(0, '收货')
  use(1, '收货')
  assert.equal(crates(s.supply), 1)
  assert.equal(s.money, 36)
  assert.equal(s.supply.received, 1)
})

test('旧档最后一箱在搭档手里时不能重复订购或赊瓜', () => {
  const s = room()
  s.supply = { stock: 0, consigned: 0, eta: 0, received: 0 }
  command(s, 1, { id: '收货', h: 0 })
  act(s, '订瓜', 0)
  assert.equal(s.money, 30)
  s.money = 0
  act(s, '取瓜', 0)
  assert.equal(s.money, 0)
  assert.equal(s.hands[0], null)
  command(s, 1, { id: '收货', h: 0 })
  assert.equal(crates(s.supply), 1)
})

test('三箱须付足全款，隔夜到齐', () => {
  const s = fresh()
  s.money = 23
  act(s, '订三箱', 0)
  assert.equal(crates(s.supply), 0)
  assert.equal(s.money, 23)
  s.money = 24
  act(s, '订三箱', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(crates(s.supply), 3)
  assert.equal(s.supply.eta, 0)
})
