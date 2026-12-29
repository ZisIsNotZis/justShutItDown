import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stagedFruit } from '../../tools/portion-fixture.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const tray of [false, true]) {
    await reloadShop(p, stagedFruit(tray))
    await enter()
    const during = await p.evaluate(() => {
      point(-2.4, 0.728, 0.616)
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      point(0.25, 1.18, 0.2)
      onmousemove({ movementX: -0.94 / 0.002, movementY: 0 })
      for (let i = 0; i < 160 && !read().ledger.staffFruitCups; i++) step(0.05)
      step(0.11)
      return read()
    })
    assert.equal(
      during.prepper.hands[0]?.count,
      4,
      JSON.stringify(during.prepper),
    )
    await p.screenshot({
      path: tray ? 'portion-tray.jpg' : 'portion.jpg',
      quality: 94,
    })
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      step(16)
      return read()
    })
    assert.equal(end.ledger.staffFruitCups, 5)
    assert.ok(end.slots.slice(3, 8).every((c) => c.fruit))
    assert.equal(end.prepper.hands[0], null)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
