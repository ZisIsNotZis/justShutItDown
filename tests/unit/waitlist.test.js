import * as T from 'three'
import { street } from '../../src/guests-view.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { line, leaveWithTea } from '../../src/guests.js'
function rush() {
  const s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  tick(s, 60)
  return s
}
function deliverFirst(s) {
  s.hands[0] = { tea: 300, ice: true, fruit: true, hits: 4, lid: true }
  act(s, '选签1/1', 0)
  act(s, '窗口', 0)
}
test('候补不占签，读档后交杯立刻接入，仍按到店时间催单', () => {
  const s = restore(JSON.parse(JSON.stringify(rush())))
  assert.equal(line(s).length, 5)
  assert.equal(s.book.serial, 5)
  assert.equal(s.printer.roll.length, 5)
  const request = { ...s.book.waiting }
  deliverFirst(s)
  assert.equal(s.book.waiting, undefined)
  const o = line(s).at(-1)
  assert.equal(o.id, 6)
  assert.equal(o.guest, request.guest)
  assert.equal(o.start, 55)
  assert.equal(o.due, 150)
  assert.equal(s.printer.roll.filter((l) => l.id === 6).length, 1)
  assert.equal(s.ledger.fromTail, 1)
  assert.equal(s.book.next, 66)
})
test('等位超时与队尾满分别流失，不记退单，不重复扣分，不补发', () => {
  const s = rush()
  tick(s, 13)
  assert.equal(s.book.waiting, undefined)
  assert.deepEqual(s.ledger.fullAway, { orders: 2, cups: 2 })
  assert.equal(s.ledger.missed, 0)
  assert.equal(s.book.reviews.length, 0)
  deliverFirst(s)
  assert.equal(s.book.serial, 5)
  tick(s, 4)
  assert.equal(s.book.serial, 6)
  assert.equal(s.book.queue.find((o) => o.id === 6).start, 77)
})
test('候补接入核对菜单、限流和暂停，已接五单不撤', () => {
  for (const [id, reason] of [
    ['下架boba', 'unlisted'],
    ['待交限2', 'diverted'],
    ['接单开关', 'fullAway'],
  ]) {
    const s = rush()
    act(s, id, 1)
    assert.equal(s.book.queue.length, 5)
    deliverFirst(s)
    assert.equal(s.book.queue.length, 4)
    assert.equal(s.book.waiting, undefined)
    assert.ok(s.ledger[reason])
  }
})
test('高峰跨时段、队满和超时补位按帧推进一致', () => {
  const a = rush(),
    b = rush()
  tick(a, 600)
  for (let i = 0; i < 600; i++) tick(b, 1)
  assert.deepEqual(a.book, b.book)
  assert.deepEqual(a.ledger, b.ledger)
})
function streetFixture() {
  const scene = new T.Scene()
  const boxes = new Map()
  const part = (x, y, z, parent, geometry) => {
    const mesh = new T.Mesh(geometry)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const draw = street(
    scene,
    (x, y, z, w, h, d, color, id, parent = scene) => {
      const key = [w, h, d].join(',')
      if (!boxes.has(key)) boxes.set(key, new T.BoxGeometry(w, h, d))
      return part(x, y, z, parent, boxes.get(key))
    },
    (x, y, z, r, h, color, id, parent) => part(x, y, z, parent),
    () => {},
    {
      cloneNode() {
        return { ...this }
      },
      getContext: () => ({
        fillRect() {}, fillText() {}, beginPath() {}, fill() {}, ellipse() {},
        stroke() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
      }),
    },
  )
  return { scene, draw }
}
test('骑手从街边走到窗口，进场与到站共用一个人', () => {
  const { scene, draw } = streetFixture()
  const s = fresh()
  s.book.queue = [{ guest: '药房', start: 0, riderAt: 42, due: 100, id: 1 }]
  const people = () => scene.children.filter((m) => m.isGroup && m.visible)
  s.time = 38
  draw(s)
  assert.equal(people().length, 0)
  s.time = 38.5
  draw(s)
  const [rider] = people()
  assert.ok(rider.position.z < -6)
  for (let i = 1; i <= 71; i++) {
    const prev = rider.position.clone()
    s.time = 38.5 + i * 0.05
    draw(s)
    assert.equal(people().length, 1)
    assert.equal(people()[0], rider)
    assert.ok(rider.position.distanceTo(prev) < 0.08)
  }
  assert.ok(rider.position.distanceTo(new T.Vector3(4.38, 0, -1.49)) < 0.001)
})
test('未出签的第六人站稳后仍可见，接入后同一模型向前走', () => {
  const { scene, draw } = streetFixture()
  const s = rush()
  draw(s)
  tick(s, 0.1)
  draw(s)
  scene.updateMatrixWorld()
  const people = scene.children.filter((m) => m.isGroup && m.visible)
  assert.equal(people.length, 6)
  for (const p of people)
    assert.ok(p.matrixWorld.elements.every(Number.isFinite))
  const last = people.sort((a, b) => a.position.z - b.position.z)[0]
  const windowSpot = people[5].position.clone()
  const before = last.position.clone()
  deliverFirst(s)
  tick(s, 0.1)
  draw(s)
  assert.ok(last.visible && last.position.z > before.z)
  assert.ok(last.position.distanceTo(before) < 0.16)
  const next = people[4],
    leaving = people[5]
  for (let i = 0; i < 24; i++) {
    tick(s, 0.05)
    draw(s)
    assert.ok(next.position.distanceTo(leaving.position) >= 0.56 - 1e-6)
  }
  assert.ok(next.position.distanceTo(windowSpot) < 0.03)
  assert.ok(leaving.position.x < 3)
})
test('满队时外卖不占实体等位，旧单到期后先接入正在等的人', () => {
  const s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  tick(s, 45)
  s.book.locals = 10
  tick(s, 11)
  assert.equal(s.book.waiting, undefined)
  assert.deepEqual(s.ledger.fullAway, { orders: 1, cups: 2 })
  tick(s, 11)
  const w = s.book.waiting
  s.book.queue[0].due = s.time + 2
  tick(s, 2)
  assert.equal(s.book.waiting, undefined)
  assert.equal(s.book.queue.find((o) => o.id === 6).guest, w.guest)
  assert.equal(s.ledger.fromTail, 1)
})

function approachingRush(time) {
  const s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  tick(s, time)
  return s
}
function visibleGuests(scene) {
  return scene.children.filter((m) => m.isGroup && m.visible)
}
test('第六人从街边走向候补位，入队不换人，途中读档不发签', () => {
  const { scene, draw } = streetFixture()
  const s = approachingRush(51.7)
  const snapshot = JSON.stringify(s)
  draw(s)
  assert.equal(JSON.stringify(s), snapshot)
  const people = visibleGuests(scene)
  assert.equal(people.length, 6)
  const tail = people.sort((a, b) => a.position.z - b.position.z)[0]
  assert.ok(tail.position.z < -6)
  for (let i = 0; i < 75; i++) {
    const prev = tail.position.clone()
    tick(s, 0.05)
    draw(s)
    assert.ok(tail.visible)
    assert.ok(tail.position.distanceTo(prev) < 0.08)
    assert.equal(s.book.serial, 5)
    assert.equal(s.printer.roll.length, 5)
    if (i === 25) {
      const t = restore(JSON.parse(JSON.stringify(s)))
      const copy = streetFixture()
      copy.draw(t)
      const other = visibleGuests(copy.scene).sort(
        (a, b) => a.position.z - b.position.z,
      )[0]
      assert.ok(other.position.distanceTo(tail.position) < 0.02)
      assert.equal(t.book.waiting, undefined)
    }
  }
  assert.equal(s.book.waiting.start, 55)
  assert.ok(Math.abs(tail.position.z + 4.2) < 0.01)
  deliverFirst(s)
  tick(s, 0.05)
  draw(s)
  assert.ok(tail.visible && tail.position.x > 1.71)
  assert.equal(s.book.serial, 6)
})
test('顾客在路上时交掉首杯，直接排第五位，接单仍取原来时刻', () => {
  const s = approachingRush(52.5)
  const { scene, draw } = streetFixture()
  draw(s)
  const guest = visibleGuests(scene).find((g) => g.position.z < -5)
  deliverFirst(s)
  for (let i = 0; i < 60; i++) {
    const prev = guest.position.clone()
    tick(s, 0.05)
    draw(s)
    assert.ok(guest.visible)
    assert.ok(guest.position.distanceTo(prev) < 0.08)
  }
  assert.equal(s.book.waiting, undefined)
  assert.equal(s.book.serial, 6)
  assert.equal(s.ledger.fromTail, undefined)
  assert.equal(line(s).at(-1).start, 55)
  assert.ok(guest.position.distanceTo(new T.Vector3(3.32, 0, -3.85)) < 0.03)
})
test('停接让路上客人离开，未到店不计流失，配送单不生成步行客', () => {
  const s = approachingRush(9)
  const { scene, draw } = streetFixture()
  draw(s)
  assert.equal(visibleGuests(scene).length, 2)
  act(s, '接单开关', 0)
  for (let i = 0; i < 30; i++) {
    tick(s, 0.05)
    draw(s)
  }
  assert.equal(visibleGuests(scene).length, 1)
  assert.equal(s.ledger.fullAway, undefined)
  assert.equal(s.book.serial, 1)
  s.book.locals = 10
  act(s, '接单开关', 0)
  draw(s)
  assert.equal(visibleGuests(scene).length, 1)
  tick(s, 0.6)
  draw(s)
  assert.equal(visibleGuests(scene).length, 1)
  assert.ok(s.book.queue.some((o) => o.riderAt != null))
})
test('满队又有候补时，后来的客人走开，不挤掉候补也不多出签', () => {
  const s = approachingRush(64)
  const { scene, draw } = streetFixture()
  draw(s)
  assert.equal(visibleGuests(scene).length, 7)
  const waiting = s.book.waiting
  for (let i = 0; i < 65; i++) {
    tick(s, 0.05)
    draw(s)
  }
  assert.equal(visibleGuests(scene).length, 6)
  assert.equal(s.book.waiting, waiting)
  assert.equal(s.book.serial, 5)
  assert.deepEqual(s.ledger.fullAway, { orders: 1, cups: 1 })
})
test('停接时预订客照来，进场不占窗口，抵店后仍是同一人', () => {
  const { scene, draw } = streetFixture()
  const s = fresh()
  s.phase = 'service'
  s.book.accepting = false
  const o = {
    guest: '跑团老秦',
    start: 0,
    id: 1,
    pickupAt: 60,
    due: 185,
    left: 4,
    qty: 4,
  }
  s.book.queue = [o]
  s.time = 56.5
  draw(s)
  assert.equal(visibleGuests(scene).length, 0)
  s.time = 56.6
  draw(s)
  const [guest] = visibleGuests(scene)
  assert.ok(guest.position.z < -6)
  for (let i = 1; i <= 70; i++) {
    s.time = 56.6 + i * 0.05
    const prev = guest.position.clone()
    draw(s)
    assert.equal(visibleGuests(scene)[0], guest)
    assert.ok(guest.position.distanceTo(prev) < 0.08)
    assert.equal(line(s).length, Number(s.time >= 60))
  }
  assert.ok(Math.abs(guest.position.z + 1.56) < 0.01)
})

test('老秦取完甲位，刷新重建手中整袋和离店方向，不重结账', () => {
  const s = fresh()
  s.phase = 'service'
  s.time = 64.0
  s.served = 4
  s.book.departures = [
    {
      day: s.day,
      at: 63,
      id: 11,
      start: 0,
      guest: '跑团老秦',
      place: 0,
      bay: '甲位',
      bag: 4,
    },
  ]
  const t = restore(JSON.parse(JSON.stringify(s)))
  const { scene, draw } = streetFixture()
  const before = JSON.stringify(t)
  draw(t)
  const [guest] = visibleGuests(scene)
  assert.ok(guest.position.x > 3.3 && guest.position.x < 3.4)
  const grip = guest.children
    .flatMap((part) => part.children)
    .find(
      (part) =>
        part.isGroup &&
        part.children.length === 2 &&
        part.children.every((prop) => prop.isGroup),
    )
  assert.ok(
    grip.visible && grip.children[1].visible && !grip.children[0].visible,
  )
  assert.equal(JSON.stringify(t), before)
  for (let i = 0; i < 25; i++) {
    t.time += 0.1
    draw(t)
  }
  assert.equal(visibleGuests(scene).length, 0)
  assert.equal(t.served, 4)
  assert.equal(t.money, s.money)
})
test('预约和散客同秒进场，肩膀错开，到店先接已有预订', () => {
  const s = approachingRush(7)
  s.book.queue[0].pickupAt = 11
  const { scene, draw } = streetFixture()
  for (let i = 0; i <= 70; i++) {
    tick(s, i === 0 ? 0.65 : 0.05)
    draw(s)
    const people = visibleGuests(scene)
    assert.equal(people.length, 2)
    assert.ok(people[0].position.distanceTo(people[1].position) >= 0.559)
  }
  assert.deepEqual(
    line(s).map((o) => o.id),
    [1, 2],
  )
})
function carriedBag(scene) {
  const bags = []
  scene.traverseVisible((part) => {
    if (part.name === '取走的打包袋') bags.push(part)
  })
  assert.equal(bags.length, 1)
  return bags[0]
}
test('两袋位交接，预订客、骑手、团单接力的袋把从台面连续移到手里，刷新复位', () => {
  for (const bay of ['甲位', '乙位'])
    for (const role of ['跑团老秦', '骑手', '接力']) {
      const s = fresh()
      s.phase = 'service'
      const { scene, draw } = streetFixture()
      if (role === '接力')
        s.ledger.groups = {
          1: {
            last: { via: bay, at: 63, numbers: [1, 2, 3, 4] },
            qty: 8,
            paid: 4,
          },
        }
      else
        s.book.departures = [
          {
            day: s.day,
            at: 63,
            id: 1,
            start: 0,
            guest: role,
            place: 0,
            bay,
            bag: 4,
            ...(role === '骑手' ? { riderAt: 60 } : {}),
          },
        ]
      let previous
      for (let frame = 0; frame <= 70; frame++) {
        s.time = 63 + frame * 0.01
        draw(s)
        const bag = carriedBag(scene)
        const current = bag.getWorldPosition(new T.Vector3())
        if (!frame)
          assert.ok(
            current.distanceTo(
              new T.Vector3(bay === '甲位' ? 3.47 : 4.04, 1.413, 0.075),
            ) < 0.001,
          )
        if (previous)
          assert.ok(
            current.distanceTo(previous) < 0.055,
            role + ' ' + frame + ' ' + previous.distanceTo(current),
          )
        if (frame === 32) {
          const copy = streetFixture()
          copy.draw(restore(JSON.parse(JSON.stringify(s))))
          const restored = carriedBag(copy.scene).getWorldPosition(
            new T.Vector3(),
          )
          assert.ok(current.distanceTo(restored) < 0.001)
        }
        if (frame >= 60) assert.ok(bag.position.length() < 0.001)
        previous = current
      }
    }
})
test('取走的混合袋保留抽杯后的空位、果茶和奶茶，渲染不消耗库存', () => {
  const s = fresh()
  s.phase = 'service'
  s.time = 80
  const o = { id: 7, start: 15, guest: '一中小周', pickupAt: 77 }
  s.book.queue.push(o)
  const bag = {
    tool: '打包袋',
    cups: [{ milk: true }, { fruit: true }, { tea: 380 }],
    pockets: [2, 0, 3],
  }
  leaveWithTea(s, o, bag, '乙位')
  s.book.queue.pop()
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(t.book.departures[0].contents, [
    'fruit',
    null,
    'milk',
    'tea',
  ])
  const { scene, draw } = streetFixture()
  draw(t)
  const out = carriedBag(scene)
  const colors = out.children
    .filter((g) => g.isGroup)
    .map((g) => (g.visible ? g.children[0].material.color.getHex() : null))
  assert.deepEqual(colors, [0xe65a41, null, 0xe6bf88, 0xa97532])
  assert.ok(
    out.getWorldScale(new T.Vector3()).distanceTo(new T.Vector3(1, 1, 1)) <
      1e-6,
  )
})
test('当面交杯从同号手中出发，越过窗口后跟随顾客，重载不重播', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 1)
  const { scene, draw } = streetFixture()
  draw(s)
  const [guest] = visibleGuests(scene)
  const cup = guest.getObjectByName('窗口交杯')
  const position = () => cup.getWorldPosition(new T.Vector3())
  const start = new T.Vector3(3.75, 1.32, 0.9)
  const hands = [
    { id: 1, n: 2, point: new T.Vector3() },
    { id: 1, n: 1, point: start },
  ]
  deliverFirst(s)
  draw(s, hands)
  assert.ok(position().distanceTo(start) < 1e-5)
  hands[1].point = new T.Vector3()
  let last = position()
  for (let i = 0; i < 30; i++) {
    tick(s, 0.01)
    draw(s, hands)
    const point = position()
    assert.ok(point.z < last.z + 0.005)
    assert.ok(point.distanceTo(last) < 0.15)
    if (Math.abs(point.z + 0.77) < 0.25) assert.ok(point.y > 1.12)
    last = point
  }
  assert.ok(last.z < -0.9)
  assert.equal(cup.position.length(), 0)
  const copy = streetFixture()
  const t = restore(JSON.parse(JSON.stringify(s)))
  copy.draw(t, hands)
  const [next] = visibleGuests(copy.scene)
  assert.ok(
    next
      .getObjectByName('窗口交杯')
      .getWorldPosition(new T.Vector3())
      .distanceTo(last) < 0.03,
  )
  assert.equal(t.served, 1)
})

test('街景共用头部几何，催单只改变当事人的表情，恢复后复用原贴图', () => {
  const { scene, draw } = streetFixture()
  const s = rush()
  draw(s)
  const faces = []
  scene.traverseVisible(m => {
    if (m.geometry?.parameters?.width === 0.33 && m.material.map) faces.push(m)
  })
  assert.ok(faces.length >= 2)
  const [a, b] = faces
  assert.equal(a.geometry, b.geometry)
  const first = a.material.map
  const second = b.material.map
  assert.notEqual(first, second)
  draw(s, null, {id: 1, who: '小叶', words: '我得走了！'})
  assert.notEqual(a.material.map, first)
  assert.equal(b.material.map, second)
  draw(s)
  assert.equal(a.material.map, first)
})
