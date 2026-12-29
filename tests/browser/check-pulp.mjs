import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { station } from '../../tools/sim/simulate-pump.mjs'
import { cup } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = station()
  s.hands[0] = { ...cup(), fruit: true, until: 220 }
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(-1.1, 1.25, 0)
    onmousedown({ button: 0 })
    step(0.09)
  })

  const a = await p.evaluate(() => {
    step(0.52)
    return read()
  })
  console.log(a.hands[0], await p.locator('#tips').innerText())
  await p.screenshot({ path: 'pulp.jpg', quality: 92 })
  const b = await p.evaluate(() => {
    step(0.65)
    onmouseup()
    return read()
  })
  assert.equal(a.hands[0].hits, 3)
  assert.equal(b.hands[0].hits, 4)
  assert.equal(b.clean.bench, 4)
  const result = await p.evaluate(() => {
    point(-1.4, 0.69, 0.614)
    click(2)
    point(-1.4, 1.08, 0.42)
    step(9)
    return read()
  })
  assert.equal(result.press.count, 20)
  for (const c of result.slots.slice(3, 8)) {
    assert.equal(c.hits, 4)
    assert.equal(c.impact.source, 'press')
  }
  if (process.argv.includes('--film')) {
    const dir = mkdtempSync(join(tmpdir(), 'pulp-'))
    try {
      await reloadShop(p, s)
      await enter()
      await p.evaluate(() => point(-1.1, 1.25, 0))
      const strokes = []
      let count = 0
      const fps = 24,
        frames = 120
      for (let frame = 0; frame < frames; frame++) {
        const event = await p.evaluate(
          ([i, fps]) => {
            if (i === 8) onmousedown({ button: 0 })
            if (i === 34) onmouseup()
            if (i === 42) {
              point(-1.4, 0.69, 0.614)
              click(2)
              point(-1.4, 1.08, 0.42)
            }
            step(1 / fps)
            const state = read()
            const n = state.press.count
            return {
              count: state.hands[0].hits + n,
              machine: n > 0,
              hits: n
                ? state.slots[state.press.index]?.hits
                : state.hands[0].hits,
            }
          },
          [frame, fps],
        )
        if (event.count > count) {
          strokes.push({ ...event, at: frame / fps })
          count = event.count
        }
        await p.screenshot({ path: join(dir, frame + '.jpg'), quality: 92 })
      }
      const pcm = await p.evaluate(async (strokes) => {
        const { thump } = await import('/src/pulp-view.js')
        const ctx = new OfflineAudioContext(1, 48000 * 5, 48000)
        const pauses = strokes.map(({ at, hits, machine }) =>
          ctx.suspend(at).then(() => {
            thump(ctx, hits, machine)
            return ctx.resume()
          }),
        )
        const data = await ctx.startRendering()
        await Promise.all(pauses)
        return Array.from(data.getChannelData(0))
      }, strokes)
      writeFileSync(
        join(dir, 'sound'),
        Buffer.from(new Float32Array(pcm).buffer),
      )
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(fps),
        '-i',
        join(dir, '%d.jpg'),
        '-ar',
        '48000',
        '-ac',
        '1',
        '-f',
        'f32le',
        '-i',
        join(dir, 'sound'),
        '-c:v',
        'libx264',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-c:a',
        'aac',
        'pulp.mp4',
      ])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
