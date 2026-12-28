import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height] of [
    [640, 360],
    [1200, 760],
  ]) {
    const { p, errors } = await openShop(browser)
    await p.setViewportSize({ width, height })

    await p.evaluate(() => {
      window.collisions = {}
      window.observeService = async () => {
        await new Promise((done) => setTimeout(done, 40))
        const boxes = {}
        for (const id of [
          'info',
          'tips',
          'receipt',
          'coach',
          'marker',
          'turn',
        ]) {
          const r = document.getElementById(id).getBoundingClientRect()
          if (r.width) boxes[id] = r
        }
        const line = document.querySelector('#coach strong').textContent
        for (const [id, b] of Object.entries(boxes)) {
          for (const [k, a] of Object.entries(boxes)) {
            if (id >= k) continue
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
            if (w > 5 && h > 5)
              (collisions[id + ' ' + k] ??= new Set()).add(line.slice(0, 20))
          }
        }
      }
    })
    if (process.argv.includes('--turns'))
      await p.evaluate(() => {
        window.followTurns = { orient: 0, glance: 0 }
      })
    await p.evaluate(() => step(0.15))
    await p.screenshot({ path: 'opening-' + width + '.jpg' })
    const trail = await followGuide(p, false, false, 400, null, null, 1)
    await p.screenshot({ path: 'sold-' + width + '.jpg' })
    const result = await p.evaluate(async () => {
      await observeService()
      return {
        served: read().served,
        errors: Object.fromEntries(
          Object.entries(collisions).map(([k, s]) => [k, [...s]]),
        ),
      }
    })
    console.log(width, trail.length, result)
    assert.equal(result.served, 1)
    assert.ok(trail.length >= 30)
    assert.deepEqual(result.errors, {})
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
