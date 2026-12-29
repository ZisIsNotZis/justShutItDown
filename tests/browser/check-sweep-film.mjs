import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { captureAudio, renderAudio, saveFilm } from '../../tools/shop-film.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { cup } = await import('../../src/prep.js')
  const s = fresh()
  for (let i = 4; i <= 6; i++)
    s.slots[i] = { ...cup(), fruit: true, until: 180 }
  act(s, '捣棒', 0)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  const film = process.argv.includes('--film'),
    frames = [],
    strikes = []
  await captureAudio(p, 80)
  await p.reload()
  await enter()
  let hits
  for (let i = 0; i < 80; i++) {
    hits = await p.evaluate((i) => {
      window.frameTime = i * 0.04
      if (!i) {
        point(-1.72, 1.055, 0.42)
        onkeydown({ code: 'ShiftLeft' })
        onmousedown({ button: 0 })
        onkeyup({ code: 'ShiftLeft' })
        onkeydown({ code: 'KeyD' })
      } else if (i === 7) {
        onkeyup({ code: 'KeyD' })
        onkeydown({ code: 'KeyA' })
      } else if (i === 11) {
        onkeyup({ code: 'KeyA' })
      }
      step(0.04)
      return read()
        .slots.slice(4, 7)
        .map((c) => c.hits)
    }, i)
    if (hits.reduce((a, b) => a + b) > strikes.length) strikes.push(i)
    if (film) frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
  }
  console.log(hits, strikes)
  assert.deepEqual(hits, [4, 4, 4])
  assert.deepEqual(errors, [])
  const data = await renderAudio(p)
  function balance(frame) {
    let l = 0,
      r = 0
    for (let i = frame * 3840; i < (frame + 1) * 3840; i += 2) {
      l += data[i] ** 2
      r += data[i + 1] ** 2
    }
    return (r - l) / (r + l)
  }
  console.log(strikes.map(balance))
  assert.ok(balance(strikes[3]) < 0 && balance(strikes[11]) > 0)
  if (film) {
    saveFilm('sweep-row.mp4', frames, data)
    const { writeFileSync } = await import('node:fs')
    writeFileSync('sweep-arc.jpg', frames[strikes[3] + 3])
  }
} finally {
  await browser.close()
}
