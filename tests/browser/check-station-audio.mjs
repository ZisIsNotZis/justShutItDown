import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.tea = 1200
  s.teaDate = 180
  s.slots[1] = cup()
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    const create = AudioContext.prototype.createStereoPanner
    window.pans = []
    AudioContext.prototype.createStereoPanner = function () {
      const node = create.call(this)
      const set = node.pan.setTargetAtTime.bind(node.pan)
      node.pan.setTargetAtTime = (v, ...rest) => {
        window.pans.push(v)
        return set(v, ...rest)
      }
      return node
    }
  }, s)
  await p.reload()
  await enter()
  const live = await p.evaluate(() => {
    point(0, 1.41, 0.314)
    click()
    const turn = (angle) => {
      onmousemove({ movementX: angle / 0.002, movementY: 0 })
      step(0.2)
      return pans.at(-1)
    }
    const left = turn(Math.PI / 2),
      right = turn(-Math.PI)
    turn(Math.PI / 2)
    click()
    return { left, right, open: read().open, tea: read().slots[1].tea }
  })
  console.log(live)
  assert.ok(live.left < -0.7 && live.right > 0.7 && !live.open && live.tea > 0)
  const { levels, pcm } = await p.evaluate(async (capture) => {
    const { tapAudio } = await import('/src/tap-audio.js')
    const { stationAudio } = await import('/src/station-audio.js')
    const rate = 24000,
      ctx = new OfflineAudioContext(2, rate * 8, rate)
    const bus = stationAudio(ctx),
      tap = tapAudio(ctx, bus.input)
    const cam = { position: { x: 0, z: 1.54 }, rotation: { y: 0 } }
    // Full stream, 80 ml/s. Lock the viewer in place and turn to each side.
    const frame = (i) => {
      const t = i / 20
      if (t >= 7.5) {
        tap.stop()
        return
      }
      cam.rotation.y =
        (Math.PI / 2) * Math.max(-1, Math.min(1, t < 3 ? 1.5 - t : t - 5))
      bus.locate(cam, 0, 0.27)
      tap.update({ tea: Math.min(500, t * 80) }, false)
    }
    frame(0)
    const waits = Array.from({ length: 150 }, (_, j) =>
      ctx.suspend((j + 1) / 20).then(() => {
        frame(j + 1)
        return ctx.resume()
      }),
    )
    const b = await ctx.startRendering()
    await Promise.all(waits)
    const channels = [b.getChannelData(0), b.getChannelData(1)]
    const levels = [0.3, 2.6, 5.05, 6.6, 7.8].map((t) =>
      channels.map((ch) => {
        const a = ch.slice((t - 0.1) * rate, (t + 0.1) * rate)
        return Math.sqrt(a.reduce((v, x) => v + x * x, 0) / a.length)
      }),
    )
    const pcm = []
    if (capture)
      for (let i = 0; i < b.length; i++)
        pcm.push(channels[0][i], channels[1][i])
    return { levels, pcm }
  }, process.argv.includes('--audio'))
  console.log(levels)
  const [right, left, centre, spill, off] = levels
  assert.ok(right[1] > 2 * right[0] && left[0] > 4 * left[1])
  assert.ok(
    Math.abs(centre[0] / centre[1] - 1) < 0.15 && spill[1] > spill[0] * 4,
  )
  assert.ok(off.every((x) => x < 1e-6))
  const feeds = await p.evaluate(async (capture) => {
    const { printerAudio } = await import('/src/printer-audio.js')
    const rate = 24000
    const ctx = new OfflineAudioContext(2, rate * 3, rate)
    const play = printerAudio(ctx)
    const cam = { position: { x: -2, z: 1.54 }, rotation: { y: 0 } }
    for (let i = 0; i < 15; i++) {
      const batch = Math.floor(i / 5)
      ctx.suspend(0.05 + batch + (i % 5) * 0.16).then(() => {
        cam.rotation.y = batch === 2 ? Math.PI : 0
        play(cam, batch !== 0, i % 5 === 4)
        ctx.resume()
      })
    }
    const data = await ctx.startRendering()
    const channels = [data.getChannelData(0), data.getChannelData(1)]
    const levels = [0, 1, 2].map((i) =>
      channels.map((c) => {
        const part = c.subarray(i * rate, (i + 1) * rate)
        return Math.sqrt(part.reduce((a, v) => a + v * v, 0) / rate)
      }),
    )
    const samples = []
    if (capture)
      for (let i = 0; i < data.length; i++)
        samples.push(channels[0][i], channels[1][i])
    return { levels, samples }
  }, process.argv.includes('--audio'))
  console.log('签机原位、移轨、背身', feeds.levels)
  const [home, near, back] = feeds.levels
  assert.ok(
    home[0] > home[1] * 1.5 &&
      near[1] > near[0] * 1.5 &&
      back[0] > back[1] * 1.5,
  )
  if (feeds.samples.length)
    execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'f32le',
        '-ar',
        '24000',
        '-ac',
        '2',
        '-i',
        '-',
        '-af',
        'volume=12dB',
        'printer-rail.mp3',
      ],
      { input: Buffer.from(Float32Array.from(feeds.samples).buffer) },
    )
  assert.deepEqual(errors, [])
  if (pcm.length)
    execFileSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'f32le',
        '-ar',
        '24000',
        '-ac',
        '2',
        '-i',
        '-',
        '-af',
        'volume=5dB',
        '-b:a',
        '128k',
        'tap-stereo.mp3',
      ],
      { input: Buffer.from(new Float32Array(pcm).buffer) },
    )
} finally {
  await browser.close()
}
