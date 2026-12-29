import { setup } from '../../tools/sim/simulate-recovery.mjs'
import { act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = setup(0, '空奶柜')
  act(s, '接单开关', 0)
  tick(s, 26.6)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  for (const [name, path] of [
    ['captureMilkCredit', 'milk-credit.jpg'],
    ['captureCarton', 'milk-carry.jpg'],
  ])
    await p.exposeFunction(name, () =>
      p.screenshot({ path, quality: 94 }).then(() => true),
    )
  await p.keyboard.press('h')
  await p.keyboard.press('h')
  for (let i = 0; i < 4; i++) {
    const trail = await followGuide(p, false, i > 0)
    const result = await p.evaluate(() => read())
    console.log(
      i,
      result.served,
      result.money,
      trail.filter((t) => /奶盒|赊两盒|收茶台下/.test(t)),
    )
    assert.equal(result.served, i + 1)
  }
  await p.keyboard.press('c')
  await followGuide(p, true)
  const report = await p.evaluate(() => read().history[0])
  console.log(report.flows, report.net)
  assert.equal(report.flows.鲜奶赊购, -1400)
  assert.equal(report.credit.drawn, report.credit.repaid)
  assert.equal(report.net, 632)
  await p.screenshot({ path: 'milk-recovery.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
