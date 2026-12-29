import { act, tick } from '../../src/shop.js'
import { compare, compareRows } from '../../tools/sim/simulate-trips.mjs'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const rows = process.argv.includes('--rows')
const setup = rows ? compareRows : compare
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, setup())
  await p.reload()
  await enter()
  const m = await p.evaluate(() => {
    point(-2.02, 1.98, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.02)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-1.57, 2.08, -0.12)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(1.7)
    return read().monitor
  })
  assert.match(await p.locator('#receipt').innerText(), /直交 0 杯 · 装袋 8 杯/)
  assert.ok(m.details)
  assert.equal(m.current.service.bag, 0)
  if (!rows) {
    assert.equal(m.reference.service.bag, 18)
    assert.equal(
      (m.reference.service.last - m.reference.service.first).toFixed(1),
      '21.9',
    )
    assert.equal(
      (m.current.service.last - m.current.service.first).toFixed(1),
      '14.9',
    )
    const bill = await p.evaluate(() => {
      onkeydown({ code: 'KeyB' })
      onkeydown({ code: 'Digit0' })
      onkeyup({ code: 'Digit0' })
      step(0.1)
      const text = document.querySelector('#balance').innerText
      onkeyup({ code: 'KeyB' })
      step(0.1)
      return text
    })
    assert.match(bill, /取放空袋和退袋\s*1\.8 秒/)
    assert.match(bill, /预摆袋/)
    assert.match(bill, /首接至末次装袋或直交\s*44\.0 秒/)
  }
  assert.equal(m.current.trips.starts, 2)
  assert.equal(m.reference.trips.starts, rows ? 2 : 3)
  await p.screenshot({
    path: rows ? 'trip-rows.jpg' : 'trips.jpg',
    quality: 92,
  })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(-1.57, 2.43, 0.18)
    const yaw = read().stance.yaw
    onmousemove({ movementX: (yaw + Math.PI) / 0.002, movementY: 0 })
    step(0.01)
    const before = read().monitor
    click()
    return [before, read().monitor]
  })
  assert.ok(end[0].details)
  assert.deepEqual(end[0].reference, m.reference)
  assert.equal(end[1].details, false)
  const close = setup()
  tick(close, close.book.queue[0].due - close.time + 1)
  act(close, '撤冰清洗', 0)
  tick(close, 2.1)
  act(close, '打烊', 0)
  assert.equal(close.phase, 'closed')
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, close)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.1))
  const receipt = await p.locator('#balance').innerText()
  if (rows) {
    assert.match(receipt, /左排起步 · 持杯/)
    assert.match(receipt, /右排起步 · 持杯/)
    assert.match(receipt, /2 趟 \/ 10.4 米/)
    assert.match(receipt, /2 趟 \/ 6.0 米/)
  } else {
    assert.match(receipt, /取放空袋和退袋\s*1\.8 秒/)
    assert.match(receipt, /5 趟 · 双杯 3 趟/)
    assert.match(receipt, /手取 1 次 · 撑袋 1 次/)
  }
  assert.deepEqual(errors, [])
  console.log(m.current.trips, m.reference.trips)
} finally {
  await browser.close()
}
