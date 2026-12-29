import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, fresh())
  await p.reload()
  await enter()
  const cut = await p.evaluate(() => {
    window.turn = () => {
      onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
      step(0.05)
    }
    const move = () => {
      onkeydown({ code: 'KeyF' })
      onkeyup({ code: 'KeyF' })
      step(0.05)
    }
    point(-2.4, 1.285, 0.272)
    move()
    point(2.27, 1.1, 3.08 - 2.938)
    turn()
    move()
    turn()
    if (read().layout.加瓜 !== '后台')
      throw Error(document.querySelector('#tips').textContent)
    prep()
    point(-2.4, 1.05, 0.43)
    step(0.3)
    return read()
  })
  assert.equal(cut.melon, 0)
  assert.equal(cut.prep.catchDates.length, 5)
  await p.screenshot({ path: 'catch-tray.jpg', quality: 93 })
  const held = await p.evaluate(() => {
    click()
    return [read().hands[0], document.querySelector('#tips').textContent]
  })
  assert.ok(held[0]?.catchTray, JSON.stringify(held))
  const filled = await p.evaluate(() => {
    point(2.27, 1.285, 3.08 - 2.938)
    turn()
    click()
    step(0.3)
    return read()
  })
  assert.deepEqual(filled.fruitDates, cut.prep.catchDates)
  assert.equal(filled.melon, 5)
  await p.screenshot({ path: 'back-fruit.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    turn()
    point(-2.4, 0.918, 0.586)
    click()
    return read()
  })
  assert.equal(end.hands[0], null)
  // Repeat from the same five portions, taking the short route straight to pads.
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, cut)
  await p.reload()
  await enter()
  const sweep = await p.evaluate(() => {
    point(-2.4, 1.05, 0.43)
    const start = read().time
    click()
    point(-2.16, 1.44, 0.045)
    click(2)
    point(-2.04, 0.94, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    step(0.05)
    for (let i = 1; i < 5; i++) point(-2.04 + 0.32 * i, 0.94, 0.42)
    onkeyup({ code: 'ShiftLeft' })
    point(-2.4, 0.918, 0.586)
    click()
    return { s: read(), start }
  })
  assert.deepEqual(sweep.s.hands, [null, null])
  assert.equal(sweep.s.melon, 0)
  assert.deepEqual(
    sweep.s.slots.slice(3, 8).map((c) => c?.fruit && c.until),
    cut.prep.catchDates,
  )
  console.log('接瓜盒配五连杯，扫五杯并归盒', sweep.s.time - sweep.start)
  assert.deepEqual(errors, [])
  console.log('前台切五份，整盒送后台，再归盒', end.time - cut.time)
} finally {
  await browser.close()
}
