import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  for (const id of ['装备料屏', '烧水机', '接单开关']) act(s, id, 0)
  prepareFive(s)
  tick(s, 79 - s.time)
  const day = process.argv.includes('--day')
  const continuous = day || process.argv.includes('--live')
  if (!continuous) act(s, '接单开关', 0)
  const times = []
  for (const mode of day ? ['按时接单', '不限杯数'] : ['看备料', '回订单']) {
    const gross = day || mode === '看备料'
    act(s, '回订单', 0)
    const { p, enter, errors } = await openShop(browser)
    await p.route('**/main.js*', async (route) => {
      const res = await route.fetch()
      await route.fulfill({
        response: res,
        body: (await res.text()).replace(
          'r.render(scene, cam)',
          'scene.updateMatrixWorld();cam.updateMatrixWorld();if(window.capture)r.render(scene,cam)',
        ),
      })
    })
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
    await p.evaluate((gross) => {
      point(3.33, 1.97, -0.21)
      if (gross) click()
      step(0.12)
      window.capture = true
      step(0.05)
      window.capture = false
    }, gross)
    assert.equal(
      await p.evaluate(() => read().prepPage),
      gross ? 'gross' : 'orders',
    )
    if (day) {
      const timed = mode === '按时接单'
      await p.evaluate((timed) => {
        point(2.905, 1.273, 0.302)
        if (timed) onkeydown({ code: 'ShiftLeft' })
        click()
        onkeyup({ code: 'ShiftLeft' })
        step(0.1)
        window.capture = true
        step(0.05)
        window.capture = false
      }, timed)
      assert.equal(
        await p.evaluate(() => read().book.secondsPerCup),
        timed ? 25 : undefined,
      )
      if (timed) await p.screenshot({ path: 'time-budget.jpg', quality: 94 })
    }
    if (gross && !day)
      await p.screenshot({ path: 'brew-demand.jpg', quality: 94 })
    await p.keyboard.down('Tab')
    await p.evaluate(() => step(0.05))
    assert.equal(
      (await p.locator('#receipt').innerText()).includes(
        '跟单合算 4 单 · 还要接约 1280 ml',
      ),
      gross,
    )
    await p.keyboard.up('Tab')
    if (continuous) await p.keyboard.press('Shift+h')
    const trail = await followGuide(p, false, true, 1200, null, null, 4)
    const state = await p.evaluate(() => read())
    console.log(
      mode,
      state.time,
      state.served,
      state.tea,
      state.ledger.flows,
      state.book.reviews.map((r) => r.wait),
      trail.filter((t) => /泡茶|小袋|渣/.test(t)),
    )
    assert.equal(state.served, 4)
    assert.equal(state.ledger.errors, 0)
    assert.equal(state.ledger.flows.茶底, -200)
    assert.equal(state.ledger.flows.售茶, 2500)
    assert.equal(state.batch, gross ? 2000 : 1000)
    times.push(state.time)
    if (continuous) {
      assert.ok(state.book.accepting && state.book.serial > 4)
      await followGuide(p, false, true, 1200, null, null, 6)
      const end = await p.evaluate(() => read())
      console.log(
        '六杯',
        end.time,
        end.book.serial,
        end.book.reviews.map((r) => r.wait),
        end.ledger.flows,
        end.ledger.missed,
      )
      assert.equal(end.served, 6)
      assert.equal(end.ledger.missed, 0)
      if (!day) assert.equal(end.ledger.flows.售茶, 4400)
      assert.equal(end.ledger.flows.茶底, -200)
      assert.equal(end.ledger.errors, 0)
      if (day) {
        for (let n = 7; n <= 160; n++) {
          const trail = await followGuide(p, false, true, 700, null, null, n)
          const t = await p.evaluate(() => read())
          console.log(
            n,
            Math.round(t.time),
            t.book.serial,
            t.ledger.missed,
            t.ledger.errors,
            trail.slice(-2),
          )
          if (!t.book.accepting && !t.book.queue.length) {
            console.log(
              mode,
              '结算前',
              t.served,
              t.ledger.timeAway,
              t.ledger.flows,
              t.book.trust,
            )
            await p.keyboard.press('c')
            await followGuide(p, true, false, 1500)
            const report = await p.evaluate(() => read().history[0])
            console.log(
              mode,
              '收工',
              report.cups,
              report.net,
              report.missed,
              report.errors,
              report.timeAway,
            )
            assert.equal(report.cups, t.served)
            break
          }
        }
        assert.equal(await p.evaluate(() => read().phase), 'closed')
      }
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
  if (!day) assert.ok(times[1] > times[0])
} finally {
  await browser.close()
}
