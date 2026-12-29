import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { earnBooking } from '../../tools/sim/simulate-regular.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  let s
  earnBooking(1, (state, o) => {
    if (o.qty === 2) s = structuredClone(state)
  })
  assert.equal(s.day, 3)
  await reloadShop(p, s)
  await enter()
  const state = () => p.evaluate(() => read())
  const pixels = () => p.locator('#page-detail').evaluate((c) => c.toDataURL())
  await p.evaluate(() => {
    point(-1.42, 1.995, 0.14)
    click()
    point(-2.7, 1.814, 0.56)
    step(0.25)
    click()
    step(0.25)
    window.addEventListener('wheel', () => (window.turned = true))
  })
  assert.match((await state()).handbook.note, /1\/2.*半糖.*1 份冰/)
  assert.match(
    await p.locator('#receipt').innerText(),
    /1号半糖正常冰.*2号全糖去冰/,
  )
  const first = await pixels()
  await p.screenshot({ path: 'note-first.jpg' })
  await p.mouse.wheel(0, 100)
  await p.waitForFunction(() => window.turned, null, {
    polling: 50,
    timeout: 3000,
  })
  await p.evaluate(() => {
    step(0.2)
    click()
    step(0.3)
  })
  const second = await state()
  assert.match(second.handbook.note, /2\/2.*全糖.*去冰/)
  assert.equal(second.printer.roll.length, 2)
  assert.notEqual(first, await pixels())
  await p.screenshot({ path: 'note-second.jpg' })
  await p.evaluate(() => {
    point(-2.7, 1.56, 0.594)
    click(2)
    point(-1.42, 1.995, 0.14)
    click()
    step(0.25)
    click(2)
    step(0.3)
  })
  const mounted = await state()
  assert.equal(mounted.hands[1].strip.length, 2)
  assert.equal(await pixels(), first)
  await p.evaluate(() => {
    point(-2.7, 1.56, 0.594)
    click(2)
    step(0.15)
  })
  await p.keyboard.press('h')
  const trail = await followGuide(p, false, true, 430, s.book.queue[0].id)
  const end = await state()
  console.log(trail.slice(-12), end.served, end.book.people.跑团老秦.party)
  assert.equal(end.served, 2)
  assert.equal(end.book.people.跑团老秦.copies, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
