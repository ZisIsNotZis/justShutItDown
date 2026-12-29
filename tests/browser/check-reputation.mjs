import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = fresh()
act(s, '接单开关', 0)
function ready() {
  s.hands[0] = {
    fruit: true,
    ice: true,
    tea: 300,
    hits: 4,
    lid: true,
    until: 200,
  }
  act(s, '标签机', 0)
}
tick(s, 12)
ready()
act(s, '出餐', 0)
tick(s, 15)
act(s, '接单开关', 0)
tick(s, 74)
ready()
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
    point(2.34, 1.09)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
  })
  const panel = p.locator('#receipt')
  assert.match(await panel.innerText(), /口碑 \+1/)
  await p.evaluate(() => {
    click()
    step(0.1)
  })
  const text = await panel.innerText()
  assert.match(text, /口碑 0/)
  assert.match(text, /久等 -1/)
  assert.match(text, /好评 \+1/)
  await p.screenshot({ path: 'reputation.jpg', quality: 93 })
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(4.04, 0.706, 0.625)
    click()
    step(0.05)
    read()
  })
  assert.match(
    await p.locator('#balance').innerText(),
    /好评 1 · 退杯 0 · 久等 1 · 取消 0/,
  )
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#balance').innerText(), /口碑 0 → 0/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
