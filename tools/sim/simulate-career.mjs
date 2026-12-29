import assert from 'node:assert/strict'
import { openingShop, fresh, act, restore, tick } from '../../src/shop.js'
import { heatWater, prepareFive, resetStations } from '../../src/simulate-prep.js'
import { teaLitres } from '../../src/tea-stock.js'

export function career({
  pace = 0.5,
  firstPace = pace,
  auto = true,
  overlap = true,
  cleanEvery = 2,
  cleanupSeconds = 0,
  shifts = 7,
  openingSeed,
} = {}) {
  let s = openingSeed == null ? fresh() : openingShop(openingSeed)
  const wait = (dt) => tick(s, dt)
  const use = (id, h = 0) => {
    const msg = act(s, id, h)
    wait(s.day === 1 ? firstPace : pace)
    return msg
  }
  if (openingSeed != null)
    for (const id of ['收茶', '茶包', '收货', '取瓜']) use(id)
  const days = []
  for (const qty of [1, 1, 1, 5, 30, 100, 100].slice(0, shifts)) {
    const litres = qty === 1 ? 1 : 3
    if (auto && qty === 100 && !s.auto) use('定量阀')
    function brew() {
      if (!teaLitres(s.leaves)) {
        if (s.leaves.eta === null) use('订茶')
        wait(s.leaves.eta)
        use('收茶')
        use('茶包')
      }
      heatWater(s, litres)
      use(litres === 1 ? '小茶包' : '茶包')
      use('泡茶')
      wait(s.brew)
      use('泡茶')
      assert.equal(s.tea, litres * 1000)
      use('取茶渣')
      use('倒掉')
      use('清洗站')
      if (!teaLitres(s.leaves)) use('订茶')
    }
    function cut() {
      if (s.clean.rod && s.clean.rodUntil < s.time + 110) {
        use('捣棒')
        use('清洗站')
        wait(s.clean.cycle)
      }
      // Vary travel time independently of the drink action interval.
      if (s.prep.rinds >= cleanEvery) {
        for (const id of ['清果皮', '扎袋', '厨余桶', '清洗站']) act(s, id, 0)
        if (cleanupSeconds) wait(cleanupSeconds)
      }
      prepareFive(s)
      assert.equal(
        s.melon,
        5,
        JSON.stringify([s.day, s.served, s.hands, s.supply, s.prep]),
      )
    }
    brew()
    cut()
    use('接单开关')
    use('接单开关')
    assert.equal(s.book.queue[0]?.qty, qty, 'day ' + s.day)
    function prep() {
      use('取杯')
      use('标签机')
      use('加瓜')
      for (let j = 0; j < 4; j++) use('暴锤')
      assert.equal(s.hands[0].hits, 4)
    }
    for (let i = 0; i < qty; i++) {
      if (i && i % 10 === 0) brew()
      if (i && i % 5 === 0) cut()
      if (!s.supply.stock && s.supply.eta === null && qty - i > 5) use('订瓜')
      if (!s.ice.bin) {
        use('制冰机', 1)
        use('加冰', 1)
      }
      if (!s.hands[0]) prep()
      use(1)
      const start = s.time
      use('茶阀')
      // The next cup stays in the left hand. The right hand finishes this one.
      if (overlap && s.auto && s.melon && i + 1 < qty) prep()
      wait(Math.max(0, 3.75 - (s.time - start)))
      if (s.auto) {
        assert.equal(s.open, false)
        assert.equal(s.valveStop.ok, true)
      } else if (s.open) use('茶阀', 1)
      use(1, 1)
      use('加冰', 1)
      use('封杯', 1)
      const msg = use('出餐', 1)
      assert.equal(
        s.served,
        i + 1,
        JSON.stringify([s.day, i, msg, s.hands, s.book.queue[0]?.left, s.time]),
      )
      if (i === 49) s = restore(JSON.parse(JSON.stringify(s)))
    }
    const elapsed = s.time - s.ledger.opened
    resetStations(s)
    const quote = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', quote)
    const d = s.history[0]
    days.push({
      day: s.day,
      cups: d.cups,
      seconds: +elapsed.toFixed(2),
      net: d.net / 100,
      cash: d.closing / 100,
      won: s.wins,
    })
    s = restore(JSON.parse(JSON.stringify(s)))
    if (days.length < 7) act(s, '次日', 0)
  }
  return { s, days }
}
