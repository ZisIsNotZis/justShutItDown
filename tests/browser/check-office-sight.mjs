import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { visibleOffer } from '../../src/office.js'
import { fresh } from '../../src/shop.js'
import { open, serve, earned } from '../../tools/sim/simulate-office.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const conflicts = []
  for (const kind of ['reply', 'offer']) {
    const s = kind === 'reply' ? fresh() : earned(3)
    if (kind === 'reply') {
      open(s)
      serve(s)
      assert.ok(s.ledger.reply)
    } else assert.equal(visibleOffer(s).qty, 5)
    await reloadShop(p, s, 'continuous')
    await enter()
    for (const [width, height] of [
      [1200, 760],
      [900, 540],
      [640, 360],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForFunction(
        ([w, h]) => {
          const c = document.querySelector('canvas')
          return c.clientWidth === w && c.clientHeight === h
        },
        [width, height],
        { polling: 30, timeout: 3000 },
      )
      for (const x of [3.58, 2.34, 1.1]) {
        await p.evaluate((x) => {
          point(x, 1.46, -0.495)
          step(0.12)
        }, x)
        const name = kind + '-' + width + '-' + x
        const frame = await p.screenshot({ path: name + '.jpg', quality: 93 })
        // A resize can clear the WebGL buffer after the last synthetic
        // frame. Require the cream paper itself, not just free DOM space.
        const pixels = await p.evaluate(async (bytes) => {
          const bitmap = await createImageBitmap(
            new Blob([bytes], { type: 'image/jpeg' }),
          )
          const w = bitmap.width,
            h = Math.floor(bitmap.height * 0.16)
          const ctx = new OffscreenCanvas(w, h).getContext('2d')
          ctx.drawImage(bitmap, 0, 0)
          bitmap.close()
          const data = ctx.getImageData(0, 0, w, h).data
          let count = 0
          for (let i = 0; i < data.length; i += 4)
            if (
              data[i] > 240 &&
              data[i + 1] > 221 &&
              data[i + 1] < 246 &&
              data[i + 2] > 174 &&
              data[i + 2] < 207
            )
              count++
          return count
        }, new Uint8Array(frame))
        assert.ok(
          pixels > width * height * 0.005,
          name + ' paper pixels ' + pixels,
        )
        const blocked = await p.evaluate(
          ({ x, kind }) => {
            // Independent projection at the service window, facing straight ahead.
            const pitch = Math.atan2(0.11, 2.035)
            const f = innerHeight / 2 / Math.tan((35 * Math.PI) / 180)
            const y = (v) =>
              innerHeight / 2 - f * Math.tan(Math.atan2(v - 1.57, 1.72) + pitch)
            const left = Math.max(0, innerWidth / 2 + (f * (1.55 - x)) / 1.69)
            const right = Math.min(
              innerWidth,
              innerWidth / 2 + (f * (3.13 - x)) / 1.69,
            )
            const top = Math.max(0, y(2.5395)),
              bottom = y(kind === 'offer' ? 2.076 : 2.2545)
            const bad = []
            for (const id of ['info', 'receipt', 'coach', 'tips']) {
              const el = document.getElementById(id)
              const b = el.getBoundingClientRect()
              if (el.hidden || getComputedStyle(el).visibility === 'hidden')
                continue
              const dx = Math.min(right, b.right) - Math.max(left, b.left)
              const dy = Math.min(bottom, b.bottom) - Math.max(top, b.top)
              if (dx > 5 && dy > 4)
                bad.push([id, Math.round(dx), Math.round(dy)])
            }
            return bad
          },
          { x, kind },
        )
        if (blocked.length) conflicts.push([name, blocked])
      }
    }
  }
  console.log(JSON.stringify(conflicts))
  assert.deepEqual(errors, [])
  assert.deepEqual(conflicts, [])
} finally {
  await browser.close()
}
