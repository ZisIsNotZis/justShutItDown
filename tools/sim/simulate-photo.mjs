import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { recipe } from '../../src/drinks.js'
import {
  prepareFive,
  resetStations,
  finishPearls,
  heatWater,
} from '../../src/simulate-prep.js'
import { latteMorning } from './simulate-regular.mjs'

// Isolate the return visit. Seed finished drinks for the first day's customers.
export function firstVisit(delay = 0, rejected = false, pearls = false) {
  const s = fresh()
  if (pearls) {
    act(s, '上架pearlSunset', 0)
    act(s, '上架pearlPink', 0)
  }
  s.book.locals = 8
  act(s, '接单开关', 0)
  tick(s, 29)
  act(s, '接单开关', 0)
  tick(s, delay)
  for (const order of [...s.book.queue]) {
    for (let n = 1; n <= order.qty; n++) {
      const line = order.items?.[n - 1] ?? order
      const { tea, milk, fruit, pearls } = recipe(line)
      s.hands[0] = {
        tea,
        milk,
        fruit,
        pearls,
        hits: 4,
        lid: true,
        ice: line.ice,
        sugar: line.sugar,
        shakes: 4,
        until: s.time + 100,
      }
      act(s, '选签' + order.id + '/' + n, 0)
      if (rejected && order.items && n === 1) {
        s.hands[0].ice = true
        assert.match(act(s, '出餐', 0), /退杯/)
        act(s, '倒掉', 0)
        act(s, '清洗站', 0)
        tick(s, 0.3)
        rejected = false
        n--
        continue
      }
      act(s, '出餐', 0)
      assert.equal(s.hands[0], null)
    }
  }
  return s
}
export function tomorrow(s) {
  resetStations(s)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  act(s, '次日', 0)
  return restore(JSON.parse(JSON.stringify(s)))
}
export function shoot(pearls = false) {
  const s = tomorrow(firstVisit(0, false, pearls))
  prepareFive(s)
  if (pearls) {
    heatWater(s, 2)
    act(s, '珍珠锅', 0)
    for (let i = 0; i < 3; i++) {
      tick(s, 0.25)
      act(s, '珍珠锅', 0)
    }
    tick(s, 18)
    finishPearls(s)
  }
  latteMorning(s)
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  return s
}
export function prepareShoot(s = shoot()) {
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  const right = (...ids) => ids.forEach((id) => act(s, id, 1))
  right('取杯')
  for (const n of [1, 1, 3, 4]) {
    const swap = n === 1 && !s.slots[9]
    use('取杯', '标签机')
    const c = s.hands[0]
    assert.equal(c.label.n, n)
    const r = recipe(c.label)
    if (r.fruit) use('加瓜', '暴锤', '暴锤', '暴锤', '暴锤')
    if (r.pearls) use('珍珠锅')
    use('糖泵', '糖泵', '鲜奶', '加冰', 2)
    right(1, '茶阀')
    tick(s, r.tea / 80)
    right('茶阀', 1)
    for (let i = 0; i < r.tea / 10; i++) {
      tick(s, 0.1)
      act(s, '分茶2', 1, 0.1)
    }
    use(2, '封杯')
    if (swap) {
      use('摇匀')
      right(3, '选签' + c.label.id + '/2')
      assert.match(act(s, '标签机', 0), /改贴/)
      right('标签机', 3)
    }
    if (swap || n === 4) {
      for (let j = c.shakes ?? 0; j < 4; j++) {
        tick(s, 0.25)
        use('摇匀')
      }
      assert.equal(c.shakes, 4)
    }
    use(7 + c.label.n)
    assert.equal(s.hands[1].tea, 0)
  }
  right(3)
  return s
}
