import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[0] = { fruit: true, hits: 4, tea: 300, until: s.time + 240 }
  for (const id of ['标签机', '加冰', '封杯']) act(s, id, 0)
  tick(s, 105)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.coach = 'off'
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.34, 1.1)
    step(0.1)
  })
  console.log(await p.locator('#tips').innerText())
  assert.match(await p.locator('#tips').innerText(), /冰碴/)
  await p.screenshot({ path: 'melt-cup.jpg', quality: 92 })
  const after = await p.evaluate(() => {
    step(15)
    click()
    return read()
  })
  console.log(after.book.reviews[0])
  assert.equal(after.served, 1)
  assert.equal(after.book.reviews[0].kind, '化冰')
  await p.keyboard.down('Tab')
  await p.evaluate(() => {
    step(0.1)
    const r = document.querySelector('#receipt')
    r.scrollTop = r.scrollHeight
  })
  assert.match(await p.locator('#receipt').innerText(), /化冰 -1/)
  await p.screenshot({ path: 'melt-review.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
