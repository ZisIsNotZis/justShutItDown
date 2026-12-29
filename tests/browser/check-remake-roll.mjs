import { openShop } from './browser-fixture.mjs'
import { remakeRoll } from '../../tools/remake-roll.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    Object.assign(s, { tea: 3000, teaDate: 360, melon: 1, fruitDates: [240] })
    localStorage.coach = 'off'
    localStorage.tea1 = JSON.stringify(s)
  }, remakeRoll(true))
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-2.7, 1.814, 0.56)
    step(0.15)
    window.turns = 0
    addEventListener('wheel', () => turns++)
  })
  const hint = p.locator('#tips')
  console.log(await hint.innerText())
  assert.match(await hint.innerText(), /补签在第 2 组/)
  await p.mouse.wheel(0, 100)
  await p.waitForFunction(() => turns === 1, null, { polling: 50 })
  await p.evaluate(() => step(0.12))
  console.log(await hint.innerText())
  assert.match(await hint.innerText(), /补签 #1.*余 1 张[^]*少了冰/)
  await p.screenshot({ path: 'remake-clip.jpg', quality: 94 })
  const s = await p.evaluate(() => {
    click(2)
    step(0.25)
    return read()
  })
  assert.deepEqual(
    s.hands[1].strip.map((l) => l.n),
    [1],
  )
  assert.equal(s.printer.roll.length, 99)
  const end = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    point(-2.4, 1.1)
    click()
    point(-1.1, 1.1)
    for (let i = 0; i < 4; i++) click()
    point(0, 0.94)
    click()
    point(0, 1.06)
    click(2)
    point(0, 1.41)
    click()
    step(3.74)
    click()
    point(0, 1.06)
    click()
    point(1.1, 1.1)
    click()
    point(1.72, 1.1)
    click()
    point(2.34, 1.09)
    click()
    step(0.1)
    return read()
  })
  console.log(end.hands, end.ledger.returnSlips, end.ledger.flows)
  assert.equal(end.ledger.remade, 1)
  assert.equal(end.ledger.flows.售茶, 700)
  assert.equal(end.book.queue[0].left, 99)
  assert.equal(end.printer.roll.length, 99)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
