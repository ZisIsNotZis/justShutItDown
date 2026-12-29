import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { jointMorning, twoHundred } from '../../tools/sim/simulate-200.mjs'
const joint = process.argv.includes('--joint')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    },
    joint ? jointMorning() : festivalMorning(false),
  )
  await p.reload()
  await enter()
  const inspect = async () => {
    await p.evaluate(() => {
      point(2.34, 1.68, -0.29)
      onkeydown({ code: 'Tab', preventDefault() {} })
      step(0.05)
    })
    return p.locator('#receipt').innerText()
  }
  assert.match(await inspect(), /待回复.*校庆.*双份珍珠/)
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    read()
  })
  await p.reload()
  await enter()
  assert.match(await inspect(), /已接.*校庆/)
  if (!joint) await p.screenshot({ path: 'festival.jpg', quality: 94 })
  const s = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    click()
    click()
    step(1)
    return read()
  })
  if (joint) {
    assert.equal(s.printer.roll.length, 200)
    await p.reload()
    await enter()
    const report = await inspect()
    assert.match(report, /第5摊.*双份珍珠.*81–100 号/)
    assert.match(report, /年会/)
    await p.screenshot({ path: 'joint.jpg', quality: 94 })
    // Load a separate closed rules replay to verify the settlement and next morning.
    await p.evaluate((state) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, twoHundred(1.2, true).s)
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.1))
    const balance = await p.locator('#balance').innerText()
    assert.match(balance, /200/)
    assert.match(balance, /认输/)
    await p.screenshot({ path: 'joint-close.jpg', quality: 94 })
    await p.keyboard.press('Enter')
    const next = await p.evaluate(() => {
      step(0.1)
      return read()
    })
    assert.equal(next.day, 8)
    assert.equal(next.history[0].cups, 200)
    assert.equal(next.book.queue.length, 0)
  }
  assert.equal(s.printer.roll.length, joint ? 200 : 100)
  assert.equal(s.book.queue.at(-1).event, '校庆')
  assert.equal(s.printer.roll.at(-20).extraPearls, true)
  assert.deepEqual(errors, [])
  console.log(s.book.queue.at(-1).note)
} finally {
  await browser.close()
}
