import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors } = await openShop(browser)
  const state = await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    unpackBoiler()
    click()
    receiveOpening()
    prep()
    point(0.625, 1.43, 0.052)
    click()
    point(0, 1.58)
    click()
    step(41)
    return read()
  })
  assert.ok(state.steepedAt)
  await p.screenshot({ path: 'brew-warning.jpg', quality: 94 })
  await p.evaluate(() => step(7.1))
  await p.screenshot({ path: 'brew-bitter.jpg', quality: 94 })
  const trail = await followGuide(p, false, false, 400)
  const s = await p.evaluate(() => read())
  console.log(trail.slice(0, 10), s.served, s.ledger.wasteTea)
  assert.equal(s.ledger.wasteTea, 3000)
  assert.equal(s.batch, 1000)
  assert.equal(s.ledger.flows.茶底, -400)
  assert.equal(s.served, 1)
  assert.equal(s.ledger.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
