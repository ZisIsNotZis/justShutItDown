import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
const s = fresh()
act(s, '订奶', 0)
tick(s, 24)
act(s, '收奶', 0)
tick(s, 88)
act(s, '收奶', 1)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => (localStorage.tea1 = JSON.stringify(s)), s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-1.52, 0.41, 3.08 - 2.746)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(2)
  })
  assert.match(
    await p.locator('#tips').textContent(),
    /左手离柜超时.*右手奶盒.*离柜还可.*可退回未超时奶盒/,
  )
  await p.screenshot({ path: 'milk-exposure.jpg' })
  const end = await p.evaluate(() => {
    click()
    click(2)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    point(-3.97, 0.48, 0.558)
    click()
    return read()
  })
  assert.deepEqual(end.hands, [null, null])
  assert.deepEqual(end.clean.hands, [true, false])
  assert.equal(end.ledger.wasteMilk, 780)
  assert.equal(end.dairy.dock.length, 1)
  assert.deepEqual(errors, [])
  console.log('超时左盒报废，右盒退回，离柜累计', end.dairy.dock[0].exposed)
} finally {
  await browser.close()
}
