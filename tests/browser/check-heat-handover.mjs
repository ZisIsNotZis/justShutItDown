import { followGuide } from './follow-guide.mjs'
import { handoverFrames } from '../../tools/heat-handover-fixture.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const [key, s] of Object.entries(handoverFrames())) {
    await reloadShop(p, s, 'continuous', { alternateCups: 'off' })
    await enter()
    const hint = () => p.locator('#coach strong').textContent()
    const text = key === 'pickup' ? /趁阿满来接杯/ : /趁侧垫加热/
    assert.doesNotMatch(await hint(), text)
    await p.keyboard.press('Shift+n')
    await p.evaluate(() => step(0.03))
    console.log(key, await hint())
    assert.match(await hint(), text)
    await p.screenshot({ path: 'heat-' + key + '.jpg', quality: 94 })
    const after = await p.evaluate(() => {
      point(-1.78, 1.1)
      click()
      point(-2.7, 1.56, 0.594)
      click()
      return read()
    })
    console.log(after.hands, await hint())
    assert.equal(after.hands[0]?.label?.n, s.printer.roll[0].n)
    assert.equal(after.hands[0]?.label?.drink, s.printer.roll[0].drink)
    assert.equal(
      after.slots[2]?.label?.n ?? after.staff.hands[1]?.label?.n,
      s.slots[2].label.n,
    )
    await p.reload()
    await enter()
    assert.equal(await p.evaluate(() => localStorage.alternateCups), 'on')
    assert.equal(
      await p.evaluate(() => read().hands[0]?.label?.n),
      s.printer.roll[0].n,
    )
    if (key === 'pickup' && process.argv.includes('--finish')) {
      const trail = await followGuide(
        p,
        false,
        true,
        3300,
        s.book.queue[0].id,
        undefined,
        12,
      )
      const end = await p.evaluate(() => read())
      console.log(
        trail.slice(-10),
        end.served,
        end.time,
        end.ledger.errors,
        end.ledger.flows.售茶,
      )
      assert.equal(end.served, 12)
      assert.equal(end.ledger.flows.售茶, 12800)
      assert.equal(end.ledger.errors, 0)
      assert.equal(end.blackPot.ml, 380)
      assert.ok(Math.abs(end.tea - 1240) < 0.001)
      await p.screenshot({ path: 'heat-finish.jpg', quality: 94 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
