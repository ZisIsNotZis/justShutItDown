import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { fresh, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const shift of [true, false]) {
    const s = fresh()
    prepareFive(s)
    act(s, '五连杯', shift ? 1 : 0)
    act(s, '瓜盆', shift ? 0 : 1)
    const { p, enter, errors } = await openShop(browser)
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      window.onpagehide = null
    }, s)
    await p.reload()
    await enter()
    const result = await p.evaluate((shift) => {
      point(-2.04, 0.94, 0.42)
      if (shift) onkeydown({ code: 'ShiftLeft' })
      else {
        onmousedown({ button: 0 })
        onmousedown({ button: 2 })
      }
      step(0.01)
      onkeydown({ code: 'KeyD' })
      onmousemove({ movementX: 145, movementY: 0 })
      step(0.099)
      onkeyup({ code: 'KeyD' })
      if (shift) onkeyup({ code: 'ShiftLeft' })
      else onmouseup()
      return read()
    }, shift)
    console.log(
      shift,
      result.slots.slice(3, 8).map((c) => c?.fruit),
      result.hands.map((c) => c?.count),
    )
    assert.deepEqual(
      result.slots.slice(3, 8).map((c) => !!c?.fruit),
      [true, true, false, false, false],
    )
    assert.deepEqual(
      result.hands.map((c) => c.count),
      [3, 3],
    )
    await p.evaluate(() => step(0.14))
    if (shift) await p.screenshot({ path: 'basin.jpg', quality: 94 })
    const back = await p.evaluate((shift) => {
      if (shift) onkeydown({ code: 'ShiftLeft' })
      else {
        onmousedown({ button: 2 })
        onmousedown({ button: 0 })
      }
      step(0.01)
      onkeydown({ code: 'KeyA' })
      onmousemove({ movementX: -145, movementY: 0 })
      step(0.099)
      onkeyup({ code: 'KeyA' })
      step(0.1)
      if (shift) onkeyup({ code: 'ShiftLeft' })
      else onmouseup()
      return read()
    }, shift)
    for (const c of back.hands) assert.equal(c.count, 3)
    assert.deepEqual(back.slots, result.slots)
    assert.deepEqual(errors, [])
    if (shift && process.argv.includes('--video')) {
      await p.evaluate((s) => {
        localStorage.tea1 = JSON.stringify(s)
        localStorage.coach = 'off'
        window.onpagehide = null
      }, s)
      await p.reload()
      await enter()
      await p.evaluate(() => point(-2.04, 0.94, 0.42))
      const frames = []
      for (let i = 0; i < 90; i++) {
        await p.evaluate((i) => {
          if (i === 6) onkeydown({ code: 'ShiftLeft' })
          if (i === 15) onkeydown({ code: 'KeyD' })
          if (i === 43) {
            onkeyup({ code: 'KeyD' })
            onkeyup({ code: 'ShiftLeft' })
          }
          if (i === 62) onkeydown({ code: 'KeyA' })
          if (i === 76) onkeyup({ code: 'KeyA' })
          step(0.02)
        }, i)
        frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
      }
      const end = await p.evaluate(() => read())
      assert.ok(end.slots.slice(3, 8).every((c) => c?.fruit))
      assert.equal(end.hands[0].count, 0)
      assert.equal(end.hands[1], null)
      const video = spawnSync(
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
          '18',
          '-movflags',
          '+faststart',
          'basin.mp4',
        ],
        { input: Buffer.concat(frames) },
      )
      assert.equal(video.status, 0, video.stderr?.toString())
      assert.deepEqual(errors, [])
    }
    await p.close()
  }
} finally {
  await browser.close()
}
