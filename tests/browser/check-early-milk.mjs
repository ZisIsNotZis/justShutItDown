import { financed } from '../../tools/sim/simulate-finance.mjs'
import { openRush } from '../../tools/sim/simulate-open.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let state
openRush(financed(false).s, true, Infinity, 300, (s) => {
  state = structuredClone(s)
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.stageCups = 'left'
  }, state)
  await p.reload()
  await enter()
  const coach = p.locator('#coach')
  await p.evaluate(() => step(0.03))
  const line = await coach.innerText()
  console.log(line)
  assert.match(line, /提前订两盒奶/)
  await p.keyboard.press('j')
  await p.evaluate(() => step(0.03))
  assert.doesNotMatch(await coach.innerText(), /提前订两盒奶/)
  await p.keyboard.press('j')
  await p.evaluate(() => {
    point(0.205, 0.69, 3.08 - 2.77)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.03)
  })
  await p.screenshot({ path: 'milk-ahead.jpg', quality: 94 })
  const after = await p.evaluate(
    (h) => {
      click(h)
      return read()
    },
    line.includes('右键') ? 2 : 0,
  )
  assert.equal(after.money, state.money - 10)
  assert.ok(after.dairy.eta > 23)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.03))
  assert.doesNotMatch(await coach.innerText(), /提前订两盒奶/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
