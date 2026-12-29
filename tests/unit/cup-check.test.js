import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cup } from '../../src/prep.js'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cupCheck, tapCheck } from '../../src/cup-check.js'
import { quickReference } from '../../src/handbook.js'

function setup() {
  const s = fresh()
  s.tea = 1200
  s.teaDate = 360
  s.slots[1] = {
    ...cup(),
    fruit: true,
    hits: 4,
    until: 99,
    label: { id: 1, n: 1, qty: 1, drink: 'melon', ice: true },
  }
  s.hands[1] = {
    ...cup(),
    label: {
      id: 2,
      n: 1,
      qty: 1,
      drink: 'boba',
      extraPearls: true,
      sugar: 1,
      ice: false,
    },
  }
  return s
}
test('阀下签优先，接茶量与含料刻度分别核对，翻页不改变生产状态', () => {
  const s = setup()
  assert.match(quickReference(s, null)[0].check, /珍珠 0\/2 勺.*糖 0\/1 泵/)
  assert.equal(quickReference(s, '茶阀')[0].key, 'melon')
  assert.match(quickReference(s, '茶阀')[0].detail, /关阀 → 加冰 1 份 → 封杯/)
  assert.match(
    quickReference(s, null)[0].detail,
    /接茶到 180 ml → 加糖 1 泵 → 去冰，不加冰/,
  )
  act(s, '茶阀', 0)
  assert.doesNotMatch(tapCheck(s, null), /ml/)
  tick(s, 3.625)
  assert.match(tapCheck(s, '茶阀'), /290.*立即点红阀/)
  tick(s, 0.125)
  const snapshot = structuredClone(s)
  assert.match(
    quickReference(s, '茶阀')[0].check,
    /茶 300\/300 ml（在范围内）.*含料约 400 ml.*捣瓜 4\/4.*冰 0\/1/,
  )
  assert.deepEqual(s, snapshot)
  act(s, '茶阀', 0)
  assert.equal(tapCheck(s, '茶阀'), '')
})
test('小流量按相同反应时间提醒，封杯挡水、过期、作废与空垫不误报', () => {
  let s = setup()
  act(s, '小流量', 0)
  tick(s, 12.25)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.doesNotMatch(tapCheck(s, '茶阀'), /立即/)
  tick(s, 0.125)
  assert.match(tapCheck(s, '茶阀'), /立即/)
  const c = s.slots[1]
  c.tainted = true
  assert.match(cupCheck(s, c), /不能交付/)
  c.label.void = true
  assert.equal(cupCheck(s, c), undefined)
  c.lid = true
  assert.match(tapCheck(s, '茶阀'), /没杯接茶/)
  s.slots[1] = null
  assert.match(tapCheck(s, '茶阀'), /没杯接茶/)
})
test('柠檬捶皮和中心取汁不挪作捣瓜次数，补过头仍报超量', () => {
  const s = setup()
  const c = s.slots[1]
  c.label.drink = 'melonLemon'
  Object.assign(c, { lemon: true, juice: 2, zest: 2, hits: 5, tea: 221 })
  assert.match(cupCheck(s, c), /超量.*取汁 2\/2.*捶皮 2\/2.*捣瓜 1\/4/)
})
test('核杯区别缺料、未摇匀、薄泡和消泡', () => {
  const s = setup()
  const c = s.hands[1]
  Object.assign(c, {
    tea: 180,
    milk: 130,
    sugar: 1,
    pearls: 2,
    lid: true,
    shakes: 1,
  })
  assert.match(cupCheck(s, c), /按住 E.*3 下/)
  c.pearls = 1
  assert.match(cupCheck(s, c), /揭盖补料/)
  Object.assign(c.label, { drink: 'foam', ice: true, extraPearls: false })
  Object.assign(c, {
    tea: 330,
    milk: 0,
    ice: true,
    pearls: 0,
    shakes: 4,
    foamUntil: 5,
  })
  assert.match(cupCheck(s, c), /薄泡.*按 E/)
  tick(s, 6)
  assert.match(cupCheck(s, c), /重新摇/)
})
