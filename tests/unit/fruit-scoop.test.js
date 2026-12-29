import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { cup } from '../../src/prep.js'
import { command, room } from '../../src/coop.js'
import { handoffs } from '../../src/handoff.js'
import { fruitScoop } from '../../src/fruit-scoop.js'
import { melonChunks, pulpView } from '../../src/pulp-view.js'
import { pieceDelay, scoopTime } from '../../src/scoop-motion.js'
import { volume } from '../../src/drinks.js'
function setup(h) {
  const s = fresh()
  prepareFive(s)
  s.hands[h] = cup()
  const cam = new T.PerspectiveCamera()
  const cups = [new T.Group(), new T.Group()]
  cam.add(...cups)
  cups[h].position.set(h ? 0.23 : -0.23, -0.31, -0.58)
  const chunks = melonChunks(cups[h])
  const show = pulpView(cups[h], chunks)
  const mock = (...args) => {
    const m = new T.Group()
    args.at(-1).add(m)
    return m
  }
  const scoop = fruitScoop(cam, mock, mock)
  return {
    s,
    cups,
    show,
    chunks,
    scoop,
    draw: (state) => scoop(state, cups, state.hands),
  }
}
for (const h of [0, 1])
  test(
    '持杯手 ' + h + '，另一手翻勺，四块瓜连续离勺并落杯，读档只扣一份',
    () => {
      const { s, show, chunks, draw } = setup(h)
      s.layout.加瓜 = '后台'
      s.offsets = { 加瓜: 3 }
      const date = s.fruitDates[0]
      act(s, '加瓜', h)
      const t = restore(JSON.parse(JSON.stringify(s)))
      const c = t.hands[h]
      assert.deepEqual(c.dropFruit.bin, [2.3, 3.21])
      assert.equal(c.until, date)
      const at = c.dropFruit.at
      for (let j = 0; j < 4; j++) {
        t.time = at + scoopTime + j * pieceDelay - 1e-7
        const { hand, model } = draw(t)
        assert.equal(hand, 1 - h)
        const serving = model.children.slice(-4)
        const before = serving[j].getWorldPosition(new T.Vector3())
        t.time += 2e-7
        draw(t)
        show(t, c, 0)
        assert.equal(serving.filter((m) => m.visible).length, 3 - j)
        assert.equal(chunks.filter((m) => m.visible).length, 1 + j)
        assert.ok(
          chunks[j].getWorldPosition(new T.Vector3()).distanceTo(before) < 1e-5,
        )
      }
      tick(t, 0.5)
      show(t, c, 0)
      assert.ok(chunks.every((m) => m.position.y < 0.09))
      assert.equal(draw(t), undefined)
      act(t, '加瓜', h)
      assert.equal(c.dropFruit.at, at)
      assert.equal(t.melon, 4)
      assert.equal(volume(c), 100)
    },
  )
test('换手、放杯或直接暴锤都能打断瓜勺，杯内仍是一份', () => {
  const { s, draw, chunks, show } = setup(0)
  act(s, '加瓜', 0)
  tick(s, 0.1)
  assert.equal(draw(s).hand, 1)
  act(s, 2, 0)
  assert.equal(draw(s), undefined)
  act(s, 2, 1)
  assert.equal(draw(s), undefined)
  act(s, '暴锤', 1)
  const c = s.hands[1]
  show(s, c, 0)
  assert.equal(chunks.filter((m) => m.visible).length, 3)
  assert.equal(volume(c), 100)
  assert.equal(s.melon, 4)
})
test('另一手占用或脏手不伸手取勺，满杯拒绝加瓜没有虚假落料', () => {
  for (const dirty of [false, true]) {
    const { s, draw } = setup(1)
    if (dirty) s.clean.hands[0] = true
    else s.hands[0] = cup()
    s.hands[1].tea = 401
    act(s, '加瓜', 1)
    assert.equal(s.hands[1].dropFruit, undefined)
    assert.equal(s.melon, 5)
    s.hands[1].tea = 0
    act(s, '加瓜', 1)
    assert.ok(s.hands[1].fruit)
    assert.equal(s.hands[1].dropFruit.bin, undefined)
    assert.equal(draw(s), undefined)
  }
})

for (const seat of [0, 1])
  test('联机' + seat + '席舀瓜，中途同侧递接不重拿勺、不重复扣料', () => {
    const { s: original, cups, scoop } = setup(0)
    const s = room(original)
    s.positions = [
      { x: -2.4, z: 1.1, yaw: 0 },
      { x: -1.4, z: 1.1, yaw: 0 },
    ]
    const [from, to] = seat ? [s.partner, s] : [s, s.partner]
    from.hands[0] = cup()
    to.hands[0] = null
    const dirty = (i) => (i ? s.partner.dirty : s.clean.hands)
    dirty(1 - seat)[1] = true
    const before = s.melon
    assert.match(command(s, seat, { id: '加瓜', h: 0 }), /鲜瓜一份/)
    assert.equal(from.hands[0].dropFruit.seat, seat)
    tick(s, 0.1)
    assert.equal(scoop(s, cups, from.hands, seat, dirty(seat)).hand, 1)
    assert.equal(scoop(s, cups, from.hands, seat, dirty(1 - seat)), undefined)
    s.positions[0].yaw = -Math.PI / 2
    s.positions[1].yaw = Math.PI / 2
    const pass = handoffs(s, () => true)
    pass.use(seat, 0)
    pass.use(1 - seat, 0, pass.view(1 - seat).seq)
    dirty(1 - seat)[1] = false
    assert.equal(volume(to.hands[0]), 100)
    assert.equal(scoop(s, cups, to.hands, 1 - seat, dirty(1 - seat)), undefined)
    assert.equal(scoop(s, cups, from.hands, seat, dirty(seat)), undefined)
    pass.use(1 - seat, 0)
    pass.use(seat, 0, pass.view(seat).seq)
    assert.equal(volume(from.hands[0]), 100)
    assert.equal(scoop(s, cups, from.hands, seat, dirty(seat)), undefined)
    assert.equal(s.melon, before - 1)
  })
