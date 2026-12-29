import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { classOrder } from '../../tools/sim/simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
import { prepReport, compareOrders } from '../../src/prep-screen.js'

const s = classOrder()
s.book.office = { qty: 100, take: 100 }
for (const id of [
  '上架melon',
  '装备料屏',
  '货架感应',
  '算缺口',
  '撑袋架',
  '订杯',
  '订袋',
])
  act(s, id, 0)
tick(s, 19)
function choices(state) {
  return compareOrders(state).map(({ take, quote }) => [
    take,
    quote.withCups.total,
    quote.packed?.total,
  ])
}
const baseline = choices(s)
assert.ok(baseline.length > 1)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const carried = await p.evaluate(() => {
    point(-1.52, 1.45, 0)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    point(-1.52, 1.76, 0.18)
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    return read()
  })
  assert.deepEqual(
    carried.hands.map((c) => c?.tool),
    ['整包杯', '袋摞'],
  )
  assert.deepEqual(choices(carried), baseline)
  await p.reload()
  await enter()
  const slip = await p.evaluate(() => {
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
    return document.querySelector('#receipt').textContent
  })
  assert.match(slip, /待收含在途 20 只 · 已领未装 10 只 · 缺 94 只/)
  assert.match(slip, /已领未装 10 只 · 待收含在途 10 只 · 按只付 11 袋/)
  await p.screenshot({ path: 'parcel-quote.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    step(0.05)
    point(-1.78, 1.285)
    click()
    point(3.745, 0.194, 0.639)
    click(2)
    return read()
  })
  assert.equal(end.cupStock, 10)
  assert.equal(end.opener.paid, 10)
  assert.equal(end.money, s.money)
  assert.deepEqual(choices(end), baseline)
  const { cups, bags } = prepReport(end).quote
  assert.deepEqual(
    [cups.carried, bags.carried, cups.cents, bags.cents],
    [0, 0, 2010, 275],
  )
  assert.deepEqual(errors, [])
  console.log('后场收杯袋、双手持货刷新、前台装架，预订各档金额一致', baseline)
} finally {
  await browser.close()
}
