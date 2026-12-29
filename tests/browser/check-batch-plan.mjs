import { runAccounts } from '../../tools/sim/simulate-accounts.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
      window.onpagehide = null
    },
    runAccounts({ preview: true }),
  )
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(2.5, 1.68, -0.29)
    step(0.3)
  })
  await p.screenshot({ path: 'batch-board.jpg', quality: 95 })
  await p.evaluate(() => {
    onkeydown(new KeyboardEvent('keydown', { code: 'Tab' }))
    step(0.1)
  })
  const text = await p.locator('#receipt').innerText()
  assert.match(text, /热水 6 升/)
  assert.match(text, /茶 720 ml、奶 520 ml、珍珠 2 勺/)
  await p.screenshot({ path: 'batch-plan.jpg', quality: 95 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
