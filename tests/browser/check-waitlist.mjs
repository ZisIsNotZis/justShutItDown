import { openShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const s = fresh()
s.book.trust = 10
act(s, '接单开关', 0)
tick(s, 60)
s.hands[0] = {
  tea: 300,
  ice: true,
  fruit: true,
  hits: 4,
  lid: true,
  until: 200,
}
act(s, '选签1/1', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(4.08, 1.46, -0.495)
    onkeydown({ code: 'KeyW' })
    step(0.29)
    onkeyup({ code: 'KeyW' })
    onmousemove({ movementX: -175, movementY: 0 })
    step(0.03)
  })
  await p.screenshot({ path: 'tail-window.jpg', quality: 94 })
  await p.evaluate(() => {
    onmousemove({ movementX: 175, movementY: 0 })
    onkeydown({ code: 'KeyS' })
    step(0.29)
    onkeyup({ code: 'KeyS' })
    point(2.34, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
  })
  assert.match(await p.locator('#receipt').innerText(), /队尾候补/)
  await p.screenshot({ path: 'waitlist.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(2.34, 1.1)
    click()
    step(0.4)
    return read()
  })
  assert.equal(result.served, 1)
  assert.equal(result.ledger.fromTail, 1)
  assert.equal(result.book.waiting, undefined)
  assert.equal(result.book.queue.find((o) => o.id === 6).start, 55)
  assert.equal(result.printer.roll.filter((l) => l.id === 6).length, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
