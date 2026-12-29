import { sixthMorning } from '../../tools/red-regular.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { sportsMorning } from '../../tools/sim/simulate-sports.mjs'
import { prepDemand } from '../../src/prep-screen.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
  }, sportsMorning())
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(2.5, 1.68, -0.29)
    step(1.15)
    return read()
  })
  await p.screenshot({ path: 'prep-screen.jpg', quality: 94 })
  assert.equal(before.prepPage, 'gross')
  assert.equal(prepDemand(before).pearls, 36)
  const roll = await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    click()
    step(4)
    point(3.33, 1.8, -0.21)
    click()
    return read()
  })
  assert.equal(roll.prepPage, 'roll')
  assert.equal(roll.book.accepting, false)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-2.7, 1.814, 0.56)
    step(0.05)
    window.addEventListener('wheel', () => (window.turned = true), {
      once: true,
    })
  })
  await p.mouse.wheel(0, 100)
  await p.waitForFunction(() => window.turned, null, {
    polling: 50,
    timeout: 3000,
  })
  const partial = await p.evaluate(() => {
    step(0.1)
    click(2)
    point(2.5, 1.68, -0.29)
    step(0.1)
    return read()
  })
  assert.equal(partial.hands[1].strip[0].n, 13)
  assert.equal(prepDemand(partial).pearls, 26)
  assert.equal(partial.prepPage, 'roll')
  await p.screenshot({ path: 'prep-roll.jpg', quality: 94 })
  const full = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    return read()
  })
  assert.equal(prepDemand(full).pearls, 36)
  const done = await p.evaluate(() => {
    point(-2.7, 1.56, 0.594)
    click(2)

    point(3.33, 1.63, -0.21)
    click()
    return read()
  })
  assert.equal(done.prepPage, 'orders')
  assert.equal(done.book.accepting, false)
  assert.equal(done.printer.roll.length, 24)
  const early = sixthMorning()
  act(early, '看备料', 0)
  Object.assign(early.kitchen, { milk: 260, milkUntil: early.time + 60 })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, early)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.5, 1.68, -0.29)
    step(0.2)
  })
  assert.equal(await p.evaluate(() => read().kitchen.milk), 260)
  await p.screenshot({ path: 'milk-window.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
