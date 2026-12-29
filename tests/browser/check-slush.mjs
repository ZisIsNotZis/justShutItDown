import { prepared } from '../../tools/velvet-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(s) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
  }
  await load({ ...fresh(), money: 130 })
  const menu = await p.evaluate(() => {
    point(2.85, 1.04, 0.22)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    point(2.85, 1.97, 0.22)
    click()
    return read().book.off
  })
  assert.equal(menu.slush, false)
  await load(prepared('slush'))
  const loaded = await p.evaluate(() => {
    point(1.1, 1.386, 0.272)
    for (let i = 0; i < 3; i++) {
      click()
      step(0.17)
    }
    return read()
  })
  assert.equal(loaded.hands[0].ice, 3)
  await p.screenshot({ path: 'slush-ice.jpg', quality: 92 })
  const mixing = await p.evaluate(() => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(2)
    return read()
  })
  assert.ok(mixing.blender.until)
  await p.reload()
  await enter()
  const ready = await p.evaluate(() => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(3.6)
    click()
    step(1.1)
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.72, 1.1)
    click()
    step(0.4)
    return read()
  })
  assert.ok(ready.hands[0].slushUntil > ready.time)
  await p.screenshot({ path: 'slush.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    point(2.34, 1.1)
    click()
    step(2)
    return read()
  })
  assert.equal(end.ledger.flows.售茶, 1200)
  assert.equal(end.blender.dirty, false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
