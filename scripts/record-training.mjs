// Rebuild the short, silent lessons from this shop's own replays.
// Run npm run build first. Nothing from the player's local save is read.
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { openShop } from '../tests/browser/browser-fixture.mjs'
import { mkdirSync } from 'node:fs'
mkdirSync('training', { recursive: true })
function encode(name, frames) {
  const input = frames
    ? ['-f', 'image2pipe', '-framerate', '12', '-c:v', 'mjpeg', '-i', '-']
    : ['-i', 'docs/media/' + name + '.mp4']
  const job = spawnSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      ...input,
      '-an',
      '-vf',
      'scale=768:-2',
      '-pix_fmt',
      'yuv420p',
      '-c:v',
      'libvpx-vp9',
      '-threads',
      '4',
      '-row-mt',
      '1',
      '-speed',
      '4',
      '-b:v',
      '0',
      '-crf',
      '33',
      'training/' + name + '.webm',
    ],
    { input: frames && Buffer.concat(frames) },
  )
  assert.equal(job.status, 0, job.stderr?.toString())
  console.log(name)
}
if (!process.argv.includes('--opening')) {
  for (const name of [
    'chop',
    'pot',
    'pulp',
    'mixing',
    'pocket',
    'sweep-row',
    'pearl-pass',
    'velvet',
    'milk-row',
    'waste-run',
    'scoop-fruit',
    'ice-fall',
    'stand-crew',
    'cutter',
  ])
    encode(name)
}
if (!process.argv.includes('--archive')) {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  process.env.TEA_TEST_URL =
    'http://127.0.0.1:' + server.httpServer.address().port
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const { p, errors } = await openShop(browser)
    await p.addStyleTag({
      content:
        '#coach,#marker,#turn,#info,#tips,#receipt{display:none!important}',
    })
    let frames = []
    await p.exposeFunction(
      'snap',
      async () =>
        frames.push(await p.screenshot({ type: 'jpeg', quality: 90 })).length,
    )
    await p.exposeFunction('cut', (name) => {
      encode(name, frames)
      frames = []
    })
    const end = await p.evaluate(async () => {
      async function film(n) {
        for (let i = 0; i < n; i++) {
          step(1 / 12)
          await snap()
        }
      }
      const turn = (dir) => {
        onmousemove({ movementX: (dir * Math.PI) / 0.002, movementY: 0 })
        step(0.05)
      }
      async function take(x, y, z, back = false) {
        point(x, y, back ? 3.08 - z : z)
        if (back) turn(1)
        await film(7)
        click()
        await film(12)
        if (back) turn(-1)
      }
      for (let i = 0; i < 3; i++) await take(-0.525, 1.678, -0.135)
      await take(-1.52, 1.03, 3.05, true)
      await take(0.625, 1.43, 0.052)
      await cut('receive')
      await take(-3.82, 1.02, 2.98, true)
      await take(-4.03, 1.06, 0.37)
      await take(-4.03, 1.06, 0.37)
      await take(-3.53, 1.044, 0.32)
      await film(12)
      click()
      await film(9)
      await cut('wash')
      point(-3, 1.1)
      onmousedown({ button: 0 })
      step(2.4)
      onmouseup()
      await take(0.625, 1.43, 0.052)
      await take(0, 1.58, 0.27)
      step(6.9)
      await film(10)
      click()
      await film(12)
      await cut('steep')
      await take(2.34, 1.68, -0.29)
      await take(-1.78, 1.1, 0.27)
      await take(-2.7, 1.56, 0.594)
      await take(-2.4, 1.1, 0.27)
      await cut('label')
      point(-1.1, 1.1)
      for (let i = 0; i < 4; i++) {
        click()
        await film(4)
      }
      await take(0, 0.94, 0.27)
      point(0, 1.41)
      click()
      await film(44)
      click()
      await film(8)
      await cut('tap')
      point(0, 1.06)
      click(2)
      await film(9)
      for (const [x, y, z] of [
        [1.1, 1.1, 0.27],
        [1.72, 1.1, 0.27],
        [3.58, 1.46, -0.495],
      ]) {
        point(x, y, z)
        await film(7)
        click(2)
        await film(12)
      }
      await cut('handover')
      return read()
    })
    assert.deepEqual(errors, [])
    assert.equal(
      end.served,
      1,
      JSON.stringify([
        end.hands,
        end.slots[1],
        end.book.queue,
        end.tea,
        end.prep,
      ]),
    )
  } finally {
    await browser.close()
    await server.close()
  }
}
