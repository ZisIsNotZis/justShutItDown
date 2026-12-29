import { mixedStand } from '../../tools/mixed-stand.mjs'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const manual = process.argv.includes('--manual')
  const teach = process.argv.includes('--teach')
  const s = mixedStand(manual, teach)
  const { p, enter, errors } = await openShop(browser)
  if (process.argv.includes('--fast'))
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          'r.render(scene, cam)',
          'scene.updateMatrixWorld();cam.updateMatrixWorld()',
        ),
      })
    })
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.removeItem('coach')
  }, s)
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  await p.exposeFunction('saveStand', async () => {
    if (!process.argv.includes('--fast'))
      await p.screenshot({
        path: teach
          ? 'mixed-lesson.jpg'
          : manual
            ? 'mixed-manual.jpg'
            : 'mixed-stand.jpg',
        quality: 94,
        // A software renderer can still be draining the preceding accelerated shift.
        timeout: 120_000,
      })
  })
  await p.evaluate(() => {
    window.trace = []
    window.observeService = async (s) => {
      if (
        s.blender.cup &&
        document.querySelector('#coach strong').textContent.includes('拿杯')
      )
        window.parallel = true
      if (
        !window.shot &&
        s.blender.cup?.label?.n === 3 &&
        !s.blender.cup.blended
      ) {
        window.shot = true
        await window.saveStand()
      }
      const line = document.querySelector('#coach strong').textContent
      if (!window.shot && !s.staff && line.includes('取出第 2 杯')) {
        window.shot = true
        await window.saveStand()
      }
      const a = [
        Math.round(s.time * 10) / 10,
        line,
        s.hands.map((c) => c?.label?.n || c?.tool),
        s.blender.cup?.label?.n,
        s.staff?.task,
        s.shaker?.finished,
        s.staff?.packed,
      ]
      if (trace.at(-1)?.[1] !== line) trace.push(a)
    }
  })
  try {
    await followGuide(p, false, true, 1550, s.book.queue[0].id, null, 4)
  } catch (error) {
    console.error(
      await p.evaluate(() => window.trace.slice(-8)).catch(() => []),
    )
    throw error
  }
  {
    const [end, trace] = await p.evaluate(() => [read(), window.trace])
    if (process.argv.includes('--trace') || end.served !== 4)
      console.log(trace.map((x) => x.join(' ')).join('\n'))
    console.log(
      end.served,
      end.ledger.flows.售茶,
      end.staff?.standCups,
      end.shaker?.finished,
      end.staff?.packed,
      end.time,
    )
    assert.deepEqual(errors, [])
    if (teach) assert.equal(end.ledger.staffPearls, 4)
    assert.equal(end.served, 4)
    assert.equal(end.ledger.errors, 0)
    assert.equal(end.ledger.flows.售茶, 5400)
    assert.equal(end.kitchen.pot.left, 0)
    if (!manual) {
      assert.equal(end.staff?.standCups, 2)
      assert.equal(end.staff?.packed, 4)
      assert.ok(end.shaker?.finished >= 1)
      assert.ok(await p.evaluate(() => window.parallel))
      assert.ok(await p.evaluate(() => window.shot))
    } else assert.equal(end.ledger.manualRinses, 2)
    assert.equal(end.book.people.小区保安.party.length, 3)
  }
} finally {
  await browser.close()
}
