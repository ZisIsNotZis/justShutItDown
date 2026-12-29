import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import { captureAudio, renderAudio, saveFilm } from '../../tools/shop-film.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const frames = []
  const track = []
  await captureAudio(p, 20)
  for (const h of [0, 1]) {
    const s = fresh()
    prepareFive(s)
    act(s, '取杯', h)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => point(-2.4, 1.285, 0.272))
    for (let i = 0; i < 20; i++) {
      const state = await p.evaluate(
        ({ h, i }) => {
          window.frameTime = i * 0.04
          if (i === 3) click(h * 2)
          step(0.04)
          return read()
        },
        { h, i },
      )
      if (i >= 3) {
        assert.equal(state.melon, 4, JSON.stringify(state.hands))
        assert.ok(state.hands[h].dropFruit.bin)
      }
      if (i === 8)
        await p.screenshot({
          path: h ? 'scoop-left.jpg' : 'scoop-right.jpg',
          quality: 94,
        })
      if (process.argv.includes('--film'))
        frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
    }
    const data = await renderAudio(p)
    assert.ok(data.slice(15 * 1920 * 2).some((v) => Math.abs(v) > 0.01))
    track.push(...data)
  }
  if (frames.length) saveFilm('scoop-fruit.mp4', frames, track)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
