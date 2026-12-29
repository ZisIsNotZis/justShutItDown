import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.ice.bin = 0
  act(s, '制冰机', 1)
  tick(s, 45)
  act(s, '制冰机', 1)
  act(s, '加冰', 1)
  act(s, '撤冰清洗', 1)
  tick(s, 3)
  act(s, '制冰机', 1)
  tick(s, 72)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    step(0.2)
  })
  await p.screenshot({ path: 'bucket-thaw.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    step(3)
    const hint = document.querySelector('#tips').innerText
    point(1.1, 1.386, 0.272)
    click(2)
    return { hint, s: read(), msg: document.querySelector('#tips').innerText }
  })
  console.log(result.hint, result.msg, result.s.ice)
  assert.match(result.hint, /6 份已化水/)
  assert.equal(result.s.hands[1], null)
  assert.equal(result.s.ice.bin, 6)
  assert.equal(result.s.ledger.wasteIce, 12)
  assert.ok(result.s.ice.binAges.every((age) => age > 75 && age < 78))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
