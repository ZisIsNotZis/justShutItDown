import { spawnSync } from 'node:child_process'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pair } from '../../tools/mixed-sugar.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = pair()
  for (const c of s.hands) {
    delete c.label
    c.until = 390
    c.iceAt = [s.time]
  }
  Object.assign(s.hands[0], { tea: 380, ice: true })
  Object.assign(s.hands[1], {
    tea: 220,
    topTea: 220,
    ice: true,
    milk: 130,
    sugar: 2,
  })
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const frames = []
  for (let i = 0; i < 68; i++) {
    await p.evaluate((i) => {
      if (i === 6) onkeydown({ code: 'KeyD' })
      if (i === 27) onkeyup({ code: 'KeyD' })
      step(0.02)
    }, i)
    if (i === 31) await p.screenshot({ path: 'slosh.jpg', quality: 94 })
    if (process.argv.includes('--video'))
      frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
  }
  const result = await p.evaluate(() => read())
  assert.deepEqual(result.hands, s.hands)
  assert.equal(result.spill, s.spill)
  assert.deepEqual(errors, [])
  if (frames.length) {
    const f = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '25',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-crf',
        '18',
        'slosh.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(f.status, 0, f.stderr.toString())
  }
} finally {
  await browser.close()
}
