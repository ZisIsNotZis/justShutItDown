import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.goto('http://localhost:5173')
  const { pcm, peak, levels } = await p.evaluate(async () => {
    const { shakeSound } = await import('/src/shake-audio.js')
    const { handPeriod } = await import('/src/drinks.js')
    const rate = 24000
    const ctx = new OfflineAudioContext(2, rate * 4, rate)
    for (const [start, h, ice] of [
      [0.15, 0, 0],
      [1.4, 1, 1],
      [2.7, 0, 1],
      [2.7, 1, 1],
    ]) {
      for (let i = 0; i < 4; i++)
        shakeSound(
          ctx,
          h,
          { ice, shakes: i + 1, shakenAt: i },
          start + handPeriod * i,
        )
    }
    const b = await ctx.startRendering()
    const channels = [b.getChannelData(0), b.getChannelData(1)]
    const pcm = []
    let peak = 0
    for (let i = 0; i < b.length; i++)
      for (const channel of channels) {
        pcm.push(channel[i])
        peak = Math.max(peak, Math.abs(channel[i]))
      }
    const levels = [0.15, 1.4, 2.7].map((start) =>
      channels.map((c) => {
        const part = c.slice(rate * start, rate * (start + 1))
        return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length)
      }),
    )
    return { pcm, peak, levels }
  })
  console.log({ peak, levels })
  assert.ok(peak < 0.9 && peak > 0.08)
  assert.ok(levels[0][0] > 2 * levels[0][1])
  assert.ok(levels[1][1] > 2 * levels[1][0])
  assert.ok(Math.abs(levels[2][0] / levels[2][1] - 1) < 0.2)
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
      '-b:a',
      '128k',
      'shake-stereo.mp3',
    ],
    { input: Float32Array.from(pcm) },
  )
} finally {
  await browser.close()
}
