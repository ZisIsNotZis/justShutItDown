import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { sportsMorning } from '../../tools/sim/simulate-sports.mjs'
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
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
  })
  const receipt = p.locator('#receipt')
  assert.match(await receipt.innerText(), /小周.*运动会.*×12.*双份珍珠.*×12/)
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    click()
    click()
    step(4)
    read()
  })
  await p.reload()
  await enter()
  const s = await p.evaluate(() => {
    point(-1.52, 1.06, 0.42)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read()
  })
  assert.equal(s.printer.roll.length, 24)
  assert.equal(s.book.accepting, false)
  assert.match(
    await receipt.innerText(),
    /13、14.*24 号 双份珍珠鲜奶茶 全糖正常冰/,
  )
  await p.screenshot({ path: 'sports.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
