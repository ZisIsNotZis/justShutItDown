import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 3000
  s.teaDate = 240
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    click()
    click()
    step(9.55)
    point(0.067, 0.29, 0.755)
    return read()
  })
  assert.equal(start.jug.dock.tea, 1500)
  assert.equal(start.clean.jugSpill, 300)
  assert.ok(start.clean.floorTea > 550)
  await p.screenshot({ path: 'jug-overflow.jpg', quality: 95 })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    click()
    point(2.94, 0.23, 0.765)
    click(2)
    point(0.067, 0.01, 1.02)
    onmousedown({ button: 2 })
    step(1.5)
    onmouseup()
    point(2.94, 0.23, 0.765)
    click(2)
    point(2.94, 0.6, 0.67)
    click()
    point(0.067, 0.33, 0.68)
    onmousedown({ button: 0 })
    step(0.6)
    onmouseup()
    return read()
  })
  assert.equal(after.jug.running, false)
  assert.equal(after.clean.jugSpill, 0)
  assert.equal(after.clean.floorTea, 0)
  assert.ok(Math.abs(after.tea + 1500 + after.ledger.spilled - 3000) < 1e-6)
  const { levels, samples } = await p.evaluate(async () => {
    const { tapAudio } = await import('/src/tap-audio.js')
    const ctx = new OfflineAudioContext(1, 48000 * 5, 48000)
    const stream = tapAudio(ctx)
    const events = [150, 1350, 1500, 1500, null]
    const set = (i) =>
      events[i] === null
        ? stream.stop()
        : stream.update({ tea: events[i] }, false, true, i === 3)
    set(0)
    const actions = events.slice(1).map((_, i) =>
      ctx.suspend(i + 1).then(() => {
        set(i + 1)
        return ctx.resume()
      }),
    )
    const data = (await ctx.startRendering()).getChannelData(0)
    await Promise.all(actions)
    const levels = events.map((_, i) => {
      let power = 0,
        cross = 0
      for (let j = i * 48000 + 9600; j < (i + 1) * 48000; j++) {
        power += data[j] * data[j]
        if (data[j - 1] <= 0 && data[j] > 0) cross++
      }
      return { cross, rms: Math.sqrt(power / 38400) }
    })
    return { levels, samples: Array.from(data) }
  })
  console.log(levels)
  for (let i = 1; i < 4; i++) assert.ok(levels[i].cross > levels[i - 1].cross)
  assert.ok(levels[4].rms < 0.0001)
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-i',
      '-',
      '-af',
      'volume=6dB',
      'jug-sound.mp3',
    ],
    { input: Buffer.from(new Float32Array(samples).buffer) },
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
