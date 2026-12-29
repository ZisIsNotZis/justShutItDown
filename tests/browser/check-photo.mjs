import { openShop } from './browser-fixture.mjs'
import { prepareShoot, shoot } from '../../tools/sim/simulate-photo.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const pearls = process.argv.includes('--pearls')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    },
    prepareShoot(shoot(pearls)),
  )
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(1.24, 1.06, 0.42)
    step(0.5)
  })
  for (const [width, height] of [
    [640, 320],
    [1200, 760],
  ]) {
    await p.setViewportSize({ width, height })
    const fits = await p.evaluate(() => {
      step(0.1)
      const r = document.querySelector('#receipt'),
        info = document.querySelector('#info')
      return (
        info.getBoundingClientRect().right < r.getBoundingClientRect().left &&
        r.scrollWidth === r.clientWidth &&
        r.scrollHeight === r.clientHeight
      )
    })
    assert.ok(fits)
  }
  await p.screenshot({
    path: pearls ? 'photo-pearls.jpg' : 'photo-order.jpg',
    quality: 90,
  })
  const staged = await p.evaluate(() => {
    point(2.39, 0.75, 0.58)
    click()
    for (let i = 0; i < 4; i++) {
      point(0.76 + 0.32 * i, 1.05, 0.42)
      click()
    }
    point(3.47, 1.002, 0.367)
    click()
    return read()
  })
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
  assert.equal(result.ledger.flows.售茶, pearls ? 4400 : 4200)
  assert.equal(result.book.queue.length, 0)
  assert.deepEqual(errors, [])
  console.log(result.book.reviews[0])
} finally {
  await browser.close()
}
