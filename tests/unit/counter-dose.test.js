import { guide } from '../../src/guide.js'
import { carryStep } from '../../src/aisle.js'
import { doseLane, staffSpace } from '../../src/staff-space.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pair, handover } from '../../tools/mixed-sugar.mjs'
import { operate, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { counterDoseView } from '../../src/counter-dose-view.js'
import { doseFrame, doseEnd, doseRails, doseStep } from '../../src/counter-dose.js'
function loaded() {
  const s = pair()
  s.kitchen.milk = 780
  s.kitchen.milkUntil = s.time + 60
  return s
}
test('两杯轮用奶嘴，第一杯中途读档，两手都要等自己的杯子接稳', () => {
  for (const h of [0, 1]) {
    let s = loaded()
    operate(s, '鲜奶', h)
    operate(s, '鲜奶', 1 - h)
    tick(s, 0.25)
    const frame = doseFrame(s.hands[h], s.time)
    assert.ok(frame.amount > 50 && frame.amount < 65)
    assert.equal(doseFrame(s.hands[1 - h], s.time).extension, 0)
    assert.equal(s.kitchen.milk, 520)
    assert.equal(s.hands[h].milk, undefined)
    assert.match(operate(s, 3, h), /出料/)
    assert.match(operate(s, '封杯', 1 - h), /腾空/)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 0.35)
    assert.equal(s.hands[h].milk, 130)
    assert.equal(s.hands[1 - h].milk, undefined)
    operate(s, 3, h)
    assert.equal(s.slots[3].milk, 130)
    tick(s, 0.6)
    assert.equal(s.hands[1 - h].milk, 130)
    assert.equal(s.kitchen.milk, 520)
  }
})
test('加奶后排全糖，预留容量算上在途奶，长步与逐帧都只落两泵', () => {
  const s = loaded()
  s.hands[1].tea = 350
  operate(s, '鲜奶', 1)
  operate(s, '糖泵', 1)
  operate(s, '糖泵', 1)
  assert.match(operate(s, '糖泵', 1), /装不下/)
  assert.equal(s.syrup.left, 18)
  assert.equal(s.hands[1].nextDose.start, doseEnd(s.hands[1].dose))
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 1.3)
  for (let i = 0; i < 130; i++) tick(t, 0.01)
  assert.deepEqual(t.hands, s.hands)
  assert.equal(t.hands[1].milk, 130)
  assert.equal(t.hands[1].sugar, 2)
  assert.equal(t.ledger.flows.糖浆, -20)
})
test('两席四手共用两只喷嘴，后按不插队，半途到期沿用原奶期限', () => {
  const s = room(loaded())
  s.partner.hands = structuredClone(s.hands)
  s.kitchen.milkUntil = s.time + 0.2
  const use = (seat, id, h) => command(s, seat, { id, h })
  assert.match(use(0, '鲜奶', 0), /够不着/)
  assert.equal(s.kitchen.milk, 780)
  s.positions[0].x = -0.1
  use(1, '鲜奶', 0)
  use(0, '糖泵', 1)
  use(0, '鲜奶', 0)
  use(1, '糖泵', 1)
  use(0, '糖泵', 1)
  assert.equal(s.hands[1].nextDose.start, doseEnd(s.partner.hands[1].dose))
  tick(s, 0.32)
  assert.equal(s.hands[1].sugar, 1)
  assert.equal(s.partner.hands[1].sugar, undefined)
  assert.ok(doseFrame(s.partner.hands[0], s.time).amount > 0)
  assert.equal(doseFrame(s.hands[0], s.time).amount, 0)
  tick(s, 1.2)
  assert.equal(s.hands[1].sugar, 2)
  assert.equal(s.partner.hands[1].sugar, 1)
  assert.equal(s.hands[0].until, s.kitchen.milkUntil)
  assert.equal(s.hands[0].milk, 130)
})
test('糖量不足只交一泵，空瓶或封杯不占新时段，换瓶补齐不重复扣糖', () => {
  const s = loaded()
  s.syrup.left = 1
  operate(s, '读签头', 1)
  assert.match(operate(s, '糖泵', 0), /空了/)
  assert.equal(s.hands[0].dose, undefined)
  tick(s, 0.5)
  assert.equal(s.hands[1].sugar, 1)
  s.syrup.left = 20
  operate(s, '读签头', 1)
  tick(s, 0.5)
  assert.equal(s.hands[1].sugar, 2)
  assert.match(operate(s, '读签头', 1), /不重复/)
  s.hands[0].lid = true
  operate(s, '鲜奶', 0)
  assert.equal(s.hands[0].dose, undefined)
  assert.equal(s.syrup.left, 19)
  assert.equal(s.kitchen.milk, 780)
})
test('相机斜看奶柜，杯底在出料正下方，奶流末端随液面上移', () => {
  const cam = new T.PerspectiveCamera()
  cam.position.set(0.6, 1.57, 1.54)
  cam.rotation.set(-0.24, Math.PI + 0.21, 0, 'YXZ')
  const meshes = []
  const shape = (x, y, z, w, h, d, tint) => {
    const m = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
    m.position.set(x, y, z)
    meshes.push(m)
    return m
  }
  const model = new T.Group()
  cam.add(model)
  const view = counterDoseView(cam, shape, shape)
  const s = pair()
  s.kitchen.milk = 780
  s.kitchen.milkUntil = s.time + 60
  operate(s, '鲜奶', 0)
  const stream = meshes[2]
  for (const dt of [0.2, 0.12]) {
    tick(s, dt)
    const job = view.advance(s)[0]
    const depth = job.amount * 0.0004
    view.pose(model, job, depth, null)
    const centre = model.getWorldPosition(new T.Vector3())
    assert.ok(stream.visible)
    assert.ok(Math.abs(centre.x - stream.position.x) < 1e-6)
    assert.ok(Math.abs(centre.z - stream.position.z) < 1e-6)
    assert.ok(
      Math.abs(
        centre.y + depth + 0.003 - (stream.position.y - stream.scale.y / 2),
      ) < 1e-6,
    )
  }
  tick(s, 0.1)
  view.advance(s)
  assert.equal(stream.visible, false)
})
test('店员接奶时玩家排在后面，读档后各取一份', () => {
  let s = handover()
  operate(s, '店员奶糖', 0)
  const job = () => s.staff.hands.find((c) => c?.dose?.field === 'milk')?.dose
  for (let i = 0; i < 200 && !job(); i++) tick(s, 0.05)
  assert.ok(job())
  operate(s, '取杯', 0)
  operate(s, '鲜奶', 0)
  assert.equal(s.hands[0].dose.start, doseEnd(job()))
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 1.15)
  assert.equal(s.hands[0].milk, 130)
  assert.equal(s.kitchen.milk, 520)
})
test('出料时能侧移转身，预排糖浆也限制走远，收手立即放行', () => {
  const s = loaded()
  operate(s, '鲜奶', 0)
  const start = { x: 0.535, z: 1.54, yaw: 3 }
  const right = { x: 1.65, z: 1.54, yaw: 0 }
  assert.equal(doseStep(s.hands, start, right), right)
  operate(s, '糖泵', 0)
  const slide = doseStep(s.hands, start, right)
  assert.ok(slide.x > start.x && slide.x < right.x)
  assert.equal(slide.yaw, 0)
  assert.ok(Math.abs(Math.hypot(slide.x - 0.21, slide.z - 2.66) - 1.5) < 1e-6)
  tick(s, 1.1)
  assert.equal(doseStep(s.hands, start, right), right)
})
test('斜走接奶，前路被挡后只滑到伸手极限，收手再横移', () => {
  const s = loaded()
  operate(s, '鲜奶', 0)
  const peer = { x: 1.76, z: 1.96 }
  let p = { x: 1.76, z: 1.46, yaw: 0 }
  function move() {
    const rails = doseRails(s.hands, p)
    const target = doseStep(
      s.hands,
      p,
      { x: p.x + 0.09, z: p.z + 0.09, yaw: 1 },
      rails,
    )
    return carryStep(p, target, false, peer, [], false, rails)
  }
  for (let n = 0; n < 10; n++) {
    p = move()
    assert.ok(Math.hypot(p.x - 0.86, p.z - 2.66) <= 1.5 + 1e-8)
    assert.ok(Math.hypot(p.x - peer.x, p.z - peer.z) >= 0.49 - 1e-8)
    assert.ok(p.x > 1.76)
    assert.equal(p.yaw, 1)
  }
  tick(s, 0.6)
  assert.ok(move().x > p.x + 0.08)
  assert.equal(s.hands[0].milk, 130)
})
test('同事不能横穿接奶手臂，预排糖浆等真正伸手才占道，读档后收手让行', () => {
  let s = loaded()
  const p = { x: 0.86, z: 1.54, yaw: 0 }
  const a = { x: -0.4, z: 2.31, yaw: 0 },
    b = { x: 1.66, z: 2.31, yaw: 0 }
  const cross = () => carryStep(a, b, false, p, staffSpace(s, p, s))
  operate(s, '鲜奶', 0)
  operate(s, '糖泵', 0)
  tick(s, 0.25)
  assert.ok(Math.abs(cross().x - 0.54) < 1e-7)
  const path = () => doseLane(s, p, s.time)
  assert.equal(path().at(-1).x, 0.86)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.51)
  assert.ok(cross().x < 0.3)
  assert.ok(Math.abs(path().at(-1).x - 0.21) < 1e-8)
  tick(s, 0.5)
  assert.deepEqual(path(), [])
  assert.equal(cross(), b)
  assert.equal(s.hands[0].sugar, 1)
})
test('跟单看已排糖量，半糖全糖、读签和手压都只补到签上数量', () => {
  for (const reader of [false, true])
    for (const h of [0, 1]) {
      let s = loaded()
      s.syrup.reader = reader
      operate(s, '鲜奶', h)
      tick(s, 0.21)
      const key = reader ? '读签头' : '糖泵'
      for (let i = 0; i < (reader ? 1 : h + 1); i++) {
        const before = structuredClone(s.syrup)
        const [id, line] = guide(s)
        assert.equal(id, key)
        assert.ok(line.startsWith(h ? '右键' : '左键'))
        assert.deepEqual(s.syrup, before)
        operate(s, id, h)
      }
      assert.equal(guide(s)[0], null)
      assert.equal(s.hands[h].nextDose.to, h + 1)
      assert.ok(s.hands[h].nextDose.slide)
      tick(s, 0.29)
      s = restore(JSON.parse(JSON.stringify(s)))
      const before = doseFrame(s.hands[h], s.time)
      assert.ok(before.traverse > 0 && before.traverse < 0.5)
      tick(s, 0.1)
      const after = doseFrame(s.hands[h], s.time)
      assert.ok(after.traverse > 0.5 && after.traverse < 1)
      assert.equal(before.extension, 1)
      assert.equal(after.extension, 1)
      tick(s, 1)
      assert.equal(s.hands[h].sugar, h + 1)
      assert.equal(s.syrup.left, 19 - h)
      assert.equal(s.hands[h].milk, 130)
    }
})
test('待量奶计入余量，断糖、拆嘴、脏手、错签均不提示连打', () => {
  for (const change of [
    (s) => (s.syrup.left = 0),
    (s) => (s.clean.tip = 'washing'),
    (s) => (s.clean.hands[1] = true),
    (s) => (s.hands[1].label.sugar = 1),
    (s) => (s.hands[1].label.void = true),
    (s) => (s.hands[1].tea = 351),
  ]) {
    const s = loaded()
    operate(s, '鲜奶', 1)
    change(s)
    assert.equal(guide(s)[0], null)
  }
})
test('糖嘴被占或手已收回就等下一次伸手，中途不横跳', () => {
  for (const busy of [true, false]) {
    const s = loaded()
    operate(s, '鲜奶', 0)
    tick(s, busy ? 0.1 : 0.45)
    if (busy) operate(s, '读签头', 1)
    operate(s, '读签头', 0)
    assert.ok(s.hands[0].nextDose)
    assert.ok(!s.hands[0].nextDose.slide)
    tick(s, 2)
    assert.equal(s.hands[0].sugar, 1)
  }
})
