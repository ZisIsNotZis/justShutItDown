import { act, tick, openingShop } from '../src/shop.js'
import { heatWater, resetStations } from '../src/simulate-prep.js'
import { office } from './sim/simulate-neighbors.mjs'
import { reload } from './sim/simulate-sports.mjs'
import { shake } from './sim/simulate-foam.mjs'
import assert from 'node:assert/strict'
export function guardCareer(drink = 'pearlCloud', beforeParty = false, seed) {
  let s = openingShop(seed)
  const use = (id) => act(s, id, 0)
  const close = () => {
    resetStations(s)
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    use('次日')
    s = reload(s)
  }
  for (const id of ['收茶', '茶包', '收货', '取瓜']) use(id)
  for (const n of [1, 1, 2, 4]) {
    use('接单开关')
    if (n < 4) tick(s, 34)
    use('接单开关')
    const o = s.book.queue[0]
    assert.equal(o.guest, '小区保安')
    if (n === 4) tick(s, 60)
    office(s, n)
    office(s, n === 4 ? 5 : 1)
    close()
  }
  if (beforeParty) return s
  if (drink) use('上架' + drink)
  use('奶架')
  use('订奶')
  use('接单开关')
  use('接单开关')
  tick(s, 60)
  office(s, 12, 4)
  use('订茶')
  use('收奶')
  use('奶架')
  use('鲜奶')
  for (let i = 0; i < 8; i++) {
    if (!s.tea) {
      for (const id of ['取茶渣', '倒掉', '清洗站']) use(id)
      tick(s, 2)
      use('收茶')
      use('茶包')
      heatWater(s)
      use('茶包')
      use('泡茶')
      tick(s, 8)
      use('泡茶')
    }
    use('取杯')
    use('标签机')
    use(1)
    use('茶阀')
    // Four 400 ml teas leave 200 ml for the first latte. Both amounts
    // fit the shop tolerances and empty the urn before the next brew.
    tick(s, i < 4 ? 5 : 2.5)
    if (s.open) use('茶阀')
    use(1)
    if (i >= 4) {
      use('鲜奶')
      use('糖泵')
      use('加冰')
    }
    use('封杯')
    if (i >= 4) shake(s)
    const msg = use('出餐')
    assert.equal(
      s.served,
      5 + i,
      JSON.stringify([msg, s.hands, s.tea, s.leaves]),
    )
  }
  office(s, 30)
  close()
  use('下架melon')
  return s
}
