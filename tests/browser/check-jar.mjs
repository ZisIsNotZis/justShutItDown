import { prepared } from '../../tools/velvet-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = prepared()
  act(s, '加装洗缸', 1)
  act(s, '搅拌机', 0)
  tick(s, 4)
  act(s, '搅拌机', 0)
  tick(s, 3)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(s.ledger.autoRinses, 1)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(2.85, 0.66, 0.22)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(4.7)
    point(2.85, 1.17, 0.22)
    return read()
  })
  assert.ok(start.blender.sanitizing)
  assert.equal(start.blender.contact, '奶')
  await p.screenshot({ path: 'jar-cycle.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(4)
    return read()
  })
  assert.equal(end.ledger.jarCycles, 1)
  assert.equal(end.ledger.dairyCycles, 1)
  assert.equal(end.blender.contact, undefined)
  assert.equal(end.ledger.autoRinses, 1)
  assert.deepEqual(errors, [])
  console.log('奶缸冲洗、消毒读档', end.ledger.jarCycles)
} finally {
  await browser.close()
}
