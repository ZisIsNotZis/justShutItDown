import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 160
  await reloadShop(p, s)
  await enter()
  const setup = await p.evaluate(() => {
    point(0.68, 1.85, 0.075)
    click()
    point(0.68, 2.55, 0.06)
    click()
    point(0.68, 1.683, 0.084)
    click()
    point(-0.525, 1.678, -0.135)
    click()
    step(6.1)
    point(0.625, 1.43, 0.052)
    click()
    point(0.68, 2.075, 0.076)
    click()
    step(3)
    return read()
  })
  assert.ok(
    setup.reserve.autoLift && setup.autoFeed && setup.reserve.brew,
    JSON.stringify([setup.reserve, setup.autoFeed, setup.hands]),
  )
  await p.screenshot({ path: 'basket-auto.jpg', quality: 94 })
  await p.reload()
  await enter()
  const partial = await p.evaluate(() => {
    point(0.68, 2.075, 0.076)
    step(read().reserve.brew + 1.25)
    return read()
  })
  assert.ok(
    Math.abs(partial.tea - 1250) < 0.001,
    JSON.stringify([partial.tea, partial.reserve]),
  )
  assert.ok(Math.abs(partial.tea + partial.reserve.tea - 3000) < 0.001)
  await p.screenshot({ path: 'basket-feed.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    step(2)
    point(0.68, 2.325, 0.053)
    click()
    return read()
  })
  assert.equal(end.tea, 3000)
  assert.equal(end.ledger.autoTea, 3000)
  assert.equal(end.hands[0]?.tool, '湿茶包')
  assert.equal(end.ledger.flows.设备, -13200)
  console.log('备桶', end.tea, end.teaDate, end.ledger.flows)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
