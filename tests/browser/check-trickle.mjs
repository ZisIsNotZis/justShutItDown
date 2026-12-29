import { execFileSync } from 'node:child_process'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 1000
  s.teaDate = 300
  s.slots[1] = cup()
  await reloadShop(p, s)
  await enter()
  const before = await p.evaluate(() => {
    point(0, 1.41, 0.314)
    click()
    step(3.19)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(0.99)
    return read()
  })
  assert.ok(before.trickle)
  assert.ok(Math.abs(before.slots[1].tea - 280) < 0.01)
  await p.screenshot({ path: 'trickle.jpg', quality: 92 })
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#resume')
  await p.evaluate(() => step(5))
  assert.equal(await p.evaluate(() => read().time), before.time)
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(0, 1.41, 0.314)
    step(0.8)
    click()
    step(1)
    return read()
  })
  assert.ok(!after.open && !after.trickle)
  const elapsed = after.time - before.time - 1.01
  assert.ok(
    Math.abs(after.slots[1].tea - before.slots[1].tea - elapsed * 24) < 1e-6,
  )
  assert.ok(Math.abs(after.slots[1].tea - 300) < 3)
  const { levels, pcm } = await p.evaluate(async (sampleAudio) => {
    const { tapAudio } = await import('/src/tap-audio.js')
    const ctx = new OfflineAudioContext(1, 48000 * 4, 48000)
    const sound = tapAudio(ctx)
    sound.update({ tea: 20 }, false)
    const events = [
      () => sound.update({ tea: 450 }, false),
      () => sound.update({ tea: 450 }, true),
      () => sound.update(null, false),
      () => sound.stop(),
    ]
    const pauses = events.map((event, i) =>
      ctx.suspend(0.8 * (i + 1)).then(() => {
        event()
        return ctx.resume()
      }),
    )
    const data = (await ctx.startRendering()).getChannelData(0)
    await Promise.all(pauses)
    const levels = Array.from({ length: 5 }, (_, i) => {
      const sample = data.slice(i * 38400 + 7200, (i + 1) * 38400)
      let sum = 0,
        cross = 0
      for (let j = 0; j < sample.length; j++) {
        sum += sample[j] ** 2
        if (sample[j] > 0 && sample[j - 1] <= 0) cross++
      }
      return { rms: Math.sqrt(sum / sample.length), cross }
    })
    const pcm = sampleAudio ? Array.from(data) : null
    return { levels, pcm }
  }, process.argv.includes('--audio'))
  if (pcm)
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
        'tap-sample.mp3',
      ],
      { input: Buffer.from(new Float32Array(pcm).buffer) },
    )
  console.log(before.slots[1].tea, after.slots[1].tea, levels)
  const [low, high, fine, spill, off] = levels
  assert.ok(
    low.rms > 0.001 &&
      high.cross > low.cross &&
      fine.rms < high.rms &&
      spill.cross > high.cross &&
      off.rms === 0,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
