import { openShop } from './browser-fixture.mjs'
import { checkMilk } from './check-milk.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const double of [false, true]) {
    const { p, enter, errors } = await openShop(browser)
    await checkMilk(p, enter, double)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
