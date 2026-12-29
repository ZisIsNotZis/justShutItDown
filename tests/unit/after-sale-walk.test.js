import test from 'node:test'
import assert from 'node:assert/strict'
import { afterSaleWalk, showAfterSale } from '../../src/after-sale-walk.js'
import { room } from '../../src/coop.js'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { liveAccount } from '../../src/live-account.js'
import { open, serve, next } from '../../tools/sim/simulate-office.mjs'
import { stride } from '../../src/bands.js'

function instrument(s) {
  s.money += 60
  s.ledger.opening += 6000
  act(s, '动线屏', 0)
  act(s, '当班手环', 0)
}

test('未装手环与半途购买不补录，昨日未测不比较，留样重载后两席各记实走', () => {
  let s = room()
  open(s)
  serve(s)
  instrument(s)
  stride(s, 0, 2, 0)
  assert.equal(liveAccount(s).afterSale, undefined)
  next(s)
  open(s)
  stride(s, 1, 4, 0)
  serve(s)
  stride(s, 0, 1, 0)
  act(s, '动线留样', 0)
  s = restore(structuredClone(s))
  stride(s, 0, 0, 2)
  stride(s, 1, 3, 4)
  assert.deepEqual(liveAccount(s).afterSale.rows, { '1 号位': 3, '2 号位': 5 })
  next(s)
  const [today, yesterday] = s.history
  assert.equal(afterSaleWalk(yesterday), undefined)
  assert.equal(today.walks[1].metres, 9)
  const values = []
  showAfterSale(today, yesterday, () => {}, (_, v) => values.push(v))
  assert.equal(values.length, 3)
  assert.ok(values.every(v => !v.includes('昨天')))
  assert.equal(liveAccount(s).afterSale, undefined)
})

test('五杯团单每次交付都重置，失败出餐不重置，昨天同席比较时间与路程分开', () => {
  const s = fresh()
  instrument(s)
  for (let day = 1; day <= 4; day++) {
    open(s)
    for (let i = 0; i < (day === 4 ? 5 : 1); i++) {
      stride(s, 0, 4, 0)
      serve(s)
      assert.equal(liveAccount(s).afterSale.rows['1 号位'], 0)
      tick(s, day)
    }
    stride(s, 0, 6 - day, 0)
    act(s, '出餐', 0)
    assert.equal(liveAccount(s).afterSale.rows['1 号位'], 6 - day)
    next(s)
  }
  const values = []
  showAfterSale(s.history[0], s.history[1], () => {}, (_, v) => values.push(v))
  assert.deepEqual(values, ['4.0 秒 · 比昨天多1秒', '2.0 米 · 比昨天少1米'])
})

test('第一天没有历史记录时，试算、日结与跳日都能显示，不能编出昨日对比', () => {
  const s = fresh()
  instrument(s)
  open(s)
  serve(s)
  const live = liveAccount(s)
  next(s)
  const lines = []
  for (const [account, previous, pending] of [
    [live, null, true],
    [s.history[0], undefined, false],
    [{ ...s.history[0], day: 3 }, s.history[0], false],
  ]) showAfterSale(account, previous, () => {}, (k, v) => lines.push(k + v), pending)
  assert.equal(lines.length, 6)
  assert.match(lines[0], /上次交杯至今/)
  assert.match(lines[2], /末杯交付到打烊/)
  assert.ok(lines.every(v => !v.includes('昨天')))
})

test('仅有工牌时，阿满交杯后只显示他的返程，不捏造店主步数', () => {
  const s = fresh()
  s.money += 42
  s.ledger.opening += 4200
  act(s, '动线屏', 0)
  open(s)
  s.hands[0] = { fruit: true, hits: 4, tea: 300, until: 120, ice: false, lid: false }
  act(s, '标签机', 0)
  act(s, 8, 0)
  act(s, '请店员', 0)
  for (let i = 0; i < 100 && !s.served; i++) tick(s, .1)
  assert.equal(s.served, 1)
  const before = s.staff.walked
  tick(s, 5)
  const metres = +(s.staff.walked - before).toFixed(1)
  assert.ok(metres > 0)
  assert.deepEqual(liveAccount(s).afterSale.rows, { 阿满: metres })
})
