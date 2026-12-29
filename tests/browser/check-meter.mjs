import { spawnSync } from 'node:child_process'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (e) => console.error(e))
  p.setDefaultTimeout(5000)
  const s = fresh()
  for (let i = 9; i <= 11; i++) s.slots[i] = { ...cup(), tea: 220, until: 180 }
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const loaded = await p.evaluate(() => {
    const turn = () => {
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.02)
    }
    point(0.86, 1.22, 3.08 - 2.914)
    turn()
    click()
    point(0.86, 0.816, 3.08 - 2.741)
    click()
    point(0.86, 1.22, 3.08 - 2.914)
    onmousedown({ button: 0 })
    step(0.62)
    onmouseup()
    turn()
    point(1.08, 1.06, 0.42)
    return read()
  })
  assert.equal(loaded.hands[0]?.count, 3, JSON.stringify(loaded.hands))
  assert.equal(loaded.kitchen.milk, 390)
  if (process.argv.includes('--sweep')) {
    const frames = []
    for (let i = 0; i < 72; i++) {
      await p.evaluate((i) => {
        if (i === 4) onmousedown({ button: 0 })
        if (i === 7) onkeydown({ code: 'KeyD' })
        if (i === 35) {
          onkeyup({ code: 'KeyD' })
          onmouseup()
        }
        step(0.01)
      }, i)
      const frame = await p.screenshot({ type: 'jpeg', quality: 92 })
      frames.push(frame)
      if (i === 31) await p.screenshot({ path: 'milk-row.jpg', quality: 93 })
    }
    const result = await p.evaluate(() => read())
    assert.deepEqual(
      result.hands[0].shots.map((a) => a.id),
      [9, 10, 11],
    )
    assert.equal(result.hands[0].count, 0)
    assert.deepEqual(
      result.slots.slice(9, 12).map((c) => c.milk),
      [130, 130, 130],
    )
    const f = spawnSync(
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
        'milk-row.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(f.status, 0, f.stderr.toString())
  } else {
    await p.screenshot({ path: 'meter.jpg', quality: 94 })
    await p.evaluate(() => {
      click()
      step(0.09)
      read()
    })
    await p.screenshot({ path: 'meter-pour.jpg', quality: 94 })
    await p.reload()
    await enter()
    const skipped = await p.evaluate(() => {
      point(1.08, 1.06, 0.42)
      onmousedown({ button: 0 })
      onmousemove({ movementY: -160, movementX: 0 })
      step(0.02)
      point(1.72, 1.06, 0.42)
      onmouseup()
      onmousemove({ movementY: 160, movementX: 0 })
      step(0.02)
      return read().hands[0].count
    })
    assert.equal(skipped, 2)
    const result = await p.evaluate(() => {
      point(1.08, 1.06, 0.42)
      onmousedown({ button: 0 })
      point(1.72, 1.06, 0.42)
      point(1.08, 1.06, 0.42)
      onmouseup()
      point(2.94, 1.066, 0.256)
      click()
      return read()
    })
    assert.deepEqual(
      result.slots.slice(9, 12).map((c) => c.milk),
      [130, 130, 130],
    )
    assert.equal(result.hands[0], null)
    assert.equal(result.ledger.wasteMilk, 0)
    assert.ok(result.meter.ready > result.time)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
