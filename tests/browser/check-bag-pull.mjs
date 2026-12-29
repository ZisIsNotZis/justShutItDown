import { openShop } from './browser-fixture.mjs'
import { meetingBags } from '../../tools/scale-bag.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const initial = meetingBags()
  act(initial, '甲位', 1)
  act(initial, '取餐复秤', 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, initial)
  await p.reload()
  await enter()
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.04))
  await p.keyboard.press('1')
  await p.keyboard.up('Tab')
  await p.evaluate(() => {
    step(0.04)
    point(3.584, 1.2725, 0.187)
  })
  assert.match(await p.locator('#receipt').innerText(), /袋内无读数/)
  await p.keyboard.press('q')
  const pulled = await p.evaluate(() => {
    step(0.5)
    point(3.47, 1.002, 0.367)
    return read()
  })
  assert.equal(pulled.hands[0].label.n, 4)
  assert.deepEqual(pulled.ledger.pullChecks, { count: 1, off: 1 })
  await p.screenshot({ path: 'bag-pull.jpg', quality: 93 })
  await p.evaluate(() => {
    point(1.72, 1.1)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(1.1, 1.1)
    click()
    point(1.72, 1.1)
    click()
    point(3.47, 1.002, 0.367)
    click()
    step(0.1)
  })
  assert.match(await p.locator('#receipt').innerText(), /甲位4号/)
  await p.screenshot({ path: 'bag-return.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    step(3.2)
    point(2.39, 0.72, 0.643)
    click()
    point(3.47, 1.002, 0.367)
    click()
    point(2.04, 1.06, 0.42)
    click()
    point(3.47, 1.002, 0.367)
    click()
    step(3.2)
    return read()
  })
  console.log(end.ledger.flows, end.ledger.weighing, end.served)
  assert.equal(end.served, 5)
  assert.equal(end.ledger.flows.售茶, 3500)
  assert.deepEqual(end.ledger.weighing, { count: 2, held: 0 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
