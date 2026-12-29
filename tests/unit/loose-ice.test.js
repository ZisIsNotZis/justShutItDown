import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { cup, iceAtRim } from '../../src/prep.js'
import { pour, volume } from '../../src/drinks.js'
import { scoopMl, cubeLife } from '../../src/cup-ice.js'
import { tasks, residue } from '../../src/hygiene.js'
import { iceFraction } from '../../src/loose-ice.js'
import { looseIceView } from '../../src/loose-ice-view.js'
import { benchBlock } from '../../src/layout.js'

function high(s, tea = 210) {
  const c = { ...cup(), fruit: true, tea, sugar: 1, label: { drink: 'slush', ice: true } }
  for (const age of [50, 30, 10]) pour(s, c, '加冰', s.time - age)
  return c
}

test('满杯下棒，最上层飞出留在原垫，读档不重置冰龄，清扫不重复扣料', () => {
  let s = fresh()
  const c = s.slots[7] = high(s)
  assert.equal(volume(c), 500)
  act(s, '捣棒', 0)
  assert.match(act(s, 7, 0), /顶飞/)
  assert.equal(volume(c) + residue(s, 7), 500)
  assert.deepEqual(c.iceAt, [-50, -30])
  assert.equal(c.iceFalls.length, 2)
  act(s, 7, 0)
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.ledger.spilled, 0)
  assert.equal(s.ledger.wasteMilk ?? 0, 0)
  act(s, 7, 1)
  assert.equal(s.hands[1], c)
  assert.equal(s.slots[7], null)
  tick(s, 50)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(iceFraction(s.clean.splashes[7].ice[0], s.time), .5)
  tick(s, 60)
  assert.equal(iceFraction(s.clean.splashes[7].ice[0], s.time), 0)
  assert.equal(residue(s, 7), scoopMl)
  assert.ok(tasks(s).includes('擦掉散冰和融水'))
  act(s, '清洗站', 0)
  act(s, '抹布', 0)
  act(s, 7, 0)
  assert.equal(residue(s, 7), 0)
  assert.equal(s.ledger.flyingIce, 1)
  assert.equal(s.ledger.wasteIce, 1)
})

test('配方杯、封杯、搅打过的冰沙和融尽的冰没有整份飞冰，混合污渍单独清理', () => {
  const s = fresh()
  const c = high(s)
  for (const other of [high(s,150), {...c, lid:true}, {...c, blended:true}])
    assert.ok(!iceAtRim(other, s.time))
  assert.ok(!iceAtRim(c, cubeLife))
  act(s, '捣棒', 0)
  s.layout.加瓜 = '后台'
  s.slots[13] = c
  act(s, 13, 0)
  s.slots[13] = { ...cup(), tea:400, fruit:true }
  act(s, 13, 0)
  s.slots[13] = null
  assert.equal(residue(s, 13), 110)
  assert.match(benchBlock(s,'左一'), /擦净/)
  act(s, '抹布', 1)
  act(s, 13, 1)
  assert.equal(residue(s, 13), 110)
  assert.equal(s.clean.cloth, 0)
  tick(s, .5)
  act(s, 13, 1)
  assert.equal(residue(s, 13), 50)
  act(s, 13, 1)
  assert.equal(benchBlock(s,'左一'), undefined)
})

test('一份三块越过杯沿，落地后按体积收缩，融尽只留水，员工能擦净', () => {
  const s = fresh(), scene = new T.Group()
  const show = looseIceView(scene)
  const [ice, water] = scene.children
  act(s,'请备料员',0)
  act(s,'店员清皮',0)
  s.phase='service'
  s.hands[0]=high(s)
  act(s,'暴锤',0)
  show(s)
  assert.equal(ice.count,3)
  const m = new T.Matrix4()
  ice.getMatrixAt(0,m)
  assert.ok(m.elements[13] > 1.2)
  s.time=50
  show(s)
  ice.getMatrixAt(0,m)
  assert.ok(m.elements[13] < 1.05)
  assert.ok(Math.abs(m.determinant() / .032 ** 3 - .5) < .0001)
  assert.equal(water.count,1)
  s.time=110
  show(s)
  assert.equal(ice.count,0)
  assert.equal(water.count,1)
  s.prepper.next=s.time
  tick(s,30)
  show(s)
  assert.equal(water.count,0)
  assert.equal(s.clean.cloth,0)
})

test('杯内两份另行回收，垫上那份不重计，末班日结能对回原来三份', () => {
  const s = fresh()
  const remaining = s.ice.bin - 3
  s.ice.bin = remaining
  s.slots[7] = high(s)
  act(s, '捣棒', 0)
  act(s, 7, 0)
  act(s, 7, 1)
  act(s, '倒掉', 1)
  assert.equal(s.ledger.wasteIce, 3)
  act(s, '清洗站', 1)
  act(s, '清洗站', 0)
  tick(s, 3)
  act(s, '抹布', 0)
  act(s, 7, 0)
  act(s, '暴锤', 0)
  act(s, '抹布', 0)
  act(s, '清洗站', 0)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', tasks(s).join(' '))
  assert.equal(s.history[0].wasteIce, remaining + 3)
  assert.equal(s.history[0].flyingIce, 1)
})

test('一号位下棒，二号位端走杯再回来擦垫，跨房间恢复仍按原位结算', () => {
  let s = room()
  s.positions[0].x = -.92
  s.positions[1].x = -.24
  s.slots[7] = high(s)
  command(s, 0, { id: '捣棒', h: 0 })
  command(s, 0, { id: 7, h: 0 })
  command(s, 1, { id: 7, h: 1 })
  assert.equal(s.partner.hands[1].ice, 2)
  s = room(JSON.parse(JSON.stringify(s)))
  tick(s, 1)
  s.positions[1].x = 2.94
  command(s, 1, { id: '抹布', h: 0 })
  s.positions[1].x = -.24
  command(s, 1, { id: 7, h: 0 })
  assert.equal(residue(s, 7), 0)
  assert.equal(s.clean.cloth, 1)
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.partner.hands[1].ice, 2)
  assert.equal(s.hands[0].tool, '捣棒')
})
