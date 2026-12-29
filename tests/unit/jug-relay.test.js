import test from 'node:test'
import assert from 'node:assert/strict'
import { asSeat, room } from '../../src/coop.js'
import { act, tick } from '../../src/shop.js'
import { handoffs } from '../../src/handoff.js'
import { relayShop } from '../../tools/jug-relay.mjs'

test('双壶交接存档，半份茶继续到量，三杯奶只扣三份，接手人送洗', () => {
  let s = relayShop()
  const pass = handoffs(s, () => true)
  for (const h of [0, 1]) {
    const item = s.hands[h]
    assert.equal(pass.use(0, h), '')
    const offer = pass.view(1)
    assert.match(
      offer.name,
      h ? /定量奶壶 2 份/ : /分茶壶 1476 ml.*本份余 276 ml/,
    )
    assert.match(pass.use(1, 1 - h, offer.seq), /接到/)
    assert.equal(s.partner.hands[1 - h], item)
    assert.equal(s.hands[h], null)
    assert.match(pass.use(1, 1 - h, offer.seq), /取消/)
  }
  s = room(JSON.parse(JSON.stringify(s)))
  const use = (id, h) => asSeat(s, 1, () => act(s, id, h, 0.1))
  for (let i = 0; i < 15; i++) {
    tick(s, 0.1)
    use('分茶8', 1)
  }
  assert.ok(Math.abs(s.slots[8].tea - 300) < 1e-7)
  assert.ok(Math.abs(s.partner.hands[1].tea - 1200) < 1e-7)
  assert.equal(s.partner.hands[1].doseLeft, 0)
  assert.equal(s.slots[8].until, 300)
  assert.match(use('鲜奶', 0), /先送洗/)
  for (const i of [10, 11]) use(i, 0)
  for (const i of [9, 10, 11]) {
    assert.equal(s.slots[i].milk, 130)
    assert.equal(s.slots[i].until, 96)
  }
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.partner.hands[0].count, 0)
  use('清洗站', 0)
  assert.equal(s.ledger.wasteMilk, 0)
  tick(s, 5)
  use('清洗站', 1)
  assert.ok(Math.abs(s.ledger.teaLoss.jug - 1200) < 1e-7)
  assert.deepEqual(s.partner.hands, [null, null])
})

test('壶离手前继续出料、过期、后退或断线都撤回旧确认', () => {
  for (const h of [0, 1])
    for (const reason of ['倒', '过期', '后退', '断线']) {
      const s = relayShop()
      let active = true
      const p = handoffs(s, () => active)
      const item = s.hands[h]
      if (reason === '过期') item.until = s.time + 0.2
      p.use(0, h)
      const seq = p.view(1).seq
      if (reason === '倒') {
        act(s, h ? 10 : '分茶8', h, 0.1)
        assert.equal(p.view(1), null)
      }
      if (reason === '后退') s.positions[0].x -= 0.4
      if (reason === '断线') active = false
      tick(s, 0.4)
      assert.equal(p.view(1), null)
      assert.notEqual(p.use(1, 0, seq), '')
      assert.equal(s.hands[h], item)
      assert.equal(s.partner.hands[0], null)
      if (reason === '过期') assert.match(p.use(0, h), /送洗/)
    }
})

test('喷嘴和壶嘴收稳后再递，不能脏手接、贴身递或隔柜递', () => {
  const s = relayShop()
  const p = handoffs(s, () => true)
  act(s, 10, 1)
  act(s, '分茶8', 0, 0.1)
  assert.match(p.use(0, 1), /回到手里/)
  assert.match(p.use(0, 0), /收住茶流/)
  tick(s, 0.4)
  s.positions[0].x = -0.2
  assert.match(p.use(0, 0), /退半步/)
  s.positions[0].x = -0.65
  p.use(0, 0)
  s.partner.dirty[1] = true
  assert.match(p.use(1, 1, p.view(1).seq), /洗干净/)
  s.positions = [
    { x: 2.4, z: 2.59, yaw: -Math.PI * 0.75 },
    { x: 3.31, z: 3.3, yaw: Math.PI * 0.25 },
  ]
  assert.equal(p.view(1), null)
  assert.match(p.use(0, 0), /柜角挡壶/)
})
