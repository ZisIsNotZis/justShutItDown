import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { prepared } from '../../tools/velvet-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = prepared()
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(2.85, 0.812, 0.22)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    return [read().blender, document.querySelector('#tips').innerText]
  })
  assert.ok(b[0].sprayer, JSON.stringify(b))
  const active = await p.evaluate(() => {
    point(2.85, 1.44, -0.1)
    click()
    step(4)
    click()
    step(1.56)
    return read()
  })
  assert.ok(active.blender.autoCycle)
  assert.ok(active.hands[0].blended)
  await p.screenshot({ path: 'auto-rinse.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(1.72, 1.1)
    click()
    point(2.34, 1.1)
    click()
    step(2)
    return read()
  })
  assert.equal(end.served, 1)
  assert.equal(end.ledger.autoRinses, 1)
  assert.equal(end.blender.dirty, false)
  assert.equal(end.ledger.flows.设备, -10800)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
