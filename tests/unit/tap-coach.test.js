import { room, command } from "../../src/coop.js"
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { fresh, act, tick, restore, easeTap, holdTap, releaseTap } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { melonLine, melonPrompt, rememberLatePour } from '../../src/tap-coach.js'
import { tapView } from '../../src/tap-view.js'

const melon = () => ({
  ...cup(),
  fruit: true,
  hits: 4,
  label: { drink: 'melon', id: 4, n: 3 },
})
test('跟单看实际杯底。夹线、茶流和液面一起校准，撤杯落垫，关阀消失', () => {
  const scene = new Scene()
  const view = tapView(scene)
  const [jet, a, b, cue] = scene.children
  const s = fresh()
  const c = (s.slots[1] = melon())
  s.open = true
  for (const ml of [0, 150, 290, 300, 330, 340]) {
    c.tea = ml
    const y = (ml + 100) * 0.0004
    view.level(y)
    view.update(s, true)
    assert.ok(Math.abs(jet.position.y - jet.scale.y / 2 - 0.953 - y) < 1e-8)
    assert.ok(cue.visible)
    assert.equal(a.visible, ml > 0)
    assert.equal(b.visible, a.visible)
    assert.equal(
      cue.children[0].material.color.getHex(),
      ml < 290 ? 0xffd34a : ml <= 330 ? 0x3effa8 : 0xff4223,
    )
  }
  for (const change of [
    { ice: 1 },
    { milk: 10 },
    { sugar: 1 },
    { lemon: true },
    { hits: 3 },
    { pearls: 1 },
    { lid: true },
  ])
    assert.ok(!melonLine({ ...c, ...change }, 300))
  view.update(s, false)
  assert.ok(!cue.visible)
  c.lid = true
  view.update(s, true)
  assert.ok(!a.visible && !cue.visible)
  assert.ok(Math.abs(jet.position.y - jet.scale.y / 2 - 1.254) < 1e-8)
  s.slots[1] = null
  view.update(s, true)
  assert.ok(Math.abs(jet.position.y - jet.scale.y / 2 - 0.953) < 1e-8)
  s.open = false
  view.update(s, true)
  assert.ok(!jet.visible)
})

test('补做只认同单同杯，细流仍要自己关，慢半秒也在容差内', () => {
  let s = fresh()
  const lost = melon()
  lost.tea = 330
  rememberLatePour(s, lost)
  assert.ok(!s.ledger.lastHeavyTea)
  lost.tea = 360
  rememberLatePour(s, lost)
  s = restore(JSON.parse(JSON.stringify(s)))
  const c = (s.slots[1] = melon())
  s.tea = 900
  s.teaDate = 120
  assert.match(melonPrompt(s, c), /360 ml/)
  for (const label of [
    { id: 5, n: 3 },
    { id: 4, n: 2 },
  ])
    assert.doesNotMatch(melonPrompt(s, { ...c, label }), /上杯/)
  act(s, '茶阀', 0)
  tick(s, 3)
  assert.match(melonPrompt(s, c), /Shift/)
  act(s, '小流量', 0)
  tick(s, 2.4)
  assert.match(melonPrompt(s, c), /关水/)
  tick(s, 0.5)
  assert.ok(s.open)
  act(s, '茶阀', 0)
  assert.ok(c.tea > 300 && c.tea < 330)
  assert.ok(Math.abs(s.tea + c.tea - 900) < 1e-6)
})

test('双珠按实际杯底移动夹线，斜看仍对准近侧，浮冰和不适用茶底不画线', () => {
  const scene = new Scene()
  const view = tapView(scene)
  const cue = scene.children[3]
  const s = fresh()
  const label = { id: 4, n: 1, drink: 'boba', extraPearls: true }
  const c = (s.slots[1] = { ...cup(), label, tea: 60 })
  const eye = { x: 1, z: 1.27 }
  for (const [pearls, milk, sugar, target] of [
    [0, 0, 0, 180],
    [2, 0, 0, 270],
    [2, 130, 1, 410],
  ]) {
    Object.assign(c, { pearls, milk, sugar })
    view.update(s, true, eye)
    assert.equal(cue.visible, true)
    assert.equal(cue.rotation.y, Math.PI / 4)
    assert.equal(cue.position.y, 0.953 + target * 0.0004)
    assert.equal(cue.children[0].scale.y, 20 / 30)
  }
  for (const patch of [
    { ice: 1 },
    { lid: true },
    { dose: {} },
    { label: { ...label, void: true } },
    { label: { drink: 'blackPearl' } },
    { label: { drink: 'snow' } },
    { fruit: true, hits: 2 },
  ]) {
    s.slots[1] = { ...c, ...patch }
    view.update(s, true, eye)
    assert.equal(cue.visible, false)
  }
  s.slots[1] = c
  s.auto = true
  view.update(s, true)
  assert.equal(cue.visible, false)
})

test('按住红阀占空手，恢复时松手，常开阀仍常开', () => {
  const s = fresh()
  s.tea = 3000
  s.teaDate = 360
  s.slots[1] = melon()
  s.hands[0] = cup()
  holdTap(s, 0, 0)
  assert.equal(s.open, false)
  holdTap(s, 0, 1, true)
  assert.deepEqual(s.tapGrip, { seat: 0, h: 1 })
  tick(s, 0.5)
  assert.ok(Math.abs(s.slots[1].tea - 12) < 0.01)
  assert.equal(restore(structuredClone(s)).open, false)
  assert.equal(releaseTap(s, 1), false)
  assert.equal(releaseTap(s, 0), true)
  assert.equal(releaseTap(s, 0), false)
  act(s, '茶阀', 1)
  assert.equal(restore(structuredClone(s)).open, true)
  act(s, '茶阀', 1)
  s.auto = true
  holdTap(s, 0, 1)
  assert.equal(s.open, false)
})

test('搭档关阀重开后，原操作者松手不能关掉新茶流', () => {
  const s = room()
  s.tea = 3000
  s.teaDate = 360
  const lever = { id: '茶阀', h: 0, tapDown: true }
  command(s, 0, lever)
  assert.equal(s.tapSeat, 0)
  assert.equal(easeTap(s, 1), false)
  assert.equal(easeTap(s, 0), true)
  assert.equal(easeTap(s, 0), false)
  assert.ok(s.open && s.trickle)
  command(s, 1, { ...lever, tapDown: false })
  assert.equal(s.open, false)
  command(s, 1, { ...lever, id: '小流量' })
  assert.equal(releaseTap(s, 0), false)
  assert.equal(s.tapGrip.seat, 1)
  assert.equal(s.tapSeat, 1)
  assert.ok(s.open && s.trickle)
})
