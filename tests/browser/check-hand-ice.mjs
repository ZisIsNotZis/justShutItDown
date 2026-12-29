import { execFileSync } from 'node:child_process'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(s) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
  }
  await load(prepared('slush'))
  await p.evaluate(() => {
    point(1.1, 1.56, -0.14)
    click(2)
    point(1.1, 1.386, 0.272)
    click(2)
    point(0, 1.2, 0.1)
    window.iceNotes = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.abs(this.buffer.duration - 0.18) < 0.0001) iceNotes.push(args[0])
      return start.apply(this, args)
    }
  })
  const film = process.argv.includes('--film')
  const frames = []
  const capture = async () =>
    frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
  if (film) await capture()
  await p.evaluate(() => {
    onkeydown({ code: 'KeyE', preventDefault() {} })
    onkeyup({ code: 'KeyE' })
  })
  const advance = async (n) => {
    for (let i = 0; i < n; i++) {
      await p.evaluate(() => step(0.02))
      if (film) await capture()
    }
  }
  await advance(8)
  const s = await p.evaluate(() => read())
  await p.screenshot({ path: 'hand-ice.jpg', quality: 94 })
  const notes = await p.evaluate(() => iceNotes)
  console.log(notes)
  assert.equal(notes.length, 3)
  assert.ok(Math.abs(notes[2] - notes[0] - 0.11) < 0.001)
  await advance(4)
  await p.screenshot({ path: 'ice-fall.jpg', quality: 94 })
  await advance(17)
  if (film)
    execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '20',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '17',
        '-movflags',
        '+faststart',
        'ice-fall.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
  assert.equal(await p.evaluate(() => iceNotes.length), 3)
  assert.deepEqual(errors, [])
  assert.equal(s.hands[0].ice, 3)
  assert.equal(s.hands[1].count, 1)
  console.log('手中冰沙三份冰，冰斗剩一格')
} finally {
  await browser.close()
}
