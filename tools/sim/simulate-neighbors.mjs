import assert from 'node:assert/strict'
import { act, tick, deliveredShop } from '../../src/shop.js'
import { prepareFive, resetStations, heatWater } from '../../src/simulate-prep.js'
import { serveFoam } from './simulate-foam.mjs'
import { classOrder } from './simulate-sports.mjs'
import { packSave, unpackSave } from '../../src/saves.js'
import { teaLitres } from '../../src/tea-stock.js'
export function office(s, qty, count = qty) {
  const use = (id) => act(s, id, 0)
  const before = s.served
  assert.equal(s.book.queue[0].qty, qty)
  for (let i = 0; i < count; i++) {
    if (s.tea < 300) {
      if (s.leaves.spent) {
        use('取茶渣')
        use('倒掉')
        use('清洗站')
        tick(s, 2)
      }
      if (!teaLitres(s.leaves)) {
        use('订茶')
        tick(s, 18)
        use('收茶')
        use('茶包')
      }
      heatWater(s)
      use('茶包')
      use('泡茶')
      tick(s, 8)
      use('泡茶')
      assert.equal(s.tea, 3000)
    }
    if (!s.melon) prepareFive(s)
    if (!s.ice.bin) {
      use('制冰机')
      use('加冰')
    }
    if (s.clean.rod && s.time + 1.2 >= s.clean.rodUntil) {
      use('捣棒')
      use('清洗站')
      tick(s, 3)
    }
    use('取杯')
    use('标签机')
    use('加瓜')
    for (let j = 0; j < 4; j++) {
      tick(s, 0.3)
      use('暴锤')
    }
    use(1)
    use('茶阀')
    tick(s, 3.75)
    if (s.open) use('茶阀')
    use(1)
    use('加冰')
    use('封杯')
    const msg = use('出餐')
    assert.equal(
      s.served,
      before + i + 1,
      JSON.stringify([s.day, i, msg, s.hands, s.tea]),
    )
  }
}
export function neighbors(seed) {
  let s = deliveredShop(seed)
  // Start at the actual new-store state. Keep the sleeves until the first
  // shift that needs each machine, including across exported saves.
  const reload = () => unpackSave(packSave(s))
  function install(id) {
    assert.equal(s.cartons[id], 2)
    act(s, id, 0)
    tick(s, 0.25)
    assert.equal(s.cartons[id], 1)
    act(s, id, 1)
    tick(s, 0.25)
    assert.equal(s.cartons[id], 0)
    act(s, id + '纸板', 0)
    act(s, '旧纸板', 0)
    act(s, '清洗站', 0)
    assert.equal(s.clean.hands[0], false)
    assert.equal(s.hands[0], null)
  }
  install('烧水机')
  const use = (id) => act(s, id, 0)
  for (const id of ['收茶', '茶包', '收货', '取瓜']) use(id)
  for (const n of [1, 1, 2, 4]) {
    use('上架melon')
    use('接单开关')
    if (n < 4) {
      use('下架melon')
      while (s.book.queue.length < 2 && s.time < 170)
        tick(s, Math.max(0.1, s.book.next - s.time))
    }
    use('接单开关')
    const o = s.book.queue[0]
    assert.equal(o.guest, '一中小周', JSON.stringify(s.book.queue))
    assert.equal(o.qty, n)
    serveFoam(s, o)
    office(s, n === 4 ? 5 : 1)
    resetStations(s)
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    use('次日')
    s = reload()
  }
  install('珍珠锅')
  s = classOrder(0, s)
  use('清锅')
  office(s, 30)
  resetStations(s)
  const msg = use('打烊')
  assert.equal(s.phase, 'closed', msg)
  use('次日')
  return reload()
}
