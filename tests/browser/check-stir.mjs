import { spawnSync } from 'node:child_process'
import { fresh, act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '烧水机', 0)
  tick(s, 4)
  const setup = async () => {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      window.swishes = 0
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (
          this.buffer &&
          [0.19, 0.16].some((t) => Math.abs(this.buffer.duration - t) < 0.0001)
        )
          swishes++
        return start.apply(this, args)
      }
      point(1.62, 1.26, 0.04)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      onkeydown({ code: 'KeyW' })
      step(0.31)
      onkeyup({ code: 'KeyW' })
      onmousemove({ movementX: 0, movementY: 0.17 / 0.002 })
      step(0.01)
      click()
    })
  }
  const shot = (name) =>
    p.screenshot({ path: 'pot-' + name + '.jpg', quality: 94 })
  await setup()
  const alert = await p.evaluate(() => {
    window.pops = 0
    const starts = new WeakMap()
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      starts.set(this, args[0])
      return start.apply(this, args)
    }
    const stop = OscillatorNode.prototype.stop
    OscillatorNode.prototype.stop = function (...args) {
      if (Math.abs(args[0] - starts.get(this) - 0.1) < 1e-6) pops++
      return stop.apply(this, args)
    }
    step(0.3)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(6)
    return [document.querySelector('#info').textContent, pops]
  })
  console.log(alert)
  assert.match(alert[0], /珍珠还差2下/)
  assert.equal(alert[1], 4)
  await shot('warning')
  const rescued = await p.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    onmousedown({ button: 0 })
    step(0.84)
    onmouseup({ button: 0 })
    const before = pops
    step(11)
    return [
      read().kitchen.pot.stage,
      before,
      pops,
      document.querySelector('#info').textContent,
    ]
  })
  assert.equal(rescued[0], 'drain')
  assert.equal(rescued[1], rescued[2])
  assert.doesNotMatch(rescued[3], /珍珠还差/)
  await setup()
  const clump = await p.evaluate(() => {
    step(18.1)
    return read().kitchen.pot
  })
  assert.equal(clump.stage, 'clumped', JSON.stringify(clump))
  await shot('clumped')
  await setup()
  const start = await p.evaluate(() => {
    onmousedown({ button: 2 })
    step(0.09)
    return read().kitchen.pot
  })
  assert.equal(start.stroke?.hand, 1, JSON.stringify(start))
  await shot('stir')
  const mixed = await p.evaluate(() => {
    step(0.86)
    onmouseup({ button: 2 })
    return read().kitchen.pot
  })
  assert.equal(mixed.stirs, 3)
  await shot('boil')
  await p.evaluate(() => {
    step(17.16)
    click()
    step(0.75)
  })
  await shot('lift')
  const fold = await p.evaluate(() => {
    step(1.1)
    onmousedown({ button: 0 })
    step(0.11)
    return read().kitchen.pot
  })
  assert.equal(fold.folds, 1, JSON.stringify(fold))
  assert.equal(fold.stroke.hand, 0)
  await shot('fold')
  const end = await p.evaluate(() => {
    step(0.5)
    onmouseup({ button: 0 })
    return read().kitchen.pot
  })
  assert.equal(end.stage, 'ready')
  assert.equal(end.left, 6)
  await shot('ready')
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => swishes), 5)
  console.log(end)
  if (process.argv.includes('--film')) {
    await setup()
    const frames = []
    for (let i = 0; i < 110; i++) {
      await p.evaluate((i) => {
        if (i === 4) onmousedown({ button: 2 })
        if (i === 26) onmouseup({ button: 2 })
        if (i === 31) {
          step(17)
          click()
        }
        if (i === 80) onmousedown({ button: 0 })
        if (i === 98) onmouseup({ button: 0 })
        step(0.04)
      }, i)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
    }
    assert.equal(await p.evaluate(() => read().kitchen.pot.stage), 'ready')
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
        'pot.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(r.status, 0, r.stderr.toString())
  }
} finally {
  await browser.close()
}
