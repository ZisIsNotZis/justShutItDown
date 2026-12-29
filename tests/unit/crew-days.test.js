import { test } from 'node:test'
import assert from 'node:assert/strict'
import { room } from '../../src/coop.js'
import { earned } from '../../tools/sim/simulate-office.mjs'
import { reopen } from '../../tools/sim/simulate-crew-days.mjs'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { act } from '../../src/shop.js'

for (const [days, qty, litres] of [
  [1, 1, 1],
  [3, 5, 2],
  [4, 30, 3],
  [5, 100, 3],
]) {
  test(
    '隔夜备料 · 小叶 ' + qty + ' 杯，浸泡中读档，备瓜位等到首桶可用才开门',
    () => {
      const { s, log, reloaded } = reopen(room(earned(days)), {
        reverse: days % 2 === 1,
        restore: true,
        pace: [0.55, 0.35],
        observe(w, h) {
          if (h[0][0] != null) assert.notEqual(h[0][0], h[1][0])
          if (h[0][0] === '接单开关') assert.ok(w.tea && w.melon)
        },
      })
      assert.ok(reloaded)
      assert.equal(s.tea, litres * 1000)
      assert.equal(s.book.queue[0].qty, qty)
      const seats = (id) =>
        log.filter((row) => row[1] === id).map((row) => row[0])
      assert.deepEqual(seats('烧水机'), [1])
      assert.deepEqual(seats('接单开关'), [0])
      assert.deepEqual(seats('订三箱'), qty >= 30 ? [0] : [])
      assert.deepEqual(seats('订茶'), qty === 100 ? [1] : [])
    },
  )
}
test('交付规模和有效瓜批决定订几箱，已在路上不重订', () => {
  const s = room(earned(4))
  const suggest = () => prompt(s, 0, true, true)
  assert.match(suggest()[1], /缺 30 份/)
  for (const lot of s.supply.stockLots) lot.through = s.day
  assert.match(suggest()[1], /缺 20 份/)
  assert.equal(suggest()[0], '订瓜')
  act(s, '订瓜', 0)
  assert.equal(suggest()[0], '取瓜')
  assert.equal(s.supply.crates, 1)
})
