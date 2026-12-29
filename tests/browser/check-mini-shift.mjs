import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { openingShop } from '../../src/shop.js'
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
  }, openingShop(1))
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam)',
      ),
    })
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-3.71, 1.52, 0.19)
    click()
  })
  for (let i = 1; i <= 3; i++) {
    const trail = await followGuide(p, false, i > 1)
    const s = await p.evaluate(() => read())
    console.log(
      i,
      s.served,
      s.time,
      s.melon,
      s.ledger.flows,
      trail.filter((l) => l.includes('瓜')),
    )
    assert.equal(s.served, i)
    assert.equal(s.melon, [1, 0, 4][i - 1])
  }
  await p.keyboard.press('c')
  await followGuide(p, true)
  const d = await p.evaluate(() => read().history[0])
  console.log(d.net, d.won, d.closingFruit, d.flows)
  assert.equal(d.net, 312)
  assert.equal(d.closingFruit, 4)
  assert.equal(d.won, true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
