import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { captureAudio, renderAudio, saveFilm } from '../../tools/shop-film.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (e) => console.log(e.message))
  p.on('requestfailed', (r) => console.log(r.url().slice(-60), r.failure()))
  const s = fresh()
  const cold = process.argv.includes('--cold')
  if (cold) s.prep.coldUntil = 40
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, 2)
  act(s, '洗瓜', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await captureAudio(p, 52)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-2.8, 1.12, 0.06)
    onmousemove({ movementX: -0.145 / 0.002, movementY: 0 })
    onkeydown({ code: 'KeyL' })
    step(0.18)
    onmousedown({ button: 0 })
  })
  const frames = []
  const film = process.argv.includes('--film')
  const strokes = []
  const cuts = []
  for (let i = 0; i < 52; i++) {
    const [n, count, rinds, age, at] = await p.evaluate((i) => {
      window.frameTime = i * 0.04
      step(0.04)
      const s = read()
      return [
        s.prep.stroke?.n,
        s.melon,
        s.prep.rinds,
        s.time - s.prep.lastCut,
        s.prep.lastCut,
      ]
    }, i)
    if (n) {
      assert.equal(count, Math.max(n - 2, 0))
      assert.equal(rinds, Number(n >= 2))
      if (n > strokes.length) {
        strokes.push(at)
        cuts.push(i)
      }
      if (n === 1 && age >= 0.155 && age < 0.195)
        await p.screenshot({ path: 'cut-open.jpg', quality: 94 })
      if (n === 4 && age > 0.075 && age < 0.115)
        await p.screenshot({
          path: cold ? 'cold-flight.jpg' : 'cut-flight.jpg',
          quality: 94,
        })
    }
    if (film) frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
  }
  console.log(strokes)
  assert.equal(strokes.length, 7)
  if (cold) {
    const end = await p.evaluate(() => read())
    assert.equal(end.fruitDates.length, 5)
    assert.ok(end.fruitDates.every((t) => t > end.prep.stroke.until))
    console.log(
      '五份在冰层里分别延长',
      end.fruitDates.map((t) => t - end.prep.stroke.until),
    )
  }
  assert.deepEqual(errors, [])
  const data = await renderAudio(p)
  // With a 40 ms capture step, contact at 176 ms falls five frames
  // after the cut and before the next stroke. The receiver is on the right.
  for (const start of cuts.slice(2)) {
    const offset = (start + 5) * 1920 * 2
    let left = 0,
      right = 0
    for (let i = offset; i < offset + 3840; i += 2) {
      left += data[i] ** 2
      right += data[i + 1] ** 2
    }
    assert.ok(
      right > left * 1.2 && right > 0.01,
      JSON.stringify({ start, left, right }),
    )
  }
  if (film) saveFilm('cut-row.mp4', frames, data)
} finally {
  await browser.close()
}
