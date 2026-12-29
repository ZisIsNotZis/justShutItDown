import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { captureAudio, renderAudio, saveFilm } from '../../tools/shop-film.mjs'
import { missedBags } from '../../tools/waste-fixture.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, missedBags())
  const film = process.argv.includes('--film'),
    frames = [],
    n = 60
  await captureAudio(p, n)
  await p.reload()
  await enter()
  const count = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
    point(4.04, 1.002, 0.367)
    click(2)
    point(-3.97, 0.48, 0.558)
    step(0.5)
    window.notes = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (at) {
      window.notes.push([this.type, at])
      return start.call(this, at)
    }
    return read().hands.map((b) => b?.cups.length)
  })
  assert.deepEqual(count, [4, 4])
  const drops = []
  for (let i = 0; i < n; i++) {
    const total = await p.evaluate((i) => {
      window.frameTime = i * 0.04
      if (i === 6 || i === 10) onmousedown({ button: i === 6 ? 0 : 2 })
      step(0.04)
      return read().ledger.cupWaste?.filled || 0
    }, i)
    if (total > drops.length) drops.push(i)
    if (film) frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
  }
  const end = await p.evaluate(() => {
    onmouseup()
    return read()
  })
  console.log(
    drops,
    end.hands.map((b) => b?.cups.length),
    end.ledger.cupWaste,
  )
  assert.deepEqual(end.hands, [null, null])
  assert.equal(drops.length, 8)
  assert.deepEqual(end.clean.hands, [true, true])
  assert.equal(end.printer.roll.length, 100)
  assert.deepEqual(errors, [])
  const notes = await p.evaluate(() => window.notes)
  console.log(notes)
  for (const type of ['triangle', 'sawtooth']) {
    const cues = notes.filter(([sound]) => sound === type)
    assert.equal(cues.length, 8)
    cues.forEach(([, at], i) =>
      assert.ok(at > drops[i] * 0.04 && at <= drops[i] * 0.04 + 0.26),
    )
  }
  const data = await renderAudio(p)
  if (film) saveFilm('waste-run.mp4', frames, data)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, missedBags())
  await p.reload()
  await enter()
  const interrupted = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
    point(4.04, 1.002, 0.367)
    click(2)
    point(-3.97, 0.48, 0.558)
    onmousedown({ button: 0 })
    onmousedown({ button: 2 })
    step(0.1)
    onmouseup({ button: 0 })
    step(0.32)
    point(-3, 0.48, 0.558)
    step(1)
    point(-3.97, 0.48, 0.558)
    step(0.6)
    onmouseup()
    return read().hands.map((c) => c?.cups.length)
  })
  assert.deepEqual(interrupted, [3, 2])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
