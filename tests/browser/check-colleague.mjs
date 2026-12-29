import { openShop } from './browser-fixture.mjs'
import { earned, open } from '../../tools/sim/simulate-office.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = earned(1)
  if (process.argv.includes('--screen')) act(s, '装备料屏', 0)
  open(s)
  const cup = { tea: 300, fruit: true, hits: 4, lid: true, until: 160 }
  s.hands[1] = { ...cup, ice: true }
  act(s, '标签机', 1)
  s.slots[1] = { ...cup, ice: false }
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const text = await p.evaluate(() => {
    point(3.67, 1.48, -0.495)
    step(0.3)
    return document.body.innerText
  })
  assert.match(text, /同事也要/)
  await p.screenshot({ path: 'colleague-request.jpg', quality: 94 })
  const partial = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.3)
    click(2)
    step(0.42)
    return read()
  })
  assert.equal(partial.ledger.flows.售茶, 700)
  assert.equal(partial.book.queue[0].left, 1)
  assert.equal(partial.printer.roll.length, 1)
  assert.equal(partial.printer.roll[0].ice, false)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.2))
  await p.screenshot({ path: 'colleague-wait.jpg', quality: 94 })
  const complete = await p.evaluate(() => {
    point(0, 1.06)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(3.67, 1.48, -0.495)
    click()
    step(0.29)
    return read()
  })
  console.log(complete.ledger.reply, complete.hands, complete.book.departures)
  assert.equal(complete.ledger.flows.售茶, 1400)
  assert.equal(complete.book.visits, 2)
  assert.equal(complete.book.contracts, 0)
  assert.equal(complete.book.departures.at(-1).firstCarry.label.n, 1)
  assert.equal(complete.book.departures.at(-1).label.n, 2)
  await p.screenshot({ path: 'colleague-pair.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
