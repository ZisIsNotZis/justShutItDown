import { handover } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const exchange = process.argv.includes('--exchange')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const initial = handover(true, false)
  initial.syrup.left = 0
  if (exchange)
    Object.assign(initial.syrup, {
      full: 0,
      empty: 5,
      delivery: { at: initial.time, left: 5 },
    })
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, initial)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 1.88, -0.03)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    onkeydown({ code: 'KeyA' })
    step(0.39)
    onkeyup({ code: 'KeyA' })
    onmousemove({ movementX: 1.06 / 0.002, movementY: 0.54 / 0.002 })
    step(2.82)
  })
  const film = process.argv.includes('--film')
  const frames = []
  const seen = new Set()
  for (let i = 0; i < (exchange ? 145 : 100); i++) {
    const w = await p.evaluate(() => {
      step(0.04)
      return read().staff
    })
    if (w.release && !seen.has(w.task)) {
      console.log(i, w.task, w.release)
      seen.add(w.task)
      await p.screenshot({
        path:
          {
            取白糖瓶: 'empty',
            白瓶换糖: 'exchange',
            取整糖瓶: 'lower',
            换糖瓶: 'install',
            归还空糖瓶: 'return',
          }[w.task] + '-bottle.jpg',
        quality: 91,
      })
    }
    if (film) frames.push(await p.screenshot({ type: 'jpeg', quality: 90 }))
  }
  assert.deepEqual(
    [...seen],
    [
      ...(exchange ? ['取白糖瓶', '白瓶换糖'] : ['取整糖瓶']),
      '换糖瓶',
      '归还空糖瓶',
    ],
  )
  // The worker can now pass the observer. Keep the player still and
  // verify both handoffs instead of assuming a blocked sealing station.
  const s = await p.evaluate(() => {
    for (let i = 0; i < 300 && read().staff.served < 2; i++) step(0.1)
    return read()
  })
  console.log(s.staff.task, s.staff.target, s.staff.served)
  assert.equal(s.staff.served, 2)
  assert.equal(s.syrup.left, 17)
  assert.equal(s.syrup.empty, exchange ? 5 : 1)
  if (exchange) assert.equal(s.syrup.delivery.left, 4)
  assert.deepEqual(errors, [])
  if (film) {
    const r = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '25',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'bottle-motion.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(r.status, 0, r.stderr.toString())
  }
} finally {
  await browser.close()
}
