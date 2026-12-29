import { openShop } from './browser-fixture.mjs'
import { deliveredShop } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const results = []
  for (const early of [false, true]) {
    if (early) {
      await p.addInitScript(
        (state) => (localStorage.tea1 = JSON.stringify(state)),
        deliveredShop(),
      )
      await p.reload()
      await enter()
    }
    const state = await p.evaluate((early) => {
      point(-0.525, 1.678, -0.135)
      click()
      click()
      if (early) click()
      receiveOpening()
      prep()
      point(-0.525, 1.678, -0.135)
      if (!early) click()
      let wait = 0
      function untilHot(litres) {
        const b = read().boiler
        if (!b.on) throw Error('烧水机未开')
        const delay = Math.max(0, (litres - b.litres) * 2 - b.progress)
        step(delay)
        wait += delay
      }
      untilHot(3)
      point(0.625, 1.43, 0.052)
      click()
      point(0, 1.58)
      click()
      point(1.62, 1.07, 0.216)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.01)
      click()
      click()
      untilHot(2)
      onmousedown({ button: 0 })
      step(1.1)
      onmouseup()
      return { s: read(), wait }
    }, early)
    const { s, wait } = state
    assert.equal(s.melon, 5)
    assert.equal(s.kitchen.pot.stirs, 3)
    assert.ok(s.brew > 0)
    assert.equal(s.ledger.water, 5)
    results.push({ early, time: s.time, wait })
  }
  console.log(results)
  assert.ok(results[0].wait > results[1].wait)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
