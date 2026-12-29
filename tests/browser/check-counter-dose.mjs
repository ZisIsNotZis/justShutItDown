import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pair } from '../../tools/mixed-sugar.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
let encoder
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', console.error)
  const recording = process.argv.includes('--record')
  encoder =
    recording &&
    spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '24',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '18',
        '-movflags',
        '+faststart',
        'counter-dose.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  async function run(frames) {
    if (!encoder) return p.evaluate((n) => step(n / 24), frames)
    for (let i = 0; i < frames; i++) {
      await p.evaluate(() => step(1 / 24))
      const image = await p.screenshot({ type: 'jpeg', quality: 94 })
      if (!encoder.stdin.write(image)) await once(encoder.stdin, 'drain')
    }
  }
  const s = pair()
  s.money = 35
  s.hands[0].tea = 220
  s.hands[1].tea = 220
  act(s, 1, 0)
  act(s, '鲜奶', 0)
  act(s, 1, 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 1.28, 0.15)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  await run(7)
  await p.evaluate(() => click())
  await run(6)
  await p.screenshot({ path: 'counter-milk.jpg' })
  if (!recording) {
    const paused = await p.evaluate(() => read())
    assert.equal(paused.kitchen.milk, 650)
    assert.equal(paused.hands[0].milk, undefined)
    assert.ok(paused.hands[0].dose)
    await p.reload()
    await enter()
    const resumed = await p.evaluate(() => read())
    assert.deepEqual(resumed.dosePose, paused.dosePose)
    assert.equal(resumed.hands[0].dose.start, paused.hands[0].dose.start)
    await p.screenshot({ path: 'dose-resume.jpg' })
  }
  await run(4)
  await p.evaluate(() => click(2))
  await run(20)
  await p.evaluate(() => onkeydown({ code: 'KeyD' }))
  await run(7)
  await p.evaluate(() => onkeyup({ code: 'KeyD' }))
  await run(3)
  await p.evaluate(() => click())
  await run(5)
  await p.screenshot({ path: 'counter-sugar.jpg' })
  await run(7)
  await p.evaluate(() => click(2))
  await run(5)
  await p.evaluate(() => click(2))
  await run(18)
  if (encoder) {
    const closed = once(encoder, 'close')
    encoder.stdin.end()
    assert.equal((await closed)[0], 0)
  }
  const state = await p.evaluate(() => read())
  assert.equal(state.syrup.left, 17)
  assert.equal(state.kitchen.milk, 520)
  assert.deepEqual(
    state.hands.map((c) => [c.milk, c.sugar]),
    [
      [130, 1],
      [130, 2],
    ],
  )
  assert.deepEqual(errors, [])
} finally {
  if (encoder && encoder.exitCode == null) encoder.kill()
  await browser.close()
}
