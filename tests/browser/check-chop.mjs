import { spawnSync } from 'node:child_process'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  for (const tray of [false, true]) {
    const s = fresh()
    if (tray) s.layout.加瓜 = '后台'
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const button = tray ? 2 : 0
    await p.evaluate((button) => {
      point(-4.03, 1.06, 0.37)
      click(button)
      point(-3.53, 1.044, 0.32)
      click(button)
      step(1.65)
      click(button)
      point(-3, 1.1)
      click(button)
      point(-3.36, 1.1)
      onkeydown({ code: 'KeyW' })
      step(0.235)
      onkeyup({ code: 'KeyW' })
      onmousemove({ movementX: 0.354 / 0.002, movementY: 0.064 / 0.002 })
      step(0.01)
    }, button)
    if (!tray && process.argv.includes('--film')) {
      const frames = []
      for (let i = 0; i < 94; i++) {
        await p.evaluate((i) => {
          if (i === 6 || i === 24) onmousedown({ button: 0 })
          if (i === 12 || i === 86) onmouseup({ button: 0 })
          step(0.02)
        }, i)
        frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
      }
      const clip = spawnSync(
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
          'chop.mp4',
        ],
        { input: Buffer.concat(frames) },
      )
      assert.equal(clip.status, 0, clip.stderr.toString())
    } else
      for (let i = 1; i <= 7; i++) {
        const n = await p.evaluate(
          ({ button, i }) => {
            click(button)
            step(i === 1 ? 0.24 : 0.11)
            return read()
          },
          { button, i },
        )
        assert.equal(n.prep.stroke?.n, i, JSON.stringify(n.prep))
        assert.equal(n.prep.stroke.hand, button / 2)
        assert.equal(n.melon + n.prep.catchDates.length, Math.max(0, i - 2))
        if ((!tray && i <= 3) || (tray && i === 6))
          await p.screenshot({
            path: tray ? 'chop-tray.jpg' : 'chop-' + i + '.jpg',
            quality: 94,
          })
        await p.evaluate(() => step(0.16))
      }
    const end = await p.evaluate(() => read())
    assert.equal(tray ? end.prep.catchDates.length : end.melon, 5)
    assert.equal(end.prep.rinds, 1)
    console.log(tray ? '右手接瓜盒' : '左手加瓜台', end.prep.finished)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
