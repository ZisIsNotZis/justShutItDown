import { spawnSync } from 'node:child_process'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 2)
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  for (let i = 0; i < 4; i++) {
    s.hands[1] = {
      tea: 300,
      fruit: true,
      hits: 4,
      lid: true,
      ice: true,
      until: 240,
    }
    act(s, '标签机', 1)
    act(s, '甲位', 1)
  }
  assert.equal(s.bays.甲位.cups.length, 4)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const inspect = await p.evaluate(() => {
    point(3.356, 1.2725, -0.037)
    step(0.04)
    return document.querySelector('#tips').innerText
  })
  console.log(inspect)
  await p.screenshot({ path: 'pocket-select.jpg', quality: 94 })
  assert.match(inspect, /单取第 1 杯/)
  if (process.argv.includes('--film')) {
    const frames = []
    for (let i = 0; i < 52; i++) {
      if (i === 7) await p.keyboard.press('q')
      if (i === 30)
        await p.evaluate(() => {
          onmousedown({ button: 0 })
          onmouseup({ button: 0 })
        })
      await p.evaluate(() => step(0.02))
      frames.push(await p.screenshot({ type: 'jpeg', quality: 92 }))
    }
    const current = await p.evaluate(() => read())
    assert.deepEqual(current.bays.甲位.pockets, [1, 2, 3, 0])
    assert.equal(current.hands[0], null)
    const result = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '25',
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
        'pocket.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(result.status, 0, result.stderr.toString())
  }
  await p.keyboard.press('q')
  await p.evaluate(() => step(0.086))
  await p.screenshot({ path: 'pocket-lift.jpg', quality: 94 })
  const a = await p.evaluate(() => {
    step(0.22)
    return read()
  })
  assert.equal(a.hands[0].label.n, 1)
  assert.deepEqual(a.bays.甲位.pockets, [1, 2, 3])
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.584, 1.2725, 0.187)
    step(0.08)
  })
  await p.keyboard.down('e')
  await p.keyboard.down('e')
  const b = await p.evaluate(() => {
    step(3.1)
    return read()
  })
  await p.keyboard.up('e')
  assert.equal(b.hands[1].label.n, 4)
  assert.equal(b.hands[1].shakes ?? 0, 0)
  assert.equal(b.served, 0)
  await p.screenshot({ path: 'pocket-two.jpg', quality: 94 })
  const c = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
    click(2)
    step(2.9)
    return read()
  })
  assert.equal(c.served, 0)
  assert.deepEqual(c.bays.甲位.pockets, [1, 2, 0, 3])
  const d = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.equal(d.served, 4)
  assert.equal(d.ledger.flows.售茶, 2800)
  // Isolate key repeat from order matching with a layered cup in the same slot.
  Object.assign(s.bays.甲位.cups[0], {
    fruit: false,
    milk: 130,
    tea: 200,
    topTea: 200,
    sugar: 2,
  })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.356, 1.2725, -0.037)
    step(0.04)
  })
  await p.keyboard.down('q')
  await p.keyboard.down('q')
  await p.evaluate(() => step(0.7))
  await p.keyboard.up('q')
  assert.equal(await p.evaluate(() => read().hands[0].topTea), 200)
  await p.keyboard.down('q')
  await p.evaluate(() => step(0.7))
  await p.keyboard.up('q')
  assert.equal(await p.evaluate(() => read().hands[0].topTea), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
