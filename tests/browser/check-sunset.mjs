import { sunsetBase } from '../../tools/pink-fixture.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (err) => console.log(err.stack))
  await reloadShop(p, sunsetBase())
  await enter()
  const a = await p.evaluate(() => {
    point(0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(1.13)
    onkeyup({ code: 'KeyQ' })
    return read()
  })
  console.log('刷新前茶量', a.slots[2].topTea)
  await p.screenshot({ path: 'sunset-pour.jpg' })
  assert.ok(Math.abs(a.slots[2].topTea - 113) < 1e-4)

  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(1.2)
    onkeyup({ code: 'KeyQ' })
    step(0.2)
    click(2)
    point(1.72, 1.1)
    click(2)
    point(2.34, 1.1)
    step(1.7)
    return read()
  })
  assert.ok(Math.abs(b.hands[1].topTea - 150) < 1e-4)
  const end = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(end.served, 1)
  assert.equal(end.ledger.flows.售茶, 1200)
  const off = await p.evaluate(() => {
    point(0, 0.94)
    click()
    point(-0.465, 2.243, -0.16)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.02)
    click()
    return read().book.off
  })
  assert.equal(off.sunset, true)
  assert.deepEqual(errors, [])
  console.log('西瓜雪线交付', end.served, end.money)
} finally {
  await browser.close()
}
