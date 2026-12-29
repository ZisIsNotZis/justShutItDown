import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { heatWater, prepareFive } from '../../src/simulate-prep.js'
import { firstBatch, openingNote } from '../../src/opening-note.js'

test('开早小抄跟着烧水、浸泡、提篮和切瓜变化，读档后仍能分辨过期', () => {
  const s = fresh()
  assert.equal(openingNote(s), '待烧水 · 待泡茶 · 待切瓜')
  act(s, '烧水机', 0)
  assert.match(openingNote(s), /^烧水中/)
  heatWater(s)
  assert.match(openingNote(s), /^热水3L/)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  assert.match(openingNote(s), /浸泡中/)
  tick(s, 8)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.match(openingNote(t), /快提篮/)
  act(t, '泡茶', 0)
  prepareFive(t)
  assert.match(openingNote(t), /茶已好 · 瓜已切/)
  t.time = Math.max(t.teaDate, t.fruitDates[0])
  assert.match(openingNote(t), /茶到期 · 瓜到期/)
})

import { guide } from '../../src/guide.js'
import { menu } from '../../src/drinks.js'

function readyShop() {
  const s = fresh()
  s.tea = 1000
  s.teaDate = 360
  return s
}
test('拒绝小叶团单不切瓜，改接五杯按新数量备料，开门照约定', () => {
  const s = readyShop()
  s.book.visits = 3
  s.book.contracts = 1
  act(s, '小叶接0', 0)
  assert.equal(guide(s)[0], '接单开关')
  assert.match(guide(s)[1], /等散客/)
  assert.match(openingNote(s), /瓜按单切/)
  act(s, '小叶接5', 0)
  assert.equal(guide(s)[0], '取瓜')
  prepareFive(s)
  assert.match(guide(s)[1], /接 5 杯/)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, 5)
})
test('首杯菜单全关先指价牌，开门等客不再指向停单开关', () => {
  const s = readyShop()
  for (const key of Object.keys(menu)) act(s, '下架' + key, 0)
  assert.equal(guide(s)[0], '上架jasmine')
  assert.match(openingNote(s), /未上架/)
  act(s, guide(s)[0], 0)
  assert.equal(guide(s)[0], '接单开关')
  act(s, '接单开关', 0)
  assert.equal(guide(s)[0], null)
  assert.match(guide(s)[1], /等客/)
  act(s, '接单开关', 0)
  assert.equal(guide(s)[0], '接单开关')
})
test('西瓜茉莉下架不影响其他含瓜预订，取消、缺款或不在今天的不占用备料', () => {
  const s = readyShop()
  act(s, '下架melon', 0)
  const p = {
    reservedFrom: 2,
    event: '空调之争',
    back: 1,
    party: [{ drink: 'jasmine' }, { drink: 'pink' }],
  }
  s.book.people = { 楼上会计: p }
  for (const change of [
    (x) => (x.confirmed = false),
    (x) => (x.back = 2),
    (x) => (x.party[1].drink = 'warm'),
  ]) {
    const t = structuredClone(s)
    change(t.book.people.楼上会计)
    assert.equal(firstBatch(t).fruit, false)
    assert.match(guide(t)[1], /等散客/)
  }
  assert.equal(guide(s)[0], '取瓜')
  prepareFive(s)
  const t = restore(structuredClone(s))
  assert.match(guide(t)[1], /楼上会计/)
  act(t, '接单开关', 0)
  assert.equal(t.book.queue[0].guest, '楼上会计')
  assert.equal(t.book.off.melon, true)
})

test('新店收银屏首单和开早检查随撕条、抬箱、开机与下架更新，不提前泄露散客', async () => {
  const { deliveredShop } = await import('../../src/shop.js')
  const { openingPanel } = await import('../../src/opening-note.js')
  const s = deliveredShop(42)
  assert.match(openingPanel(s)[0], /小叶.*西瓜茉莉 × 1/)
  assert.match(openingPanel(s)[1], /撕封条/)
  act(s, '烧水机', 0)
  assert.match(openingPanel(s)[1], /双手/)
  act(s, '烧水机', 0)
  assert.match(openingPanel(s)[1], /待烧水/)
  act(s, '烧水机', 0)
  assert.match(openingPanel(s)[1], /烧水中/)
  s.book.off.melon = true
  assert.doesNotMatch(openingPanel(s)[0], /小叶/)
})
