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
    },
    runAccounts({ parallel: true, hold: true, beforeTail: true }),
  )
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-0.465, 1.808, -0.16)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    onkeydown({ code: 'ShiftLeft' })
    point(-0.465, 1.663, -0.16)
    click()
    click()
    point(-0.465, 1.228, -0.16)
    click()
    for (let i = 0; i < 3; i++) click(2)
    onkeyup({ code: 'ShiftLeft' })
    click(2)
    click(2)
    point(-0.465, 1.228, -0.16)
    step(3)
    return read().book
  })
  assert.equal(b.pearlLimit, 2)
  assert.equal(b.milkLimit, 3)
  assert.deepEqual(b.remaining, { latte: 2, boba: 1 })
  assert.equal(b.off.jasmine, true)
  await p.screenshot({ path: 'tail-menu.jpg', quality: 93 })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.1)
    point(2.34, 1.68, -0.29)
    click()
    step(19)
    click()
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read().book
  })
  assert.equal(after.pearlLimit, 0)
  assert.match(await p.locator('#receipt').innerText(), /珍珠售罄/)
  assert.equal(after.milkLimit, 2)
  assert.match(await p.locator('#receipt').innerText(), /鲜奶款合计 2 杯/)
  assert.deepEqual(after.remaining, { latte: 2, boba: 0 })
  assert.equal(after.queue[0].extraPearls, true)
  assert.match(await p.locator('#receipt').innerText(), /珍珠鲜奶茶 售罄/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
