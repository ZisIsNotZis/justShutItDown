import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { markedCount } from '../../src/paper-marks.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const seed = rush()
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, seed)
  await p.reload()
  await enter()
  const dirty = await p.evaluate(() => {
    point(-2.7, 1.56, 0.59)
    step(0.05)
    return read()
  })
  console.log('踩签', markedCount(dirty))
  assert.ok(markedCount(dirty) > 0)
  const bought = await p.evaluate(() => {
    point(-2.7, 2.25, 0.558)
    click()
    point(-2.7, 1.575, 0.588)
    return read()
  })
  assert.equal(bought.foldTray, true)
  assert.equal(markedCount(bought), markedCount(dirty))
  assert.equal(bought.money, seed.money - 18)
  await p.evaluate(() => {
    point(-2.7, 1.35, 0.61)
    step(1.5)
  })
  await p.screenshot({ path: 'paper-tray.jpg', quality: 94 })
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    point(-2.7, 2.382, 0.558)
    click(2)
    return read()
  })
  assert.equal(markedCount(done), 0)
  assert.equal(done.ledger.reprintedMarks, markedCount(dirty))
  const tickets = (s) => s.printer.roll.map((l) => l.id + '/' + l.n).sort()
  assert.deepEqual(tickets(done), tickets(seed))
  await p.evaluate(() => point(-2.7, 1.56, 0.59))
  await p.keyboard.press('f')
  assert.ok(
    !(await p.evaluate(() => {
      step(0.1)
      return read().printerNear
    })),
  )
  await p.evaluate(() => step(5))
  await p.keyboard.press('f')
  const take = await p.evaluate(() => {
    step(0.2)
    point(-1.23, 1.56, 0.59)
    click()
    return read()
  })
  assert.ok(take.printerNear)
  assert.equal(take.hands[0].strip.length, 5)
  assert.equal(take.printer.roll.length, 143)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
