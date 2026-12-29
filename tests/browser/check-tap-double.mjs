import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { act, tick } from '../../src/shop.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const mixed of [false, true]) {
    const s = beforeOpening()
    act(s, '接单开关', 0)
    tick(s, 26.6)
    act(s, '接单开关', 0)
    assert.ok(s.book.queue[0].extraPearls)
    for (const id of [
      '取杯',
      '标签机',
      ...(mixed ? ['珍珠锅', '珍珠锅'] : []),
      1,
    ])
      act(s, id, 0)
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'on-1'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      window.delayValve = 0.55
      step(0.1)
    })
    if (mixed) await p.screenshot({ path: 'tap-mark.jpg', quality: 94 })
    if (mixed)
      await p.exposeFunction('captureRetry', async (state) => {
        console.log(state)
        assert.ok(state.fine)
        await p.screenshot({ path: 'tap-double.jpg', quality: 94 })
      })
    const steps = await followGuide(
      p,
      false,
      false,
      550,
      s.book.queue[0].id,
      undefined,
      1,
    )
    const end = await p.evaluate(() => read())
    console.log(
      steps.filter((l) => /夹线|红阀|收小|上杯/.test(l)),
      end.ledger.lastHeavyTea,
    )
    assert.equal(end.served, 1)
    assert.equal(end.ledger.flows.售茶, 1100)
    assert.equal(end.ledger.missed, 0)
    assert.equal(end.book.reviews[0].id, s.book.queue[0].id)
    if (!mixed) {
      assert.ok(steps.some((l) => l.includes('细倒')))
      assert.equal(end.ledger.cupWaste?.filled ?? 0, 0)
      continue
    }
    assert.ok(end.ledger.lastHeavyTea.tea > 200)
    assert.equal(
      steps.filter((l) => l.includes('Shift + 点红阀收小')).length,
      1,
    )
    assert.ok(steps.some((l) => l.includes('夹线')))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
