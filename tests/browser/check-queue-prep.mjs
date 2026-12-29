import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 79)
  act(s, '接单开关', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, s)
  await p.reload()
  await enter()
  const at = async (y, button = 0) =>
    p.evaluate(
      ([y, button]) => {
        point(3.33, y, -0.21)
        click(button)
        step(0.12)
        const s = read()
        return [s.prepPage, !!s.queuePrep, s.money]
      },
      [y, button],
    )
  const cash = s.money - 16
  assert.deepEqual(await at(1.97), ['gross', false, cash])
  assert.deepEqual(await at(1.63), ['orders', false, cash])
  assert.deepEqual(await at(1.63), ['orders', true, cash])
  await p.evaluate(() => step(1.8))
  await p.screenshot({ path: 'queue-prep.jpg', quality: 94 })
  assert.deepEqual(await at(1.8), ['roll', true, cash])
  await p.reload()
  await enter()
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.1))
  assert.match(
    await p.locator('#receipt').innerText(),
    /已固定 · 跟单合算 4 单.*1280 ml/,
  )
  await p.keyboard.up('Tab')
  assert.deepEqual(await at(1.63), ['orders', true, cash])
  assert.deepEqual(await at(1.63, 2), ['orders', false, cash])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
