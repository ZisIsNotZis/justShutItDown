import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '上架lemon', 0)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.reload()
  await enter()
  const state = await p.evaluate(() => {
    point(-1.56, 1.65)
    onmousedown({ button: 0 })
    step(1.7)
    onmouseup()
    click()
    point(-0.945, 1.81)
    return read()
  })
  console.log(state.citrus, await p.locator('#tips').innerText())
  assert.equal(state.citrus.ready.length, 1)
  assert.ok(state.citrus.fruit)
  await p.screenshot({ path: 'tray-close.jpg', quality: 93 })
  const during = await p.evaluate(() => {
    click()
    step(0.4)
    return read()
  })
  console.log(during.citrus, await p.locator('#tips').innerText())
  assert.equal(during.bin.lemons, 2)
  assert.ok(during.citrus.wash > 0)
  await p.screenshot({ path: 'tray-wash.jpg', quality: 93 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(3.1)
    return read()
  })
  assert.ok(!end.citrus)
  assert.equal(end.bin.lemons, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
