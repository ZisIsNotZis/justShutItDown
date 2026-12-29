import { act, tick, fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const half = process.argv.includes('--half')
  const split = process.argv.includes('--split')
  const s = fresh()
  s.book.visits = 3
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  act(s, '烧水机', 0)
  tick(s, 7)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.625, 1.078, 0.052)
    step(0.1)
  })
  const prompt = p.locator('#coach strong')
  assert.match(await prompt.innerText(), /1500 ml.*2 升/)
  if (split) {
    await p.evaluate(() => {
      point(0.625, 1.43, 0.052)
      click(2)
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
      step(0.3)
      read()
    })
    await p.reload()
    await enter()
    const hand = await p.evaluate(() => {
      point(0.625, 1.43, 0.052)
      step(0.2)
      return read().hands[1]
    })
    assert.equal(hand.litres, 2.5)
    await p.screenshot({ path: 'tea-split.jpg', quality: 92 })
  } else if (half) {
    await p.evaluate(() => {
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      step(0.3)
    })
    assert.match(await prompt.innerText(), /1500 ml.*1\.5 升/)
  } else await p.screenshot({ path: 'tea-plan.jpg', quality: 92 })
  if (!split) {
    await p.evaluate((half) => {
      if (half) click(2)
      click(2)
      step(0.2)
      read()
    }, half)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      point(0.625, 1.078, 0.052)
      step(0.1)
    })
    assert.match(await prompt.innerText(), /右键再取/)
    await p.screenshot({
      path: half ? 'tea-half.jpg' : 'tea-second.jpg',
      quality: 92,
    })
  }
  const result = await p.evaluate((split) => {
    if (!split) click(2)
    point(0, 1.585, 0.078)
    click(2)
    step(8.2)
    click()
    return read()
  }, split)
  const litres = split ? 2.5 : half ? 1.5 : 2
  assert.equal(result.tea, litres * 1000)
  assert.equal(result.ledger.water, litres)
  assert.equal(result.ledger.flows.茶底, -100 * litres)
  assert.equal(result.leaves.packets * 3 + result.leaves.singles, 15 - litres)
  console.log(result.tea, result.ledger.water, result.ledger.flows.茶底)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
