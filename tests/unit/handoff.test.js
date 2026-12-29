import test from 'node:test'
import assert from 'node:assert/strict'
import { asSeat, room } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { handoffs, reach, handoffHint } from '../../src/handoff.js'
import { act, tick } from '../../src/shop.js'

function pair() {
  const s = room()
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  s.hands[0] = {
    ...cup(),
    tea: 320,
    ice: true,
    iceAt: [0],
    until: 56,
    label: { id: 2, n: 1 },
  }
  return { s, p: handoffs(s, () => true) }
}
test('双向交接须确认，保留原杯、冰龄与期限，不能二次领取', () => {
  const { s, p } = pair(),
    original = s.hands[0]
  p.use(0, 0)
  const o = p.view(1)
  assert.equal(o.mine, false)
  assert.equal(p.view(0).mine, true)
  assert.equal(reach({ ...s, offer: o }, 0, false), 0)
  tick(s, 0.2)
  assert.equal(reach({ ...s, offer: o }, 0, false), 1)
  p.use(1, 1, o.seq)
  assert.equal(s.partner.hands[1], original)
  assert.equal(s.hands[0], null)
  assert.match(p.use(1, 0, o.seq), /取消/)
  p.use(1, 1)
  p.use(0, 1, p.view(0).seq)
  assert.equal(s.hands[1], original)
  assert.deepEqual(original.iceAt, [0])
  assert.equal(original.until, 56)
  assert.deepEqual(s.partner.hands, [null, null])
})
test('交接双方都需要干净的手，出料中、占手、搬台均不能换手', () => {
  const { s, p } = pair()
  s.clean.hands[0] = true
  assert.match(p.use(0, 0), /洗/)
  s.clean.hands[0] = false
  s.hands[0].dose = {}
  assert.match(p.use(0, 0), /结束/)
  delete s.hands[0].dose
  p.use(0, 0)
  const seq = p.view(1).seq
  s.partner.dirty[1] = true
  assert.match(p.use(1, 1, seq), /洗/)
  s.partner.hands[0] = cup()
  assert.match(p.use(1, 0, seq), /空手/)
  s.moving = '加冰'
  assert.equal(p.view(1), null)
  assert.equal(s.hands[0].tea, 320)
})
test('离开、转身、到期、超时、换物、断线都撤回；旧确认不得拿到下一件', () => {
  for (const change of [
    (s) => (s.positions[0].x = -2),
    (s) => (s.positions[1].yaw = 0),
    (s) => (s.hands[0].until = 0),
    (s) => tick(s, 6),
    (s) => (s.hands[0] = cup()),
    (s) => (s.hands[0].label.void = true),
  ]) {
    const { s, p } = pair()
    p.use(0, 0)
    const seq = p.view(1).seq
    change(s)
    assert.equal(p.view(1), null)
    assert.ok(s.hands[0])
    assert.equal(s.partner.hands[0], null)
    assert.notEqual(p.use(1, 0, seq), '接到 开口杯')
  }
  const { s, p } = pair()
  p.use(0, 0)
  const old = p.view(1)
  p.cancel()
  s.hands[0] = { tool: '茶包', litres: 2 }
  p.use(0, 0)
  assert.match(p.use(1, 0, old.seq), /取消/)
  assert.equal(s.hands[0].litres, 2)
  assert.notEqual(p.view(1).seq, old.seq)
  assert.equal(handoffs(s, () => true).view(0), null)
})
test('奶盒递接不重置离柜时长，超时不能再递，双手箱不拆开', () => {
  const { s, p } = pair()
  s.hands[0] = { tool: '奶盒', through: 3, exposed: 88 }
  p.use(0, 0)
  tick(s, 1)
  p.use(1, 0, p.view(1).seq)
  assert.equal(s.partner.hands[0].exposed, 89)
  tick(s, 1)
  assert.match(p.use(1, 0), /可用/)
  s.hands = [{ tool: '瓜箱' }, { tool: '托箱' }]
  assert.match(p.use(0, 1), /只能/)
  assert.match(p.use(0, 0), /只能/)
})

test('空袋、半袋和封袋原样递接，双手拿满时不会挤走物品', () => {
  for (const loaded of [0, 1, 2]) {
    const { s, p } = pair()
    const bag = {
      tool: '打包袋',
      cups: Array.from({ length: loaded }, (_, i) => ({
        ...s.hands[0],
        lid: true,
        label: { id: 2, n: i + 1 },
      })),
      straws: loaded,
      sealed: loaded === 2,
    }
    s.hands[0] = bag
    assert.equal(p.use(0, 0), '')
    const offer = p.view(1)
    assert.match(
      offer.name,
      loaded === 0
        ? /空打包袋/
        : loaded === 1
          ? /#2 1 杯 · 未封袋/
          : /#2 2 杯 · 已封袋/,
    )
    s.partner.hands = [cup(), cup()]
    assert.match(p.use(1, 1, offer.seq), /空手/)
    s.partner.hands[1] = null
    s.partner.dirty[1] = true
    assert.match(p.use(1, 1, offer.seq), /洗干净/)
    s.partner.dirty[1] = false
    assert.match(p.use(1, 1, offer.seq), /接到/)
    assert.equal(s.partner.hands[1], bag)
    assert.equal(s.hands[0], null)
    assert.match(p.use(1, 0, offer.seq), /取消/)
  }
})

test('整袋递出后有一杯过期、退杯或撤单，确认失效，原袋留在递出手', () => {
  for (const change of [
    (s, c) => tick(s, 1),
    (_, c) => (c.tainted = '退杯'),
    (_, c) => (c.label.void = true),
  ]) {
    const { s, p } = pair()
    const second = {
      ...s.hands[0],
      lid: true,
      until: 1,
      label: { id: 2, n: 2 },
    }
    const bag = {
      tool: '打包袋',
      sealed: true,
      straws: 2,
      cups: [{ ...s.hands[0], lid: true }, second],
    }
    s.hands[0] = bag
    p.use(0, 0)
    const { seq } = p.view(1)
    change(s, second)
    assert.match(p.use(1, 1, seq), /取消/)
    assert.match(p.use(0, 0), /异常杯/)
    assert.equal(s.hands[0], bag)
    assert.equal(s.partner.hands[1], null)
  }
})

test('递袋先给袋底留位置，确认前挤到一起则取消，小杯仍可接', () => {
  const { s, p } = pair()
  const bag = { tool: '打包袋', cups: [] }
  s.hands[0] = bag
  p.use(0, 0)
  const seq = p.view(1).seq
  s.positions[1].x = 0.02
  assert.match(p.use(1, 0, seq), /取消/)
  assert.match(handoffHint(s), /退半步/)
  assert.match(p.use(0, 0), /退半步/)
  assert.equal(s.hands[0], bag)
  s.hands[1] = cup()
  p.use(0, 1)
  assert.ok(p.view(1))
})

test('接瓜盒交给前台，期限随瓜入杯，空盒回到砧板', () => {
  const { s, p } = pair()
  s.prep.catchDates = [75]
  act(s, '接瓜盒', 1)
  p.use(0, 1)
  assert.match(p.view(1).name, /接瓜盒 · 1 份/)
  p.use(1, 0, p.view(1).seq)
  s.partner.hands[1] = cup()
  asSeat(s, 1, () => act(s, '手中加瓜', 0))
  assert.equal(s.partner.hands[1].until, 75)
  p.use(1, 0)
  p.use(0, 1, p.view(0).seq)
  assert.equal(s.hands[1].count, 0)
  assert.ok(!s.hands[1].tip)
  assert.match(act(s, '接瓜盒', 1), /已放稳/)
  assert.deepEqual(s.prep.catchDates, [])
})
test('瓜盆要留身位，伸手途中最早一份到期则整盆留在原手', () => {
  const { s, p } = pair()
  s.melon = 2
  s.fruitDates = [1, 50]
  act(s, '瓜盆', 1)
  s.positions[1].x = 0.1
  assert.match(p.use(0, 1), /退半步/)
  s.positions[1].x = 0.65
  p.use(0, 1)
  const ack = p.view(1).seq
  tick(s, 1)
  assert.match(p.use(1, 1, ack), /取消/)
  assert.match(p.use(0, 1), /到期/)
  assert.deepEqual(s.hands[1].dates, [1, 50])
  assert.equal(s.partner.hands[1], null)
})
test('交棒递勺后搭档双槽送洗，不能脏手接或重复领', () => {
  const { s, p } = pair()
  s.hands[0] = null
  s.clean.scoop = 'dirty'
  s.clean.rod = true
  act(s, '捣棒', 0)
  act(s, '加瓜', 1)
  for (const h of [0, 1]) {
    p.use(0, h)
    const ack = p.view(1).seq
    s.partner.dirty[h] = true
    assert.match(p.use(1, h, ack), /洗干净/)
    s.partner.dirty[h] = false
    assert.match(p.use(1, h, ack), /接到/)
    assert.match(p.use(1, h, ack), /取消/)
  }
  asSeat(s, 1, () => {
    for (const h of [0, 1]) act(s, '清洗站', h)
  })
  assert.ok(s.clean.cycle && s.clean.scoopWash)
  tick(s, 2.5)
  assert.ok(!s.clean.rod && !s.clean.scoop)
  assert.deepEqual(s.partner.hands, [null, null])
})

test('手递冰桶接满五格，单格补斗、交还与存档不刷新冰龄', () => {
  const { s, p } = pair()
  s.ice.bin = 3
  s.ice.reserveAges = [52, 30, 10]
  act(s, '制冰机', 1)
  const peer = (id, h = 0) => asSeat(s, 1, () => act(s, id, h))
  peer('冰斗')
  peer('冰斗扩格')
  p.use(0, 1)
  const request = p.view(1)
  assert.match(request.name, /冰桶 ×9/)
  assert.match(p.use(1, 1, request.seq), /接到/)
  peer('桶内装冰')
  peer('单格桶内装冰')
  assert.equal(s.partner.hands[1].count, 4)
  assert.equal(s.partner.hands[0].count, 5)
  p.use(1, 0)
  assert.match(p.view(0).name, /5\/5 格/)
  p.use(0, 1, p.view(0).seq)
  const t = room(structuredClone(s))
  assert.equal(t.hands[1].extra, true)
  t.hands[0] = cup()
  act(t, '手中加冰', 1)
  assert.deepEqual(t.hands[0].iceAt, [-52])
  assert.deepEqual(t.hands[1].iceAt, [null, -30, -10, 0, 0])
  assert.equal(t.ice.reserve, 15)
  assert.equal(t.partner.hands[1].count, 4)
  assert.equal(t.partner.hands[0], null)
  assert.match(
    asSeat(t, 1, () => act(t, '冰斗', 0)),
    /搭档/,
  )
})

test('面对面递冰须留出桶身，握手中融尽不换手，滤水后只记一次损耗', () => {
  for (const tool of ['冰桶', '冰斗']) {
    const { s, p } = pair()
    s.ice.bin = 3
    s.ice.reserveAges = [119, 40]
    if (tool === '冰斗') act(s, '冰斗', 1)
    act(s, '制冰机', 1)
    const item = s.hands[1]
    s.positions[1].x = 0.08
    assert.match(p.use(0, 1), /退半步/)
    s.positions[1].x = 0.65
    p.use(0, 1)
    const seq = p.view(1).seq
    tick(s, 1.1)
    assert.match(p.use(1, 0, seq), /取消/)
    assert.equal(s.hands[1], item)
    assert.equal(s.partner.hands[0], null)
    assert.match(p.use(0, 1), /滤掉|排水/)
    act(s, tool === '冰斗' ? '冰斗排水' : '加冰', 1)
    assert.equal(s.ledger.wasteIce, 1)
    if (tool === '冰斗') {
      p.use(0, 1)
      p.use(1, 0, p.view(1).seq)
      assert.deepEqual(s.partner.hands[0].iceAt, [null, -40, 0, 0])
    } else assert.equal(s.ice.bin, 11)
    assert.equal(s.ledger.wasteIce, 1)
  }
})
test('干珠盒只装下两袋，余袋递给搭档退回，交接中不得重订', () => {
  const { s, p } = pair()
  s.hands[0] = null
  s.dry = { count: 4, consigned: 4, eta: 0, dock: 4 }
  act(s, '收干珠', 0)
  act(s, '干珠架', 0)
  assert.equal(s.hands[0].count, 2)
  p.use(0, 0)
  const offer = p.view(1)
  assert.match(p.use(1, 1, offer.seq), /干珠盒 2 袋/)
  const cash = s.money
  act(s, '订干珠', 0)
  assert.equal(s.money, cash)
  asSeat(s, 1, () => act(s, '收干珠', 1))
  assert.deepEqual(s.dry, { count: 6, consigned: 4, eta: 0, dock: 2 })
  assert.equal(s.partner.hands[1], null)
})

test('贴近时只推荐能接的手，换手不复制杯，短暂动作随原杯失效', () => {
  const { s, p } = pair()
  s.positions[1].x = s.positions[0].x + 0.56
  p.use(0, 0)
  const offer = p.view(1)
  const hint = () => asSeat(s, 1, () => handoffHint({ ...s, offer }))
  assert.match(hint(), /空手 U 右接/)
  assert.match(p.use(1, 0, offer.seq), /退半步/)
  s.partner.hands[1] = cup()
  assert.match(hint(), /退半步/)
  s.partner.hands[1] = null
  s.partner.dirty[0] = true
  s.partner.dirty[1] = true
  assert.match(hint(), /洗净/)
  s.partner.dirty[1] = false
  tick(s, 0.21)
  p.use(1, 1, offer.seq)
  assert.equal(p.catchView().start, 1)
  s.partner.hands[1] = cup()
  assert.equal(p.catchView(), null)
})

test('右后柜角挡住递杯时双方收到提示，走入死角撤回原杯', () => {
  const { s, p } = pair()
  const original = s.hands[0]
  p.use(0, 0)
  const offer = p.view(1)
  s.positions = [
    { x: 2.4, z: 2.59, yaw: -Math.PI * 0.75 },
    { x: 3.31, z: 3.3, yaw: Math.PI * 0.25 },
  ]
  assert.match(handoffHint(s), /柜角/)
  assert.equal(p.view(1), null)
  assert.match(p.use(0, 0), /柜角/)
  assert.equal(s.hands[0], original)
  assert.equal(original.tea, 320)
  s.positions[1].z = 2.59
  assert.match(p.use(1, 1, offer.seq), /取消/)
  assert.equal(s.partner.hands[1], null)
  p.use(0, 0)
  p.use(1, 1, p.view(1).seq)
  assert.equal(s.partner.hands[1], original)
})

test('柜角也挡住工具、原料和打包袋，回到走道后须重新递出', () => {
  for (const item of [
    { tool: '瓜盆', count: 2, dates: [60, 90] },
    { tool: '瓜勺' },
    { tool: '捣棒' },
    { tool: '茶包' },
    { tool: '打包袋', cups: [{ ...cup(), lid: true, label: { id: 7, n: 1 } }] },
  ]) {
    const { s, p } = pair()
    s.hands[0] = item
    p.use(0, 0)
    const offer = p.view(1)
    assert.ok(offer, item.tool)
    const lane = s.positions
    s.positions = [
      { x: 2.4, z: 2.59, yaw: -Math.PI * 0.75 },
      { x: 3.31, z: 3.3, yaw: Math.PI * 0.25 },
    ]
    assert.match(handoffHint(s), /柜角/)
    assert.equal(p.view(1), null)
    assert.match(p.use(0, 0), /柜角/)
    s.positions = lane
    assert.match(p.use(1, 1, offer.seq), /取消/)
    assert.equal(s.hands[0], item)
    p.use(0, 0)
    p.use(1, 1, p.view(1).seq)
    assert.equal(s.partner.hands[1], item)
  }
})
