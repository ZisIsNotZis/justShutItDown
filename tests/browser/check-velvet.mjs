import { spawnSync } from 'node:child_process'
import { fresh } from '../../src/shop.js'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const initial = fresh()
  initial.money = 130
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, initial)
  await p.reload()
  await enter()
  const shop = await p.evaluate(() => {
    point(2.85, 1.04, 0.22)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    point(2.85, 2.13, 0.22)
    click()
    const off = read().book.off?.velvet
    click()
    const s = read()
    window.onpagehide = null
    return [s.money, off, s.book.off?.velvet]
  })
  assert.deepEqual(shop, [54, true, false])
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, prepared())
  await p.reload()
  await enter()
  const during = await p.evaluate(() => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(0.446)
    return [read().blender, document.querySelector('#tips').innerText]
  })
  await p.screenshot({ path: 'velvet-load.jpg', quality: 92 })
  assert.ok(during[0].mix, JSON.stringify(during))
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(4)
    click()
    step(0.476)
    return read()
  })
  assert.ok(end.blender.flow.out)
  await p.screenshot({ path: 'velvet-draw.jpg', quality: 92 })
  const served = await p.evaluate(() => {
    step(0.6)
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.72, 1.1)
    click()
    point(2.34, 1.1)
    click()
    step(2)
    return read()
  })
  assert.equal(served.served, 1, JSON.stringify(served.hands))
  assert.equal(served.blender.dirty, false)
  if (process.argv.includes('--video')) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, prepared())
    await p.reload()
    await enter()
    await p.evaluate(() => {
      point(2.85, 1.44, -0.1)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
    })
    const frames = []
    for (let i = 0; i < 120; i++) {
      await p.evaluate((i) => {
        if (i === 8 || i === 90) {
          click()
          step(0.04)
        } else step(0.05)
      }, i)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 91 }))
    }
    assert.ok(await p.evaluate(() => read().hands[0].blended))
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
        'velvet.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(encode.status, 0, encode.stderr.toString())
  }
  assert.deepEqual(errors, [])
  console.log(served.blender, served.ledger.flows)
} finally {
  await browser.close()
}
