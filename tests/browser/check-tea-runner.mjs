import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.leaves.packets = 1
  s.leaves.eta = 0
  act(s, '请备料员', 0)
  act(s, '店员备瓜', 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(-0.99, 0.305, 0.625)
    click(2)
    point(1.65, 1.29, 0.4)
    onmousemove({ movementX: -1.52 / 0.002, movementY: 0 })
    for (let i = 0; i < 100; i++) {
      step(0.1)
      const w = read().prepper
      if (w.hands[0]?.tool === '茶盒' && w.x > -0.85) return w
    }
    return read().prepper
  })
  console.log(before.task, before.hands, errors)
  assert.equal(before.hands[0]?.litres, 15)
  await p.screenshot({ path: 'tea-runner.jpg', quality: 93 })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    step(10)
    return read()
  })
  assert.equal(after.prepper.teaShelved, 12)
  assert.equal(after.leaves.packets, 5)
  assert.equal(after.leaves.dockBags, 3)
  assert.equal(after.leaves.eta, 0)
  assert.ok(!after.prepper.hands[0])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
