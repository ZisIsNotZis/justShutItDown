import { divert } from '../../src/intake.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { chats } from '../../tools/stagger-fixture.mjs'
import { room, command } from '../../src/coop.js'
import { lateMessage } from '../../src/reputation.js'
import { act, restore, tick } from '../../src/shop.js'
import { openingSchedule } from '../../src/orders.js'
import { redRouteStamp, prepDemand, prepKeyHint } from '../../src/prep-screen.js'
const id = '错峰取餐'
test('接龙晚来，耐心不变，备料总量不变，开门后不能修改', () => {
  let s = chats()
  assert.match(act(s, id, 0), /装备料屏/)
  act(s, '装备料屏', 0)
  const before = openingSchedule(s, 0)
  const initial = [],
    planned = []
  const cups = prepDemand(s, initial).cups
  assert.match(act(s, id, 0), /楼上会计 180秒/)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(prepDemand(s, planned).cups, cups)
  assert.equal(planned.at(-1).at - initial.at(-1).at, 180)
  assert.match(prepKeyHint(s, id), /老秦 300秒/)
  act(s, '接单开关', 0)
  const list = s.book.queue.filter((o) => o.pickupAt != null)
  assert.deepEqual(
    list.map((o) => o.pickupAt),
    [60, 180, 300],
  )
  assert.deepEqual(
    list.map((o) => o.due - o.pickupAt),
    before.map((o) => o.due - o.wait),
  )
  assert.match(list[1].note, /错峰/)
  assert.equal(s.book.staggerDay, undefined)
  assert.match(act(s, id, 1), /开门前/)
  assert.match(lateMessage(list[1]), /90 秒/)
  act(s, '接单开关', 0)
  tick(s, list[2].due + 1)
  const review = s.book.reviews.find((r) => r.id === list[2].id)
  assert.equal(review.wait, 330)
  assert.match(review.reason, /晚来 180 秒.*12 杯/)
})
test('错峰排除固定活动，菜单变动重算，另一席不能用旧画面覆盖新安排', () => {
  const s = room(chats())
  act(s, '装备料屏', 0)
  s.positions[0].x = 3.33
  s.positions[1].x = 2.55
  const press = (h) => ({ id, h, redRoute: redRouteStamp(s, id, h) })
  const old = press(0)
  s.book.people.楼上会计.event = '对账日'
  assert.match(command(s, 1, old), /已变/)
  const cancel = press(1)
  assert.match(command(s, 0, press(0)), /老秦 300秒/)
  assert.match(command(s, 1, cancel), /已变/)
  assert.deepEqual(
    openingSchedule(s, 0).map((o) => o.wait),
    [60, 90, 300],
  )
  s.book.people.小区保安.confirmed = false
  assert.deepEqual(
    openingSchedule(s, 0).map((o) => o.wait),
    [60, 180],
  )
  assert.match(command(s, 1, press(1)), /恢复原约/)
  assert.deepEqual(
    openingSchedule(s, 0).map((o) => o.wait),
    [60, 90],
  )
})

test('备料屏比较两种累计交付期限，撤单后的收银小票保留可改约的秒数',async()=>{
  const {openingPressure}=await import('../../src/prep-screen.js')
  const {liveAccount,showIntake}=await import('../../src/live-account.js')
  const s=chats()
  assert.deepEqual(openingPressure(s),[])
  act(s,'装备料屏',0)
  const [,before,after]=openingPressure(s)
  assert.match(before,/▶ 原约.*跑团老秦.*36 杯 . 450 秒.*4.8 杯/)
  assert.match(after,/错峰.*36 杯 . 630 秒.*3.4 杯/)
  assert.equal(s.book.staggerDay,undefined)
  act(s,'接单开关',0)
  act(s,'接单开关',0)
  assert.deepEqual(openingPressure(s),[])
  tick(s,451)
  const slip=liveAccount(s)
  const lines=[]
  showIntake(slip,(_,line)=>lines.push(line),()=>{})
  assert.ok(lines.some(t=>/跑团老秦.*0\/12.*可晚取 180 秒/.test(t)))
  assert.ok(lines.some(t=>/小区保安.*0\/12/.test(t)&&!t.includes('可晚取')))
  assert.deepEqual(restore(structuredClone(s)).ledger.lostGroups,slip.lostGroups)
})

test('开门前插单余量与接单器一致，整队留机动一次，保口碑按各自到店时间算', async () => {
  const { openingPressure } = await import('../../src/prep-screen.js')
  for (const later of [false, true]) {
    for (const [margin, protect, regular, moved] of [
      [false, false, 8, 26],
      [true, false, 7, 25],
      [true, true, 0, 18],
    ]) {
      const s = chats()
      act(s, '装备料屏', 0)
      act(s, '快档接单', 1)
      act(s, '快档接单', 1)
      if (margin) act(s, '预留机动', 1)
      if (protect) act(s, '保口碑', 1)
      if (later) act(s, '错峰取餐', 0)
      const n = later ? moved : regular
      const row = openingPressure(s)[later ? 2 : 1]
      assert.ok(row.startsWith('▶'))
      assert.ok(row.includes(n ? '可先做约 ' + n + ' 杯' : '先做预订'), row)
      act(s, '接单开关', 0)
      // A walk-in at opening already consumes one of these extra places.
      s.book.queue = s.book.queue.filter(o => o.pickupAt != null)
      assert.equal(s.book.queue.length, 3)
      if (n) assert.equal(divert(s, n, s.time + 380), false)
      assert.equal(divert(s, n + 1, s.time + 380), true)
    }
  }
})
