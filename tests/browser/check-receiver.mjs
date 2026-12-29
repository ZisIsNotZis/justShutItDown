import { career } from '../../tools/sim/simulate-career.mjs'
import { openShop } from './browser-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const film = process.argv.includes('--film')
const { s } = career({ shifts: 4 })
act(s, '订瓜', 0)
tick(s, film ? 14.25 : 18)
act(s, '接单开关', 0)
act(s, '接单开关', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const load = await p.evaluate((film) => {
    point(-4.01, 0.749, 0.607)
    click()
    point(-3.55, 0.749, 0.607)
    click(2)
    point(film ? -1.24 : -1.84, film ? 1.24 : 1.05)
    onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: 0 })
    step(film ? 0.02 : 0.71)
    return read()
  }, film)
  if (film) {
    const dir = mkdtempSync('/tmp/receiver-')
    console.log(dir)
    try {
      for (let i = 0; i < 90; i++) {
        await p.evaluate(() => step(1 / 24))
        await p.screenshot({ path: dir + '/' + i + '.jpg', quality: 90 })
      }
      assert.equal((await p.evaluate(() => read())).prepper.received, 1)
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-framerate',
        '24',
        '-i',
        dir + '/%d.jpg',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'receiver.mp4',
      ])
    } finally {
      rmSync(dir, { recursive: true })
    }
  } else {
    console.log(load.prepper)
    assert.equal(load.prepper.hands[0]?.tool, '瓜箱')
    assert.equal(load.prepper.hands[1]?.tool, '托箱')
    assert.equal(load.supply.eta, null)
    await p.screenshot({ path: 'prep-receive.jpg', quality: 94 })
  }
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(16)
    return read()
  })
  assert.equal(end.prepper.received, 1)
  assert.equal(end.supply.flats, (s.supply.flats ?? 0) + 1)
  assert.equal(end.prepper.fruitLoaded, 2)
  assert.equal(end.melon, 10)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
