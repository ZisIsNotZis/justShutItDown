import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.layout.加瓜 = '后台'
  prepareFive(s)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(-2.4, 0.728, 0.616)
    click()
    return [read().staff, document.querySelector('#tips').textContent]
  })
  assert.ok(before[0]?.fruitRunner, JSON.stringify(before))
  await p.screenshot({ path: 'fruit-duty.jpg', quality: 93 })
  const held = await p.evaluate(() => {
    point(-0.5, 1.37, 0.1)
    onmousemove({ movementY: 0, movementX: -1.47 / 0.002 })
    for (let i = 0; i < 65 && !read().staff.hands[0]; i++) step(0.1)
    step(0.4)
    return read()
  })
  assert.equal(held.staff.hands[0]?.count, 5, JSON.stringify(held.staff))
  await p.screenshot({ path: 'fruit-runner.jpg', quality: 93 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(9)
    return read()
  })
  assert.equal(end.staff.fruitMoved, 5)
  assert.deepEqual(end.fruitDates, s.prep.catchDates)
  assert.deepEqual(end.staff.hands, [null, null])
  assert.equal(end.prep.catchDates.length, 0)
  assert.deepEqual(errors, [])
  console.log('端盒读档、送瓜、归盒', end.staff)
} finally {
  await browser.close()
}
