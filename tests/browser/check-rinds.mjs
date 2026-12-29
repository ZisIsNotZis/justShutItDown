import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { fresh, tick, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { prepareFive } from '../../src/simulate-prep.js'
import { flyDelay } from '../../src/waste.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  prepareFive(s)
  tick(s, s.prep.rindAt + flyDelay - s.time - 4)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  s.hands[0] = { tea: 300, ice: true, lid: true, fruit: true, hits: 4 }
  tick(s, 0.3)
  act(s, '标签机', 0)
  act(s, 3, 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const tip = () => p.locator('#tips').innerText()
  await p.evaluate(() => point(-3.29, 0.46, 0.629))
  assert.match(await tip(), /有味/)
  await p.evaluate(() => step(11))
  assert.match(await tip(), /果蝇/)
  await p.screenshot({ path: 'rinds.jpg', quality: 94 })
  const moved = await p.evaluate(() => {
    click()
    point(-3.6, 0.23, 0.624)
    return read()
  })
  assert.equal(moved.bin.peels, 1)
  assert.match(await tip(), /果蝇.*扎袋/)
  const bag = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(bag.hands[0]?.tool, '厨余袋')
  assert.doesNotMatch(await tip(), /果蝇/)
  await p.reload()
  await enter()
  const sold = await p.evaluate(() => {
    point(-2.04, 1.06, 0.42)
    click(2)
    point(2.34, 1.1)
    click(2)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
    return read()
  })
  assert.equal(sold.served, 1)
  assert.equal(sold.book.reviews[0].kind, '卫生')
  const live = fresh()
  prepareFive(live)
  tick(live, live.prep.rindAt + flyDelay - 5 - live.time)
  act(live, '接单开关', 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.earlyCleanup = 'off'
    localStorage.earlyFruit = 'on'
  }, live)
  await p.reload()
  await enter()
  const card = () => p.locator('#coach').innerText()
  await p.evaluate(() => {
    onkeydown({ code: 'KeyJ', shiftKey: true })
    onkeyup({ code: 'KeyJ' })
    step(0.1)
  })
  assert.match(await card(), /清果皮/)
  assert.equal(await p.evaluate(() => localStorage.earlyFruit), 'on')
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.2))
  assert.match(await card(), /清果皮/)
  await p.evaluate(() => {
    point(3.39, 1.5, -0.49)
    step(12)
  })
  console.log(await tip())
  assert.match(await tip(), /小叶.*果蝇.*皮桶/)
  await p.screenshot({ path: 'fly-witness.jpg', quality: 94 })
  await p.keyboard.down('b')
  await p.evaluate(() => step(0.1))
  const balance = await p.locator('#balance').innerText()
  assert.match(balance, /小叶 #1 .*看见了皮桶/)
  await p.keyboard.up('b')
  assert.deepEqual(errors, [])
  console.log(sold.book.reviews[0])
} finally {
  await browser.close()
}
