import { spawnSync } from 'node:child_process'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { cup, fixedPads as pads } from '../../src/prep.js'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(b)
  const s = fresh()
  s.slots = s.slots.map((_, i) =>
    i >= pads.length
      ? null
      : {
          ...cup(),
          tea: 300 + i,
          until: 220,
          ice: true,
        },
  )
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-1.4, 1.06, 0.42)
    onkeydown({ code: 'KeyW' })
    step(0.4)
    onkeyup({ code: 'KeyW' })
    let pitch = Math.atan2(0.51, 1.12),
      yaw = 0
    window.look = (dx, y = 1.06) => {
      const a = Math.atan2(1.57 - y, Math.hypot(0.43, dx)),
        b = Math.atan2(dx, 0.43)
      onmousemove({
        movementY: (a - pitch) / 0.002,
        movementX: (b - yaw) / 0.002,
      })
      pitch = a
      yaw = b
    }
  })
  const frames = []
  const video = process.argv.includes('--video')
  async function track(from, to, n, button = null) {
    for (let i = 1; i <= n; i++) {
      await p.evaluate(
        ({ from, to, i, n, button }) => {
          const t = i / n
          look(from + (to - from) * t * t * (3 - 2 * t))
          if (i === 1 && button != null) {
            onmousedown({ button })
            onmouseup({ button })
          }
          step(0.025)
        },
        { from, to, i, n, button },
      )
      if (video) frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
    }
  }
  async function moveBoth() {
    await track(0, -0.32, 8)
    await track(-0.32, -0.32, 10, 2)
    await track(-0.32, 0.32, 14)
    await track(0.32, 0.32, 10, 0)
    return p.evaluate(() => read())
  }
  const held = await moveBoth()
  assert.deepEqual(
    held.hands.map((c) => c?.tea),
    [306, 304],
  )
  await track(0.32, 0, 8)
  await track(0, 0, 10)
  await p.screenshot({ path: 'close-grip.jpg', quality: 92 })
  const final = await moveBoth()
  assert.deepEqual(final.slots, s.slots)
  assert.deepEqual(final.hands, [null, null])
  assert.deepEqual(errors, [])
  if (video) {
    const encode = spawnSync(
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
        'close-grip.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(encode.status, 0, encode.stderr.toString())
  }
} finally {
  await b.close()
}
