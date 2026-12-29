import { closingGuide } from '../../src/closing-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { teaRackSpace, teaLitres } from '../../src/tea-stock.js'
import { tasks } from '../../src/hygiene.js'
import { cup } from '../../src/prep.js'
function loaded(s = fresh(), n = 3) {
  s.money = 300
  act(s, '自动提篮', 0)
  act(s, '装预投仓', 0)
  for (let i = 0; i < n; i++) act(s, '小茶包', 0)
  act(s, '预投茶包', 0)
  assert.equal(s.loader.packet.litres, n)
  return s
}
test('冷机预投跨帧、长步和读档，实际取水才消耗茶包和货款', () => {
  for (const n of [1, 2, 3]) {
    for (const frames of [1, 500]) {
      let s = loaded(fresh(), n)
      assert.equal(teaRackSpace(s), 0)
      assert.equal(s.money, 216)
      act(s, '烧水机', 0)
      for (let i = 0; i < frames; i++) tick(s, (n * 2 + 4) / frames)
      s = restore(JSON.parse(JSON.stringify(s)))
      assert.ok(Math.abs(s.brew - 4) < 1e-7)
      tick(s, 4)
      assert.equal(s.tea, n * 1000)
      assert.equal(s.money, 216 - n)
      assert.equal(s.ledger.water, n)
      assert.equal(teaRackSpace(s), n)
      assert.deepEqual(s.ledger.preloaded, { batches: 1, litres: n })
      assert.equal(s.liftMeter.cycles, 1)
    }
  }
})
test('开关停补、湿茶包和冲洗都卡住预投，主桶余茶不弃，尾流结束才开始', () => {
  const s = loaded()
  act(s, '烧水机', 0)
  act(s, '补水开关', 0)
  tick(s, 10)
  assert.equal(s.boiler.litres, 0)
  s.leaves.spent = true
  act(s, '补水开关', 0)
  tick(s, 8)
  assert.equal(s.boiler.litres, 4)
  act(s, '取茶渣', 0)
  tick(s, 1)
  assert.equal(s.brew, 0)
  s.tea = 80
  s.teaDate = 150
  tick(s, 5)
  assert.equal(s.tea, 80)
  s.slots[1] = cup()
  act(s, '茶阀', 1)
  tick(s, 3)
  assert.equal(s.brew, 6)
  assert.equal(s.slots[1].tea, 80)
  assert.equal(s.ledger.wasteTea, 0)
})
test('自补优先，预投不挤掉备茶，取回干包可归架收尾', () => {
  const s = loaded()
  act(s, '备茶桶', 0)
  act(s, '空桶自补', 0)
  s.reserve.tea = 1000
  s.reserve.teaDate = 180
  act(s, '烧水机', 0)
  tick(s, 15)
  assert.equal(s.tea, 1000)
  assert.equal(s.brew, 0)
  assert.equal(s.ledger.preloaded, undefined)
  assert.ok(tasks(s).some((t) => t.includes('预投仓')))
  act(s, '取回预投', 1)
  act(s, '茶包', 1)
  assert.equal(teaLitres(s.leaves), 15)
  assert.equal(teaRackSpace(s), 0)
})
test('同一茶包只取一次，脏手不能撤回，不得在预投期间另投一包', () => {
  const s = loaded(room())
  act(s, '茶包', 0)
  act(s, '烧水机', 1)
  s.boiler.litres = 5
  assert.match(act(s, '泡茶', 0), /预投仓/)
  s.partner.dirty[1] = true
  assert.match(command(s, 1, { id: '取回预投', h: 1 }), /洗手/)
  command(s, 1, { id: '取回预投', h: 0 })
  command(s, 0, { id: '取回预投', h: 1 })
  assert.equal(s.partner.hands[0].litres, 3)
  assert.equal(s.hands[1], null)
  assert.equal(teaRackSpace(s), 0)
  tick(s, 9)
  assert.equal(s.tea, 0)
})
test('收尾先撤仓再归架，脏左手改用右手，设备保留到次日', () => {
  const s = loaded()
  act(s, '烧水机', 0)
  s.clean.hands[0] = true
  const [id, text] = closingGuide(s)
  assert.equal(id, '取回预投')
  assert.match(text, /右键/)
  act(s, id, 1)
  assert.equal(closingGuide(s)[0], '茶包')
  act(s, '茶包', 1)
  act(s, '清洗站', 0)
  act(s, '烧水机', 0)
  tick(s, 3)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  assert.ok(s.loader)
  assert.equal(teaLitres(s.leaves), 15)
  assert.equal(s.ledger.preloaded, undefined)
})
