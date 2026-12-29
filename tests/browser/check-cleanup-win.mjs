import { act } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openRush } from '../../tools/sim/simulate-open.mjs'
import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  let s = previousShift(),
    failed,
    recovered
  for (const timed of [-1, -2, -3, -1, -2, -3]) {
    let r = openRush(s, true, Infinity, 300, null, true, {
      rehire: true,
      prepare: true,
      walk: aisleWalk(),
      timed,
      pot: 'lift',
      alternate: true,
      duties: s.day === 11 ? [['店员清皮']] : [],
    })
    s = r.closed
    assert.equal(s.phase, 'closed')
    const d = s.history[0]
    if (d.day === 11) {
      failed = d
      assert.notEqual(d.witness.id, d.reply.id)
      assert.equal(d.witness.office.id, d.reply.id)
      assert.equal(d.reply.next, 30)
      assert.equal(d.reply.outcome, '卫生')
      assert.equal(d.missed, 0)
    } else if (!recovered) {
      if (d.missed || d.contracts < 100) {
        assert.equal(s.calls.cleanupDue.day, failed.day)
        assert.equal(d.cleanupQuote, undefined)
      } else {
        recovered = d
        assert.ok(d.prepper.bags > 0)
        assert.equal(d.reply.paid, 100)
        assert.equal(d.reply.next, 100)
        assert.equal(d.witness, undefined)
        assert.ok(d.cleanupQuote.includes('小禾送了' + d.prepper.bags + '袋'))
        assert.equal(s.calls.cleanupDue, undefined)
      }
    }
    console.log(d.day, d.cups, d.missed, d.cleanupQuote)
  }
  assert.ok(recovered && recovered.day >= 13)
  assert.equal(s.calls.cleanupWin.day, recovered.day)

  act(s, '次日', 0)
  const { p, enter, errors } = await openShop(browser)
  for (let i = 0; i < 2; i++) {
    if (i) await p.reload()
    else await reloadShop(p, s)
    await enter()
    await p.evaluate(() => {
      onkeydown({ code: 'KeyB' })
      onkeydown({ code: 'ArrowUp' })
      step(0.1)
    })
    const log = p.locator('#balance')
    assert.match(await log.innerText(), /百杯这局我认输/)
    assert.ok((await log.innerText()).includes(recovered.cleanupQuote))
    await log
      .getByText('厨余回访')
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await p.screenshot({ path: 'cleanup-win.jpg', quality: 90 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
