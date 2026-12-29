import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { pourPractice, valveRepeats } from '../../src/pour-practice.js'
const cam = { position: { x: 0.22, z: 1.4 }, rotation: { x: -0.2, y: 0.12 } }
function setup() {
  const s = fresh()
  s.tea = 3000
  s.teaDate = 360
  s.slots[1] = {
    ...cup(),
    fruit: true,
    hits: 4,
    label: { drink: 'melon', id: 2, n: 1 },
  }
  return s
}
function click(s, p, id = '茶阀') {
  p.before(id)
  act(s, id, 0)
  return p.sample()
}

test('分两次补过量，练习从第一次开阀前开始，视角随现场走，隔日不再提供', () => {
  const s = setup()
  const p = pourPractice(s, cam)
  const pose = s.stance
  click(s, p)
  tick(s, 3)
  click(s, p)
  assert.equal(p.missed(), null)
  click(s, p, '小流量')
  tick(s, 4)
  assert.equal(p.missed(), null)
  assert.match(click(s, p), /Esc/)
  assert.equal(s.stance, pose)
  const miss = p.missed()
  assert.equal(miss.amount, 336)
  const start = restore(JSON.parse(miss.raw))
  assert.equal(start.tea, 3000)
  assert.equal(start.open, false)
  assert.equal(start.slots[1].tea, 0)
  assert.equal(start.stance.pitch, -0.2)
  assert.equal(start.stance.x, 0.22)
  s.slots[1] = null
  p.sample()
  assert.equal(p.missed(), miss)
  s.day++
  assert.equal(p.missed(), null)
})

test('试做量按容差核对，另一个同签杯不能覆盖，改小流量不算关阀', () => {
  const s = setup()
  const p = pourPractice(s, cam, true)
  click(s, p)
  tick(s, 3)
  click(s, p, '小流量')
  assert.equal(p.result(), undefined)
  tick(s, 1.25)
  click(s, p)
  assert.match(p.result(), /270 ml · 茶量合格/)
  s.slots[1] = setup().slots[1]
  p.sample()
  click(s, p)
  tick(s, 4.5)
  click(s, p)
  assert.match(p.result(), /270 ml/)
  assert.equal(p.missed(), null)
})

test('自动阀、失效签、脏杯、已过期杯或中途抽杯不产生关阀练习', () => {
  for (const update of [
    (s) => (s.auto = true),
    (s) => (s.slots[1].label.void = true),
    (s) => (s.slots[1].tainted = true),
    (s) => (s.slots[1].until = 0),
    () => {},
  ]) {
    const s = setup()
    update(s)
    const p = pourPractice(s, cam)
    click(s, p)
    tick(s, 4.5)
    if (
      !s.auto &&
      !s.slots[1].label.void &&
      !s.slots[1].tainted &&
      s.slots[1].until !== 0
    )
      s.slots[1] = null
    p.sample()
    if (s.open) click(s, p)
    assert.equal(p.missed(), null)
  }
})

test('原位重练还原整店且不换世界根对象，补茶算同一杯，连中按真实容差计', () => {
  const s = setup()
  const original = structuredClone(s)
  const p = valveRepeats(s, cam, true)
  assert.equal(p.repeat(), false)
  for (const [seconds, count, hits] of [
    [3.75, 1, 1],
    [3.5, 2, 2],
    [4.127, 3, 0],
    [3, 4, 1],
  ]) {
    click(s, p)
    tick(s, seconds)
    assert.equal(p.repeat(), false)
    click(s, p)
    if (seconds === 3) {
      click(s, p, '小流量')
      tick(s, 2.5)
      click(s, p)
    }
    if (seconds === 4.127) assert.match(p.result(), /超过 330 ml/)
    assert.equal(
      p.summary(),
      '练了 ' + count + ' 杯 · 连续 ' + hits + ' 杯茶量合格',
    )
    s.ledger.extra = 'this run'
    s.book.reviews.push({ guest: 'tester' })
    s.extra = true
    assert.ok(p.repeat())
    assert.equal(p.repeat(), false)
    assert.deepEqual(s, original)
  }
  click(s, p)
  tick(s, 4)
  click(s, p)
  click(s, p, '取杯')
  assert.equal(p.repeat(), false)
})
