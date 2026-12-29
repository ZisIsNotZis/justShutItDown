import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.goto(process.env.TEA_TEST_URL || 'http://localhost:5173')
  const red = process.argv.includes('--red')
  const { pcm, levels, peak } = await p.evaluate(async (red) => {
    const { brewAudio, redAudio } = await import('/src/brew-audio.js')
    const rate = 24000,
      pcm = [],
      levels = []
    let peak = 0
    for (const [reserve, event] of red
      ? [
          [false, 'ready'],
          [false, 'urgent'],
          [true, 'urgent'],
          [false, 'all'],
        ]
      : [
          [false, 'ready'],
          [true, 'ready'],
          [false, 'urgent'],
          [true, 'urgent'],
          [false, 'lifted'],
          [true, 'lifted'],
          [true, 'arrived'],
        ]) {
      const ctx = new OfflineAudioContext(2, rate * 0.8, rate)
      const bell = red ? redAudio() : brewAudio(reserve)
      const cam = { position: { x: 0.34, z: 1.28 }, rotation: { y: 0 } }
      const s = { day: 1, time: 1, reserve: {} }
      if (red) {
        cam.rotation.y = reserve ? Math.PI : 0
        s.blackPot = { ready: 1, ml: 1000 }
        s.time = event === 'ready' ? 1 : 5
        if (event === 'all') {
          s.steepedAt = s.reserve.steepedAt = 1
          s.time = 33
          s.blackPot.ready = 29
          brewAudio()(s, cam, ctx)
          brewAudio(true)(s, cam, ctx)
        }
      } else {
        const tank = reserve ? s.reserve : s
        if (event === 'arrived') tank.flow = 1
        else tank.brew = 1
        bell(s, cam, ctx)
        tank.brew = tank.flow = 0
        if (event === 'arrived') s.tea = 1000
        else if (event === 'lifted') {
          tank.autoLift = true
          tank.leaves = { spent: true }
        } else tank.steepedAt = 1
        s.time = event === 'urgent' ? 33 : 1
        bell(s, cam, ctx)
      }
      if (red) bell(s, cam, ctx)
      const b = await ctx.startRendering()
      const energy = [0, 0]
      for (let i = 0; i < b.length; i++)
        for (let h = 0; h < 2; h++) {
          const value = b.getChannelData(h)[i]
          energy[h] += value * value
          peak = Math.max(peak, Math.abs(value))
          pcm.push(value)
        }
      levels.push(energy)
    }
    return { pcm, levels, peak }
  }, red)
  console.log({ peak, levels })
  assert.ok(peak > 0.04 && peak < 0.3)
  for (const [i, [l, r]] of levels.entries()) {
    assert.ok(Math.min(l, r) > 0.1)
    if (red) {
      if (i < 2) assert.ok(l > r * 2)
      if (i === 2) assert.ok(r > l * 2)
    } else assert.ok(i === 6 || i % 2 === 1 ? r > l : l > r)
  }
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
      'pipe:0',
      '-b:a',
      '112k',
      red ? 'red-bells.mp3' : 'brew-bells.mp3',
    ],
    { input: Buffer.from(Float32Array.from(pcm).buffer) },
  )
} finally {
  await browser.close()
}
