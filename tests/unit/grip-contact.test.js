import test from 'node:test'
import assert from 'node:assert/strict'
import {
  gripTracker,
  changedGrip,
  heldIdentity,
  bindGesture,
  gestureGate,
} from '../../src/grip-contact.js'

test('同款同量换杯拦住延迟动作，原杯变化与另一手独立操作不误拦', () => {
  const id = gripTracker()
  const hands = [{ tea: 50 }, { tea: 0 }]
  const source = { h: 0, sourceGrip: id(hands[0]) }
  const pair = { ...source, receiverGrip: id(hands[1]) }
  assert.equal(heldIdentity({ hands }, 0), hands[0])
  assert.equal(heldIdentity({ gripIds: hands.map(id) }, 0), source.sourceGrip)
  hands[0].tea -= 10
  hands[1].tea += 10
  assert.equal(changedGrip(pair, hands, id), false)
  hands[1] = { ...hands[1] }
  assert.equal(changedGrip(pair, hands, id), true)
  assert.equal(changedGrip(source, hands, id), false)
  hands[0] = { ...hands[0] }
  assert.equal(changedGrip(source, hands, id), true)
  assert.equal(changedGrip({ h: 0, sourceGrip: 0 }, hands, id), true)
})

test('双手动作只认按键那对物品，分茶沿用开始接触时的两手', () => {
  const identify = gripTracker()
  const hands = [{ tool: '瓜盆', count: 4 }, { tea: 0 }]
  const s = { gripIds: hands.map(identify), gripSession: 'a' }
  for (const id of [
    '手中加冰',
    '手中加瓜',
    '手中落珠',
    '手中贴签',
    '手中揭签2',
    '手中捣果',
    '手中捶皮',
    '桶内装冰',
    '双杯回收',
    '双手洗净',
  ]) {
    const packet = { id, h: 0 }
    bindGesture(s, packet)
    assert.equal(changedGrip(packet, hands, identify), false)
    assert.ok(changedGrip(packet, [hands[0], { ...hands[1] }], identify))
    assert.ok(changedGrip(packet, [{ ...hands[0] }, hands[1]], identify))
  }
  const pour = { id: '细倒手中', h: 1, sourceGrip: 8, receiverGrip: 9 }
  bindGesture(s, pour)
  assert.equal(pour.sourceGrip, 8)
  assert.equal(pour.receiverGrip, 9)
})

test('移动不占手势序号，重发、过时、跨连接的落棒不补打', () => {
  const accept = gestureGate('a')
  const hit = { id: '手中捣果', h: 0, poseSequence: 5, gripSession: 'a' }
  assert.ok(accept({ poseSequence: 10 }))
  assert.ok(accept(hit))
  assert.ok(!accept(hit))
  assert.ok(!accept({ ...hit, poseSequence: 4 }))
  assert.ok(!accept({ ...hit, poseSequence: 50, gripSession: 'b' }))
  assert.ok(accept({ ...hit, poseSequence: 6 }))
  assert.ok(!gestureGate('b')(hit))
})

test('递接只绑定当前手和眼前的交接，空手也有身份', () => {
  const data = { id: '递接', h: 1 }
  bindGesture({ gripIds: [9, 0], offer: { seq: 7 }, gripSession: 'a' }, data)
  assert.equal(data.sourceGrip, 0)
  assert.equal(data.receiverGrip, undefined)
  assert.equal(data.seenOffer, 7)
  assert.equal(data.gripSession, 'a')
})

test('两手独立摇杯互不吞动作，双手合用后拦住两侧旧指令', () => {
  const accept = gestureGate('a')
  const shake = { id: '摇匀', gripSession: 'a' }
  assert.ok(accept({ ...shake, h: 1, poseSequence: 4 }))
  assert.ok(accept({ ...shake, h: 0, poseSequence: 3 }))
  assert.ok(!accept({ ...shake, h: 0, poseSequence: 3 }))
  assert.ok(accept({ ...shake, id: '手中贴签', h: 0, receiverGrip: 7, poseSequence: 8 }))
  assert.ok(!accept({ ...shake, h: 1, poseSequence: 6 }))
})
