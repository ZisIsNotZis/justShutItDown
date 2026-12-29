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
  for (const c of s.hands) c.tea = 220
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  if (process.argv.includes('--video')) {
    // 100 Hz controlled gameplay, replayed at 20 fps without invented frames.
    const frames = []
    await p.evaluate(() => point(-0.36, 0.94))
    for (let i = 0; i < 84; i++) {
      await p.evaluate((i) => {
        if ([6, 18, 35, 59].includes(i)) click()
        else step(0.01)
      }, i)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
    }
    assert.equal(await p.evaluate(() => read().hands[0]?.label.n), 3)
    const encoded = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '20',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-crf',
        '17',
        '-movflags',
        '+faststart',
        'transfer.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(encoded.status, 0, encoded.stderr?.toString())
  }
  const placed = await p.evaluate(() => {
    point(-0.36, 0.94)
    click()
    step(0.085)
    return read()
  })
  assert.equal(placed.slots[0].label.n, 3)
  await p.screenshot({ path: 'transfer.jpg', quality: 89 })
  const end = await p.evaluate(() => {
    point(-0.36, 1.14)
    click()
    step(0.2)
    if (read().hands[0]?.label.n !== 3) throw Error('杯身命中区域丢失')
    point(-0.36, 0.94)
    click()
    step(0.21)
    point(0, 0.94)
    click(2)
    step(0.03)
    click()
    step(0.2)
    return read()
  })
  assert.equal(end.slots[0].label.n, 3)
  assert.equal(end.slots[1], null)
  assert.equal(end.hands[0].label.n, 4)
  assert.equal(end.hands[1], null)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
