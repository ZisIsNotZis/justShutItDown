import { week } from '../../tools/sim/simulate-velvet.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, week('both'))
  await p.reload()
  await enter()
  const receipt = p.locator('#balance')
  await p.evaluate(() => step(0.1))
  assert.match(await receipt.innerText(), /22 杯 ¥286.00/)
  await p.evaluate(() => {
    for (let i = 0; i < 4; i++) onkeydown({ code: 'ArrowRight' })
    step(0.1)
  })
  assert.match(await receipt.innerText(), /8 杯 ¥104.00/)
  assert.match(await receipt.innerText(), /绵瓜流水够买台/)
  await receipt.evaluate((e) => (e.scrollTop = e.scrollHeight))
  await p.screenshot({ path: 'velvet-week.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
