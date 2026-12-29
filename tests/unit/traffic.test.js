import { visitorAt } from '../../src/visitors.js'
import { recipe } from '../../src/drinks.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openingShop, fresh, act, tick, restore } from '../../src/shop.js'
import {
  streetDay,
  traffic,
  tomorrow,
  nextArrival,
  forecast,
} from '../../src/traffic.js'
import { cutoff } from '../../src/day.js'
// Remove issued tickets in this probe to isolate demand from service capacity.
function hour(day, start) {
  const s = fresh()
  s.day = day
  tick(s, start)
  act(s, '接单开关', 0)
  while (s.book.next < start + 120) {
    s.book.queue.length = 0
    s.printer.roll.length = 0
    tick(s, s.book.next - s.time)
  }
  return s.book.serial - 1
}
test('同口碑、无排队阻塞的各时段一小时新增订单，不计开门首单', () => {
  const counts = [240, 540, 780, 1110, 1290, 1500].map((t) => hour(1, t))
  console.log(
    '晴天各时段',
    counts,
    '炎热、雨天放学',
    hour(3, 1110),
    hour(4, 1110),
  )
  assert.deepEqual(counts, [3, 7, 3, 8, 5, 3])
  assert.ok(hour(3, 1110) > counts[3] && hour(4, 1110) < counts[3])
})
test('午休前的半单需求延续到午休，跨段读档与连续推进一致', () => {
  const s = fresh()
  tick(s, 530)
  act(s, '接单开关', 0)
  assert.equal(s.book.next, 540 + 18 / 1.55)
  assert.match(forecast(s), /11:30 午休/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 120)
  for (let i = 0; i < 120; i++) tick(t, 1)
  assert.deepEqual(s, t)
  assert.equal(s.ledger.arrivals.上午, 1)
  assert.ok(s.ledger.arrivals.午休 > 0)
  assert.equal(
    Object.values(s.ledger.arrivals).reduce((a, b) => a + b),
    s.book.serial,
  )
})
test('忙时暂停不补发积压订单，截单后不再排程', () => {
  const s = fresh()
  tick(s, 1110)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 100)
  assert.equal(s.book.serial, 1)
  act(s, '接单开关', 0)
  assert.equal(s.book.serial, 2)
  tick(s, cutoff)
  assert.equal(nextArrival(s), cutoff)
  assert.equal(s.book.accepting, false)
})

test('四周换季，首周兼容，预报和翌日绿屏一致，冷热只改变可选饮品', () => {
  const s = openingShop(32)
  s.time = 1110
  for (let day = 1; day <= 28; day++) {
    assert.deepEqual(streetDay(day), streetDay(day + 28))
    assert.ok(
      tomorrow(day).includes(
        forecast({ day: day + 1, time: 0 })
          .split(' · ')
          .slice(0, 2)
          .join(' · '),
      ),
    )
    assert.equal(traffic(day, 0).rate, 1)
  }
  assert.equal(
    Array.from({ length: 7 }, (_, i) => streetDay(i + 1).sky).join(''),
    '晴阴热雨晴热阴',
  )
  assert.ok(streetDay(17).sunset < streetDay(3).sunset)
  for (const key of ['warm', 'warmLatte', 'warmBoba']) s.book.off[key] = false
  const totals = []
  for (const day of [3, 17]) {
    s.day = day
    const visitors = Array.from({ length: 500 }, (_, i) =>
      visitorAt(s, i + 4),
    ).filter((v) => !v.rider && !v.design)
    const warm = visitors.filter((v) => recipe(v).hot)
    assert.ok(warm.every((v) => !v.ice))
    totals.push({
      day,
      people: visitors.length,
      hot: warm.length,
      ice: visitors.filter((v) => v.ice).length,
    })
  }
  console.log('冷热偏好', totals)
  assert.equal(totals[1].people, totals[0].people)
  assert.ok(totals[1].hot > totals[0].hot)
  assert.ok(totals[1].ice < totals[0].ice)
  for (const key of ['warm', 'warmLatte', 'warmBoba']) s.book.off[key] = true
  for (let i = 4; i < 504; i++) assert.ok(!recipe(visitorAt(s, i)).hot)
})
test('冬季冷天不改熟客的旧口味，排队中读档继续同一条到店曲线', () => {
  const s = openingShop(32)
  s.day = 17
  s.book.locals = 4
  s.book.people = {
    跑团老秦: { drink: 'latte', ice: true, sugar: 1, back: 17, streak: 1 },
  }
  s.book.off.warmLatte = false
  tick(s, 530)
  act(s, '接单开关', 0)
  tick(s, 40)
  const first = s.book.queue.find((o) => o.guest === '跑团老秦')
  assert.equal(first.guest, '跑团老秦')
  assert.equal(first.drink, 'latte')
  assert.equal(first.ice, true)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 70)
  for (let i = 0; i < 70; i++) tick(t, 1)
  assert.deepEqual(t.book, s.book)
  assert.deepEqual(t.printer, s.printer)
})
