import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { teaJob } from '../../src/staff-tea.js'
import { tasks } from '../../src/hygiene.js'
import { jugWatch, jugHint } from '../../src/jug.js'
import { basketStage } from '../../src/basket-cycle.js'
import { trackPlaces } from '../../src/occupancy.js'
import { closingGuide } from '../../src/closing-guide.js'

function shift() {
  const s = fresh()
  s.money = 200
  act(s, '备茶桶', 0)
  Object.assign(s.reserve, { tea: 3000, teaDate: 300 })
  s.reserve.leaves.spent = s.leaves.spent = true
  act(s, '备茶下放', 0)
  assert.equal(s.reserve.flow, 3)
  return s
}

test('两席下放中各取一篮，错峰冲洗消毒排水，读档不丢湿茶包或串水', () => {
  let s = room(shift())
  command(s, 1, { id: '备桶取渣', h: 1 })
  assert.equal(s.partner.hands[1]?.tool, '湿茶包')
  assert.match(act(s, '备桶取渣', 0), /冲洗/)
  assert.equal(s.hands[0], null)
  tick(s, 0.5)
  act(s, '取茶渣', 0)
  assert.equal(s.hands[0]?.tool, '湿茶包')
  assert.match(act(s, '泡茶', 1), /下放中/)
  tick(s, 0.6)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.partner.hands[1]?.tool, '湿茶包')
  assert.equal(s.hands[0]?.tool, '湿茶包')
  assert.equal(basketStage(s.reserve.leaves), '消毒')
  assert.equal(basketStage(s.leaves), '冲洗')
  tick(s, 0.7)
  assert.equal(basketStage(s.reserve.leaves), '排水')
  assert.equal(basketStage(s.leaves), '消毒')
  assert.ok(tasks(s).includes('等备桶冲洗'))
  tick(s, 0.8)
  assert.equal(basketStage(s.reserve.leaves), '')
  assert.equal(basketStage(s.leaves), '')
  assert.ok(s.reserve.flow > 0)
  tick(s, 0.5)
  assert.equal(s.tea, 3000)
  assert.equal(s.reserve.tea, 0)
  assert.equal(s.teaDate, 300)
})

test('收尾与备茶派工利用下放时间，不等主桶接满', () => {
  const s = shift()
  const w = {
    active: true,
    teaDuty: true,
    hands: [null, null],
    dirty: [false, false],
  }
  assert.equal(teaJob(s, w)[1], '取茶渣')
  assert.equal(closingGuide(s)[0], '备桶取渣')
  s.leaves.spent = false
  assert.equal(teaJob(s, w)[1], '备桶取渣')
})

test('大口阀看空手，背对分茶壶最后一秒提示，自动关阀不催人', () => {
  const s = shift()
  s.jug = { running: true, dock: { tea: 1249.99 } }
  assert.doesNotMatch(jugWatch(s), /键/)
  s.jug.dock.tea = 1250
  assert.match(jugWatch(s), /左键关大口阀/)
  s.auto = true
  assert.doesNotMatch(jugWatch(s), /键/)
  s.auto = false
  act(s, '备桶取渣', 0)
  assert.match(jugWatch(s), /准备右键关大口阀/)
  s.jug.dock.tea = 1500
  assert.match(act(s, '大口阀', 0), /右键关大口阀/)
  assert.equal(s.jug.running, true)
  assert.match(jugWatch(s), /壶已满.*右键关大口阀/)
  act(s, '取茶渣', 1)
  assert.match(jugHint(s), /先腾手/)
})

test('同一湿茶包只取一次，下放不影响取渣，上一锅的旧点击不拿下一锅', () => {
  const s = shift()
  const places = trackPlaces()
  const id = '备桶取渣'
  const old = { id, h: 0, revision: places.snapshot(s)[id] }
  tick(s, 0.3)
  assert.equal(places.changed(s, old), '')
  assert.match(
    places.apply(s, old, {}, () => act(s, id, 0)),
    /湿茶包/,
  )
  assert.match(places.changed(s, old), /冲洗/)
  tick(s, 3)
  s.reserve.leaves.spent = true
  assert.match(places.changed(s, old), /重新确认/)
  assert.equal(s.reserve.leaves.spent, true)
})

test('小禾已经在去备桶的路上，下放不打断取渣，清运后洗手', () => {
  const s = fresh()
  s.money = 300
  for (const id of ['备茶桶', '请备料员', '店员管茶', '店员备瓜']) act(s, id, 0)
  Object.assign(s.reserve, { tea: 3000, teaDate: 300 })
  s.reserve.leaves.spent = true
  for (let i = 0; i < 15; i++) tick(s, 0.1)
  assert.equal(s.prepper.task, '取备桶茶渣')
  act(s, '备茶下放', 0)
  for (let i = 0; i < 30 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[0]?.tool, '湿茶包')
  assert.ok(s.reserve.flow && s.reserve.leaves.rinse)
  for (let i = 0; i < 50 && !s.prepper.dirty[0]; i++) tick(s, 0.1)
  assert.ok(s.prepper.dirty[0])
  for (let i = 0; i < 30 && s.prepper.dirty[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(s.prepper.teaWaste, 1)
  assert.equal(s.tea, 3000)
})
