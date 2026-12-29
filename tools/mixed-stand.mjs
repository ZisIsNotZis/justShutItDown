import { counter } from './velvet-fixture.mjs'
import { act, tick, restore } from '../src/shop.js'
import {
  finishPearls,
  resetStations,
  heatWater,
  prepareFive,
} from '../src/simulate-prep.js'
import assert from 'node:assert/strict'
export function lastVisit(s = counter(), offer = true, teach = false) {
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  s.money += 200
  use('上架pearlVelvet')
  if (offer) use('上架pearlCloud')
  s.book.people = {
    小区保安: {
      drink: 'pearlVelvet',
      sugar: 1,
      ice: true,
      extraPearls: true,
      visits: 2,
      streak: 2,
      back: s.day,
    },
  }
  startPot(s, use)
  use('接单开关')
  tick(s, 27)
  use('接单开关', '鲜奶')
  const o = s.book.queue[0]
  assert.equal(o.qty, 2)
  for (let n = 0; n < 2; n++) {
    use('取杯', '标签机', '加瓜', 1, '茶阀')
    tick(s, 85 / 80)
    if (s.open) use('茶阀')
    use(1, '鲜奶', '糖泵', '加冰', '搅拌机')
    tick(s, 1)
    use('珍珠锅', '珍珠锅')
    tick(s, 3)
    use('搅拌机')
    tick(s, 1)
    if (teach && !n) {
      act(s, '请店员', 1)
      use('店员奶糖')
      assert.ok(s.pearlLessons?.[2], s.msg)
    }
    use('封杯', '出餐', '搅拌机')
    tick(s, 2)
    assert.equal(s.served, n + 1)
  }
  return s
}
function startPot(s, use) {
  use('珍珠锅')
  for (let n = 0; n < 3; n++) {
    tick(s, 0.25)
    use('珍珠锅')
  }
  tick(s, 18)
  finishPearls(s)
}
export function nextMorning(teach = false) {
  let s = lastVisit(undefined, true, teach)
  act(s, '清锅', 0)
  resetStations(s)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  act(s, '次日', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  return s
}

export function mixedStand(manual = false, teach = false) {
  const s = nextMorning(teach)
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  if (!manual) {
    use('接杯架', '加装洗缸', '摇茶机', '请店员', '店员装袋')
    if (teach) {
      act(s, '店员珍珠', 0)
      assert.ok(s.staff.portionDuty)
    }
    act(s, '摇茶机', 1)
    act(s, '接杯区域', 1)
  }
  heatWater(s)
  use('小茶包', '泡茶')
  prepareFive(s)
  tick(s, s.brew)
  use('泡茶')
  startPot(s, use)
  use('接单开关', '接单开关')
  return s
}
