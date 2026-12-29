import { spawnSync } from 'node:child_process'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 70
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-3.16, 1.61, 0.24)
    click()
    point(-4.03, 1.06, 0.37)
    click()
    point(-3.53, 1.044, 0.32)
    click()
    step(1.65)
    click()
    point(-3, 1.1)
    click()
  })
  if (process.argv.includes('--film')) {
    await p.evaluate(() => point(-3.12, 1.24, 0.22))
    const frames = []
    for (let i = 0; i < 104; i++) {
      await p.evaluate(() => step(0.025))
      frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
    }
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
        'cutter.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(f.status, 0, f.stderr.toString())
    assert.equal((await p.evaluate(() => read())).melon, 5)
  } else {
    const mid = await p.evaluate(() => {
      point(-4.03, 1.06, 0.37)
      click(2)
      point(-3.53, 1.044, 0.32)
      click(2)
      point(-3.15, 1.24, 0.22)
      step(0.59)
      return read()
    })
    console.log(mid.prep)
    assert.ok(mid.prep.board?.cuts >= 3 && mid.prep.sink)
    await p.screenshot({ path: 'cutter.jpg', quality: 92 })
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      step(2.4)
      point(-3.16, 1.61, 0.24)
      click()
      point(-3.53, 1.044, 0.32)
      click()
      point(-3, 1.1)
      onmousedown({ button: 0 })
      step(2.4)
      onmouseup()
      return read()
    })
    console.log(end.prep)
    assert.equal(end.prep.cutter.on, false)
    assert.equal(end.prep.cutter.finished, 1)
    assert.equal(end.melon, 10)
    assert.equal(end.ledger.flows.设备, -4800)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
