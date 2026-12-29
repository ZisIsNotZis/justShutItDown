import { room, command } from '../../src/coop.js'
import { lidTicket } from '../../src/lid-feed.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh } from 'three'
import { pressPose, snapLid } from '../../src/lid-motion.js'
import { guide } from '../../src/guide.js'
import { act, fresh, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { feedBlock } from '../../src/lid-feed.js'
import { reopen } from '../../src/lids.js'

function lineUp(h) {
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, { qty: 4, left: 4, drink: 'melon', ice: true })
  s.printer.roll = []
  for (let n = 1; n <= 4; n++)
    s.slots[8 + n] = {
      ...cup(),
      tea: 300,
      fruit: true,
      hits: 4,
      ice: true,
      until: 150,
      label: { id: o.id, n, qty: 4, drink: 'melon', ice: true },
    }
  act(s, '封杯', h)
  return s
}
test('盖摞按杯排提示，少冰、错签或失效就截断，余一盖不再指向两杯', () => {
  const s = lineUp(1)
  assert.equal(guide(s)[0], 9)
  assert.match(guide(s)[1], /右键.*1 号 扫到 4 号/)
  const c = s.slots[11]
  c.ice = false
  assert.match(guide(s)[1], /扫到 2 号/)
  c.ice = true
  c.label.extraPearls = true
  assert.match(guide(s)[1], /扫到 2 号/)
  delete c.label.extraPearls
  c.until = 0
  assert.match(guide(s)[1], /扫到 2 号/)
  s.hands[1].count = 1
  assert.doesNotMatch(guide(s)[1], /扫到/)
  act(s, 9, 1)
  assert.equal(s.hands[1], null)
})
test('左右落盖镜像，落沿前不穿杯，取走和恢复不重播，揭盖后清姿态', () => {
  const lid = snapLid(new Mesh())
  assert.equal(lid.geometry, snapLid(new Mesh()).geometry)
  for (const h of [0, 1]) {
    let s = lineUp(h)
    act(s, 9, h)
    s = restore(structuredClone(s))
    const c = s.slots[9]
    assert.ok(c.lid)
    const side = h ? 1 : -1
    for (let i = 0; i < 105; i++) {
      pressPose(lid, c, s.time + i / 1000)
      assert.equal(Math.sign(lid.position.x), side)
      assert.ok(
        lid.position.y - 0.107 * Math.abs(Math.sin(lid.rotation.z)) >=
          0.29 - 1e-8,
      )
    }
    pressPose(lid, c, s.time + 0.12)
    assert.ok(lid.position.y < 0.29)
    pressPose(lid, c, s.time + 0.18)
    assert.deepEqual(lid.position.toArray(), [0, 0.29, 0])
    assert.equal(lid.rotation.z, 0)
    act(s, '封杯', h)
    act(s, 9, h)
    reopen(s, h)
    assert.equal(c.pressedLidAt, undefined)
    assert.equal(c.lidSide, undefined)
  }
})
test('压盖不抢热垫末段，也不封已化冰沙和仍有余温的冷饮', () => {
  const s = fresh()
  const hot = {
    ...cup(),
    tea: 240,
    milk: 130,
    coolAt: 45,
    label: { drink: 'warmLatte' },
  }
  assert.match(feedBlock(s, hot), /没混匀/)
  hot.heatMix = 1
  assert.equal(feedBlock(s, hot), undefined)
  const cold = { ...cup(), tea: 380, coolAt: 2, label: { drink: 'jasmine' } }
  assert.match(feedBlock(s, cold), /还是热/)
  const slush = {
    ...cup(),
    fruit: true,
    hits: 4,
    blended: true,
    ice: 3,
    tea: 150,
    label: { drink: 'slush', ice: true },
    slushUntil: 0,
  }
  assert.match(feedBlock(s, slush), /化了/)
  slush.slushUntil = 4
  assert.equal(feedBlock(s, slush), undefined)
})
test('联机按签扣盖复核原签和实料，搭档改杯后旧操作不耗盖', () => {
  const s = room(lineUp(1))
  s.positions[0].x = 1.08
  const c = s.slots[9]
  const key = lidTicket(s, c)
  const press = () =>
    command(s, 0, { id: 9, h: 1, expectedTool: '杯盖', lidPass: key })
  c.ice = false
  assert.match(press(), /有变/)
  c.ice = true
  c.label.n = 3
  assert.match(press(), /有变/)
  c.label.n = 1
  assert.equal(s.hands[1].count, 5)
  assert.match(press(), /扣紧/)
  assert.match(press(), /有变/)
  assert.equal(s.hands[1].count, 4)
})
