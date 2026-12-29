import { openShop } from './browser-fixture.mjs'
import { prepareShoot } from '../../tools/sim/simulate-photo.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, prepareShoot())
  await p.reload()
  await enter()
  const loaded = await p.evaluate(() => {
    point(3.745, 0.194, 0.639)
    click()
    point(2.39, 0.495, 0.643)
    click(2)
    point(3.745, 0.194, 0.639)
    click(2)
    return read()
  })
  assert.equal(loaded.opener?.left, 10)
  await p.evaluate(() => {
    point(3.745, 0.56, 0.63)
    step(1.55)
  })
  await p.screenshot({ path: 'opener-rack.jpg', quality: 90 })
  for (let n = 0; n < 4; n += 2) {
    const mid = await p.evaluate((n) => {
      for (let h = 0; h < 2; h++) {
        point(0.76 + 0.32 * (n + h), 1.05, 0.42)
        click(h * 2)
      }
      point(3.47, 1.002, 0.367)
      click()
      step(0.25)
      return read()
    }, n)
    assert.equal(mid.bays.甲位?.cups.length, n + 1)
    assert.equal(mid.opener.left, 9)
    if (n === 2) await p.screenshot({ path: 'opener.jpg', quality: 93 })
    await p.evaluate(() => click(2))
  }
  const staged = await p.evaluate(() => read())
  assert.equal(staged.ledger.flows.打包袋, -25)
  assert.equal(staged.bays.甲位?.cups.length, 4)
  assert.equal(staged.served, 0)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    const s = read()
    step(s.book.queue[0].pickupAt - s.time + 3.1)
    return read()
  })
  assert.equal(result.served, 4)
  assert.equal(result.ledger.flows.售茶, 4200)
  assert.equal(result.book.queue.length, 0)
  assert.deepEqual(errors, [])
  console.log(result.book.reviews[0])
} finally {
  await browser.close()
}
