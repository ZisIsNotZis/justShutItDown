import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { closingGuide } from '../../src/closing-guide.js'
import { soilRod } from '../../src/hygiene.js'
import { mainSocket, socketStage, washHint } from '../../src/wash-station.js'

function washing(tool) {
  const s = fresh()
  if (tool === '捣棒') {
    soilRod(s)
    act(s, tool, 0)
  } else if (tool === '奶壶') {
    act(s, '定量奶壶', 0)
  } else {
    s.tea = 3000
    s.teaDate = 100
    act(s, '大口阀', 0)
    act(s, '大口阀', 0)
    tick(s, 1)
    act(s, '大口阀', 0)
    act(s, '壶座', 0)
  }
  act(s, '清洗站', 0)
  assert.equal(mainSocket(s), tool)
  return s
}

for (const tool of ['分茶壶', '奶壶', '捣棒'])
  test(tool + '主槽恢复后继续消毒，排水前不能取走，另一手仍可洗手', () => {
    const s = washing(tool)
    const duration = tool === '奶壶' ? 2 : 2.4
    assert.equal(socketStage(s), '冲洗中')
    tick(s, duration * 0.6)
    const r = restore(JSON.parse(JSON.stringify(s)))
    assert.match(washHint(r, '清洗站'), /消毒中/)
    r.clean.hands[1] = true
    act(r, '清洗站', 1)
    assert.equal(r.clean.hands[1], false)
    tick(r, duration * 0.3)
    assert.equal(socketStage(r), '排水中')
    if (tool === '分茶壶') {
      act(r, '取净壶', 0)
      assert.equal(r.hands[0], null)
      assert.equal(r.ledger.wasteTea, 250)
    }
    tick(r, duration * 0.11)
    assert.equal(mainSocket(r), tool === '分茶壶' ? '净壶' : null)
  })

test('普通跟单和收班都能先取净壶再送洗手中捣棒', () => {
  const s = washing('分茶壶')
  soilRod(s)
  act(s, '捣棒', 0)
  assert.match(act(s, '清洗站', 0), /分茶壶清洗中/)
  tick(s, 2.5)
  s.clean.hands[1] = true
  for (const id of ['清洗站', '取净壶', '壶座']) {
    const step = guide(s, undefined, [null, null])
    assert.equal(step[0], id)
    assert.match(step[1], /右键/)
    assert.equal(closingGuide(s)[0], id)
    act(s, id, 1)
  }
  act(s, '清洗站', 0)
  assert.equal(mainSocket(s), '捣棒')
  assert.equal(s.jug.dock.tea, 0)
})
