import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const mode of [
    'signed',
    'left',
    'right',
    'release',
    'turn',
    ...(process.argv.includes('--film') ? ['film'] : []),
  ]) {
    const h = mode === 'right' ? 1 : 0
    const s = fresh()
    s.kitchen.pot = { stage: 'ready', left: 3, end: 0 }
    for (let i = 8; i <= 10; i++) {
      s.slots[i] = cup()
      act(s, '珍珠盒', h)
      tick(s, 0.43)
    }
    if (mode === 'signed') {
      for (const [i, drink] of ['pearlSnow', 'jasmine', 'boba'].entries())
        s.slots[8 + i].label = {
          id: i + 1,
          n: 1,
          qty: 1,
          drink,
          ice: true,
          sugar: drink === 'jasmine' ? 0 : 2,
          extraPearls: i === 0,
        }
      s.book.queue = s.slots
        .slice(8, 11)
        .map(({ label }) => ({
          ...label,
          start: 0,
          due: 180,
          left: 1,
          guest: '拼单客',
        }))
    }
    act(s, '端珠盒', h)
    if (mode === 'film')
      await p.route('**/ladle-view.js*', async (route) => {
        const res = await route.fetch()
        await route.fulfill({
          response: res,
          body: (await res.text()).replace(
            'bus.locate(cam, base.x, base.z)',
            `bus.locate(cam, base.x, base.z)
      ;(window.drops??=[]).push({frame:window.frameIndex,x:base.x,z:base.z,camera:{position:{x:cam.position.x,z:cam.position.z},rotation:{y:cam.rotation.y}}})`,
          ),
        })
      })
    await reloadShop(p, s)
    await enter()
    if (mode === 'film') {
      const frames = []
      await p.evaluate(() => point(0.76, 1.06, 0.42))
      for (let i = 0; i < 60; i++) {
        await p.evaluate((i) => {
          window.frameIndex = i
          if (i === 3) {
            onmousedown({ button: 0 })
            onkeydown({ code: 'KeyD' })
          }
          if (i === 10) onkeyup({ code: 'KeyD' })
          step(0.04)
        }, i)
        frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
      }
      assert.deepEqual(
        await p.evaluate(() => {
          onmouseup({ button: 0 })
          return read()
            .slots.slice(8, 11)
            .map((c) => c.pearls)
        }),
        [1, 1, 1],
      )
      const events = await p.evaluate(() => window.drops)
      assert.equal(events.length, 3)
      const pcm = await p.evaluate(async (events) => {
        const { stationAudio } = await import('/src/station-audio.js')
        const { pearlSound } = await import('/src/ladle-view.js')
        const ctx = new OfflineAudioContext(2, 48000 * 2.4, 48000)
        const bus = stationAudio(ctx)
        const pauses = events.map((e) =>
          ctx.suspend(e.frame / 25).then(() => {
            bus.locate(e.camera, e.x, e.z)
            pearlSound(ctx, bus.input)
            return ctx.resume()
          }),
        )
        const data = await ctx.startRendering()
        await Promise.all(pauses)
        const l = data.getChannelData(0),
          r = data.getChannelData(1)
        return Array.from(
          { length: l.length * 2 },
          (_, i) => (i % 2 ? r : l)[i >> 1],
        )
      }, events)
      const dir = mkdtempSync(join(tmpdir(), 'pearl-pass-'))
      try {
        const file = join(dir, 'audio')
        writeFileSync(file, Buffer.from(new Float32Array(pcm).buffer))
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
            '-f',
            'f32le',
            '-ar',
            '48000',
            '-ac',
            '2',
            '-i',
            file,
            '-c:a',
            'aac',
            '-pix_fmt',
            'yuv420p',
            '-c:v',
            'libx264',
            '-crf',
            '17',
            '-movflags',
            '+faststart',
            'pearl-pass.mp4',
          ],
          { input: Buffer.concat(frames) },
        )
        assert.equal(r.status, 0, r.stderr.toString())
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
      continue
    }
    await p.evaluate(
      ({ h, mode }) => {
        window.landings = []
        const set = AudioParam.prototype.setValueAtTime
        AudioParam.prototype.setValueAtTime = function (hz, t) {
          if ([410, 497, 584].includes(hz)) window.landings.push(hz)
          return set.call(this, hz, t)
        }
        const button = h * 2
        point(h ? 1.4 : mode === 'signed' ? 0.56 : 0.76, 1.06, 0.42)
        if (mode === 'signed') onkeydown({ code: 'ShiftLeft' })
        onmousedown({ button })
        if (mode === 'signed') onkeyup({ code: 'ShiftLeft' })
        point(h ? 0.76 : 1.4, 1.06, 0.42)
        const during = read()
        if (mode === 'release') onmouseup({ button })
        if (mode === 'turn')
          onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        window.passDuring = during
      },
      { h, mode },
    )
    if (mode === 'signed')
      await p.screenshot({ path: 'signed-pearl.jpg', quality: 94 })
    if (mode === 'left')
      await p.screenshot({ path: 'pearl-pass.jpg', quality: 94 })
    const result = await p.evaluate(
      ({ h, mode }) => {
        const button = h * 2,
          during = window.passDuring
        step(2.2)
        onmouseup({ button })
        const end = read()
        return {
          sound: window.landings,
          during: during.hands[1 - h]?.drop?.pad,
          amounts: end.slots.slice(8, 11).map((c) => c.pearls || 0),
          left: end.kitchen.tray.left,
          waste: end.ledger.wastePearls || 0,
        }
      },
      { h, mode },
    )
    console.log(mode, result)
    assert.equal(result.during, h ? 10 : 8)
    assert.deepEqual(
      result.amounts,
      mode === 'signed'
        ? [2, 0, 1]
        : mode === 'left' || mode === 'right'
          ? [1, 1, 1]
          : [1, 0, 0],
    )
    assert.equal(result.amounts.reduce((a, b) => a + b) + result.left, 3)
    assert.equal(result.waste, 0)
    assert.deepEqual(
      result.sound,
      Array(3 - result.left)
        .fill([410, 497, 584])
        .flat(),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
