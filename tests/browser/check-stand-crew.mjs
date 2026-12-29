import { execFileSync } from 'node:child_process'
import { crewOrder, crossStart } from '../../tools/stand-crew.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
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
  }, crewOrder())
  await p.reload()
  await enter()
  const trace = () =>
    p.evaluate(() => {
      window.notes = []
      const start = OscillatorNode.prototype.start
      OscillatorNode.prototype.start = function (...args) {
        if (
          args.length &&
          [880, 1320, 440, 330, 220].includes(this.frequency.value)
        )
          window.notes.push(this.frequency.value)
        return start.apply(this, args)
      }
    })
  await trace()
  const w = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    click(2)
    return read().staff
  })
  console.log(w)
  assert.ok(w.collectStand)
  const take = await p.evaluate(() => {
    point(1.4, 1.18, -0.34)
    onmousemove({ movementX: (Math.PI - 0.96) / 0.002, movementY: 0 })
    for (let j = 0; j < 80; j++) {
      step(0.08)
      const s = read()
      if (s.staff.standLift != null) return s
    }
    return read()
  })
  console.log(take.staff)
  const notes = await p.evaluate(() => window.notes)
  console.log(notes)
  assert.deepEqual(
    notes.filter((n) => n === 880 || n === 1320),
    [880, 1320],
  )
  assert.equal(take.staff.hands[1]?.label.drink, 'pearlVelvet')
  assert.ok(!take.blender.cup)
  await p.screenshot({ path: 'stand-crew.jpg', quality: 93 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(5)
    return read()
  })
  assert.equal(end.staff.served, 1)
  assert.equal(end.ledger.flows.售茶, 1400)
  assert.equal(end.ledger.autoRinses, 1)
  const load = async (s) => {
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
    await trace()
  }
  const double = crewOrder(2)
  double.staff.collectStand = true
  await load(double)
  const first = await p.evaluate(() => {
    point(1.4, 1.18, -0.34)
    for (let i = 0; i < 240; i++) {
      step(0.08)
      if (read().ledger.staffPearls === 1) break
    }
    return read()
  })
  assert.equal(first.staff.hands[1]?.pearls, 1)
  assert.equal(first.kitchen.pot.left, 5)
  await p.reload()
  await enter()
  const sold = await p.evaluate(() => {
    step(15)
    return read()
  })
  assert.equal(sold.staff.served, 1)
  assert.equal(sold.ledger.staffPearls, 2)
  assert.equal(sold.kitchen.pot.left, 4)
  await load(crossStart(9, 12, true))
  const pair = await p.evaluate(() => {
    point(1.4, 1.18, -0.34)
    for (let j = 0; j < 50; j++) {
      step(0.08)
      const w = read().staff
      if (w.hands.every(Boolean)) return w.hands.map((c) => c.label.n)
    }
  })
  assert.deepEqual(pair, [1, 2])
  await p.reload()
  await enter()
  const collected = await p.evaluate(() => {
    step(7)
    return read()
  })
  assert.equal(collected.ledger.flows.售茶, 2400)
  assert.equal(collected.staff.packed, 2)
  const bad = crewOrder()
  bad.blender.cup.until = bad.time + 1.4
  await load(bad)
  const alarms = await p.evaluate(() => {
    step(4.5)
    return window.notes
  })
  console.log('过期', alarms)
  assert.deepEqual(alarms, [440, 330, 220])
  await p.evaluate(() => read())
  await p.reload()
  await enter()
  await trace()
  assert.deepEqual(
    await p.evaluate(() => {
      step(0.5)
      return window.notes
    }),
    [],
  )
  if (process.argv.includes('--video')) {
    await load(crewOrder())
    await p.evaluate(() => {
      point(1.4, 0.495, 0.622)
      click(2)
      point(0.65, 1.16, -0.34)
      onmousemove({ movementX: (Math.PI - 1.18) / 0.002, movementY: 0 })
    })
    const frames = []
    for (let i = 0; i < 120; i++) {
      await p.evaluate((i) => {
        const ease = (x) =>
          0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)))
        const yaw = (t) => -ease((t - 63) / 21) * 0.86
        onmousemove({ movementX: (yaw(i) - yaw(i - 1)) / 0.002, movementY: 0 })
        step(1 / 16)
      }, i)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 88 }))
    }
    assert.equal(await p.evaluate(() => read().served), 1)
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        '16',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-crf',
        '20',
        '-movflags',
        '+faststart',
        'stand-crew.mp4',
      ],
      { input: Buffer.concat(frames) },
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
