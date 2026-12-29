import { emptyPadHint } from '../../src/prep.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { guide } from '../../src/guide.js'
import { room, command } from '../../src/coop.js'
import { act } from '../../src/shop.js'
import { handPickText, packingIntent } from '../../src/packing.js'
import { bagTransfer } from '../../src/transfer.js'
import { transfers, poseBag } from '../../src/transfer-view.js'
import { pockets } from '../../src/bag-pocket.js'

function setup(h = 1) {
  const s = room()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  s.printer.roll = []
  const cups = Array.from({ length: 4 }, (_, i) => ({
    label: { id: o.id, n: i + 1, qty: o.qty, drink: 'melon', ice: true },
    tea: 300,
    fruit: true,
    hits: 4,
    ice: true,
    lid: true,
    until: 180,
  }))
  s.hands[h] = { tool: '打包袋', cups, used: true }
  return s
}
test('手持袋指向实际红盖，空格保留，先装同单成品再引导到店交付', () => {
  for (const h of [0, 1]) {
    const s = setup(h),
      bag = s.hands[h]
    bag.cups[1].tainted = '退杯'
    assert.match(handPickText(s, bag), /取第 2 杯（红盖）/)
    assert.match(guide(s)[1], /取出第 2 杯/)
    act(s, '袋内取放', h)
    assert.deepEqual(bag.pockets, [0, 2, 3])
    delete s.hands[1 - h].tainted
    assert.match(guide(s)[1], /装入第 2 杯/)
    act(s, 10, 1 - h)
    assert.equal(guide(s)[0], 10)
    act(s, 10, h)
    assert.deepEqual(bag.pockets, [0, 2, 3, 1])
    assert.equal(guide(s)[0], '出餐')
    act(s, '出餐', h)
    assert.equal(s.served, 4)
  }
})
test('取杯前热饮越过保温线，旧操作不能撕签或抽错。重发也不会反向装回', () => {
  const s = setup(),
    bag = s.hands[1]
  bag.sealed = true
  const c = bag.cups[1]
  c.label.drink = 'warm'
  c.coolAt = 50
  const snapshot = () => ({
    id: '袋内取放',
    h: 1,
    bagIntent: packingIntent(s, '袋内取放', 1),
  })
  const late = snapshot()
  assert.match(handPickText(s, bag), /第 4 杯.*撕封签/)
  s.time = 11
  assert.match(handPickText(s, bag), /第 2 杯.*回温/)
  assert.match(command(s, 0, late), /袋内变了/)
  assert.equal(bag.sealed, true)
  const fresh = snapshot()
  assert.match(command(s, 0, fresh), /第 2 杯/)
  assert.equal(s.hands[0], c)
  assert.equal(bag.torn, true)
  assert.match(command(s, 0, fresh), /袋内变了/)
  assert.equal(s.hands[0], c)
})
test('从有缺口的袋子抽杯，沿袋轴升起再过相邻盖，动作反向不跳位，放下袋立即收束', () => {
  const s = setup(),
    bag = s.hands[1]
  bag.cups.splice(1, 1)
  bag.pockets = [0, 2, 3]
  bag.cups[1].tainted = '退杯'
  const handles = [new T.Group(), new T.Group()]
  const cam = new T.PerspectiveCamera()
  cam.rotation.set(-0.4, 0.3, 0, 'YXZ')
  cam.add(...handles)
  handles[1].position.set(0.353, -0.477, -0.796)
  handles[1].rotation.x = 0.31
  const t = transfers()
  const exchange = () => {
    const after = bagTransfer('袋内取放', 1, s.hands)
    act(s, '袋内取放', 1)
    const m = after()
    t.start(m)
    return m
  }
  assert.equal(exchange().slot, 2)
  const pos = (dt) => {
    const m = t.advance(s, dt, [])[0]
    const cup = new T.Group()
    cup.position.set(-0.23, -0.34, -0.58)
    t.pose(cam, cup, m, s, handles)
    return handles[1].worldToLocal(cam.localToWorld(cup.position))
  }
  const p = pos(0.128)
  assert.ok(
    Math.abs(p.x - pockets[2].x) < 1e-7 &&
      Math.abs(p.z - pockets[2].z - 0.02) < 1e-7 &&
      p.y > 0.33,
  )
  assert.equal(exchange(), undefined)
  delete s.hands[0].tainted
  assert.equal(exchange().slot, 1)
  assert.equal(t.advance(s, 0, [])[0].t, 1)
  pos(0.09)
  const before = pos(0)
  assert.equal(exchange().slot, 1)
  assert.ok(before.distanceTo(pos(0)) < 1e-7)
  act(s, '甲位', 1)
  assert.equal(t.advance(s, 0, [])[0], null)
})

test('双手四格在提袋倾角和旁观直立姿态下绕过邻杯、提手和立柱', () => {
  const model = new T.Group(),
    bag = new T.Group(),
    origin = new T.Vector3()
  for (const angle of [0, 0.31])
    for (const h of [0, 1]) {
      const side = h ? 1 : -1
      bag.rotation.x = angle
      bag.position.x = -side * (angle ? 0.353 : 0.265)
      for (const slot of pockets.keys())
        for (let ms = 0; ms <= 320; ms++) {
          model.position.set(
            side * 0.23,
            angle ? 0.137 : 0.04,
            angle ? 0.216 : 0.014,
          )
          model.rotation.set(0, 0, 0)
          poseBag(model, { slot, h, t: ms / 320 }, bag, origin)
          const { x, y, z } = bag.worldToLocal(model.position)
          if (y < 0.313)
            for (const p of pockets) {
              if (p !== pockets[slot])
                assert.ok(Math.hypot(p.x - x, p.z - z) >= 0.214)
            }
          if (y + 0.301 >= 0.441)
            assert.ok(
              Math.hypot(
                Math.max(0, Math.abs(x) - 0.233),
                Math.max(0, Math.abs(z) - 0.012),
              ) >= 0.107,
            )
          assert.ok(
            Math.hypot(
              Math.max(0, Math.abs(Math.abs(x) - 0.227) - 0.009),
              Math.max(0, Math.abs(z) - 0.01),
            ) >= 0.107,
          )
        }
    }
})

test('两席回收同一条指令重发，保住前一杯；重新点才会继续倒', () => {
  for (const seat of [0, 1]) {
    const s = setup()
    const bag = s.hands[1]
    if (seat) {
      s.partner.hands[1] = bag
      s.hands[1] = null
    }
    s.positions[seat].x = -3.97
    const discard = () => ({
      id: '倒掉',
      h: 1,
      bagIntent: packingIntent(seat ? s.partner : s, '倒掉', 1),
    })
    const packet = discard()
    assert.match(command(s, seat, packet), /倒掉末杯/)
    assert.match(command(s, seat, packet), /没倒/)
    assert.deepEqual(
      bag.cups.map((c) => c.label.n),
      [1, 2, 3],
    )
    assert.equal(s.ledger.wasteTea, 300)
    assert.match(command(s, seat, discard()), /倒掉末杯/)
    assert.equal(s.ledger.wasteTea, 600)
  }
})

test('杯数相同但杯序变了，不按旧手势递单或清掉另一批废杯', () => {
  for (const id of ['出餐', '窗口', '清废袋4']) {
    const s = setup(),
      bag = s.hands[1]
    s.positions[0].x = id === '出餐' ? 2.34 : id === '窗口' ? 3.47 : -3.97
    if (id === '清废袋4') for (const cup of bag.cups) cup.stale = true
    const packet = { id, h: 1, bagIntent: packingIntent(s, id, 1) }
    bag.cups.reverse()
    assert.match(command(s, 0, packet), /没交|没倒/)
    assert.equal(s.served, 0)
    assert.equal(bag.cups.length, 4)
    assert.equal(s.ledger.cupWaste, undefined)
    packet.bagIntent = packingIntent(s, id, 1)
    command(s, 0, packet)
    if (id === '清废袋4') assert.equal(bag.cups.length, 3)
    else assert.equal(s.served, 4)
  }
})

test('空垫点袋取末杯，提前提示撕签，取杯目标变化则保留原封', () => {
  const s = setup()
  const bag = s.hands[1]
  bag.cups[0].tainted = '退杯'
  bag.sealed = true
  assert.match(handPickText(s, bag), /第 1 杯/)
  assert.match(emptyPadHint(s, 1), /阀下空垫 · 右键撕签取末杯 #1-4/)
  const old = { id: 1, h: 1, bagIntent: packingIntent(s, 1, 1) }
  bag.cups.reverse()
  assert.match(command(s, 0, old), /袋内变了/)
  assert.equal(bag.sealed, true)
  assert.ok(!s.slots[1])
  assert.match(emptyPadHint(s, 1), /右键撕签取末杯 #1-1/)
  command(s, 0, { ...old, bagIntent: packingIntent(s, 1, 1) })
  assert.equal(s.slots[1].label.n, 1)
  assert.equal(bag.torn, true)
  assert.equal(packingIntent(s, 1, 1), undefined)
  act(s, 1, 0)
  assert.match(emptyPadHint(s, 1), /左键放杯 #1-1 · 右键取末杯 #1-2/)
})
