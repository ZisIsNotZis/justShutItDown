import { openShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  tick(s, 54)
  s.hands[0] = {
    tea: 300,
    ice: true,
    fruit: true,
    hits: 4,
    lid: true,
    until: 200,
  }
  act(s, '标签机', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.addInitScript(() => {
    window.knocks = []
    const ramp = AudioParam.prototype.exponentialRampToValueAtTime
    AudioParam.prototype.exponentialRampToValueAtTime = function (v, t) {
      if (v === 150) knocks.push(t)
      return ramp.call(this, v, t)
    }
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.39, 1.5, -0.49)
    step(83.2 - read().time)
  })
  const tips = p.locator('#tips')
  console.log(await tips.innerText())
  assert.match(await tips.innerText(), /#2 小区保安.*队后/)
  assert.match(await tips.innerText(), /左手 #2 走出餐口/)
  assert.equal(await p.evaluate(() => knocks.length), 2)
  await p.screenshot({ path: 'guest-call.jpg', quality: 95 })
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.25))
  assert.match(await tips.innerText(), /#2 小区保安/)
  assert.equal(await p.evaluate(() => knocks.length), 0)
  const sale = await p.evaluate(() => {
    point(2.34, 1.1)
    click()
    return read()
  })
  assert.equal(sale.book.reviews[0].id, 2)
  assert.equal(sale.book.reviews[0].kind, '好评')
  assert.doesNotMatch(await tips.innerText(), /回岗/)
  // Run the same street late, while looking straight through the hatch.
  tick(s, 29.5)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    step(0.75)
    point(3.75, 1.5, -0.49)
  })
  assert.match(await tips.innerText(), /#2 小区保安「我得走了！/)
  assert.equal(await p.evaluate(() => knocks.length), 3)
  const late = await p.evaluate(() => {
    point(2.34, 1.1)
    click()
    return read()
  })
  assert.equal(late.book.reviews[0].kind, '久等')
  assert.equal(late.served, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
