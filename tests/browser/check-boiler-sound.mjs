import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.goto('http://localhost:5173')
  const { pcm, levels, peak } = await p.evaluate(async () => {
    const { boilerAudio } = await import('/src/boiler-audio.js')
    const { power, heat, boiler } = await import('/src/boiler.js')
    const rate = 24000,
      ctx = new OfflineAudioContext(2, rate * 11, rate)
    const cam = { position: { x: 0, z: 1.54 }, rotation: { y: 0 } }
    const s = { day: 1, hands: [null, null], ledger: {}, boiler: boiler() }
    const play = boilerAudio()
    play(s, cam, ctx)
    power(s, 0)
    play(s, cam, ctx)
    let stop = ctx.suspend(0.05)
    const result = ctx.startRendering()
    for (let i = 1; i <= 200; i++) {
      await stop
      heat(s, 0.05)
      if (i === 65) cam.rotation.y = Math.PI
      if (i === 145) cam.rotation.y = 0
      play(s, cam, ctx)
      if (i < 200) stop = ctx.suspend((i + 1) * 0.05)
      await ctx.resume()
    }
    const b = await result
    const levels = [],
      pcm = []
    let peak = 0
    for (let i = 0; i < b.length; i++) {
      const e = (levels[Math.floor(i / (rate / 2))] ??= [0, 0])
      for (let h = 0; h < 2; h++) {
        const v = b.getChannelData(h)[i]
        e[h] += v * v
        peak = Math.max(peak, Math.abs(v))
        pcm.push(v)
      }
    }
    return { levels, peak, pcm }
  })
  console.log(
    peak,
    levels.map((a) => a.map((v) => +v.toFixed(3))),
  )
  assert.ok(peak > 0.04 && peak < 0.3)
  for (const i of [4, 8, 12, 16, 20]) {
    const [l, r] = levels[i]
    assert.ok(i === 8 || i === 12 ? r > l : l > r)
    assert.ok(l + r > levels[i - 1][0] + levels[i - 1][1])
  }
  assert.ok(levels[21].every((v) => v < 1e-8))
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
      'boiler.mp3',
    ],
    { input: Buffer.from(Float32Array.from(pcm).buffer) },
  )
} finally {
  await browser.close()
}
