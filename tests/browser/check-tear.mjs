import { chromium } from 'playwright'
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = jointMorning()
  for (const id of ['接校庆', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 33)
  assert.equal(s.printer.roll.length, 200)
  await p.route(/\/main\.js(\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.testRoll={scene,s,printer,act,cam}\n',
    })
  })
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const report = await p.evaluate(() => {
    const { scene, s, printer, act } = testRoll
    const mesh = scene.getObjectByName('标签纸带'),
      tex = mesh.material.map
    const uv = mesh.geometry.attributes.uv
    const address = (i) =>
      [0, 1, 2, 3].reduce(
        (n, j) =>
          n +
          Math.round(uv.getX(i * 4 + j) * 10) +
          10 * Math.round((1 - uv.getY(i * 4 + j)) * 24),
        0,
      )
    const cells = () => s.printer.roll.map((_, i) => address(i))
    let sounds = 0
    const draw = () => printer.update(s, () => sounds++)
    draw()
    const initial = cells(),
      v = tex.version
    const samples = []
    sounds = 0
    for (let i = 0; i < 20; i++) {
      const start = performance.now()
      act(s, '标签机', 0)
      if (s.hands[0]?.count !== 5) throw Error('没有五张连签')
      draw()
      const left = cells()
      const same = left.every((k, j) => k === initial[j + 5])
      act(s, '标签机', 0)
      draw()
      samples.push({ ms: performance.now() - start, same })
    }
    const writes = tex.version - v
    const returned = cells()
    const labels = s.printer.roll
    ;[labels[0], labels[1]] = [labels[1], labels[0]]
    draw()
    const swapped = address(0) === initial[1] && address(1) === initial[0]
    const duration = samples.map((x) => x.ms).sort((a, b) => a - b)
    const restoreSound = sounds
    labels[0].at = s.time + 0.16
    labels.push(labels.shift())
    draw()
    labels.shift()
    s.time += 0.17
    draw()
    const reprint = sounds - restoreSound
    const make = (n) => ({
      ...labels[0],
      id: 99,
      n,
      qty: 300,
      at: s.time,
      ice: n % 2 === 0,
    })
    s.printer.roll = Array.from({ length: 240 }, (_, i) => make(i + 1))
    draw()
    const full = cells(),
      versions = tex.version
    s.printer.roll.splice(67, 1)
    s.printer.roll.unshift(make(241))
    draw()
    const next = cells()
    const recycled =
      new Set(next).size === 240 &&
      next[0] === full[67] &&
      next.slice(1).every((k, i) => k === full[i < 67 ? i : i + 1]) &&
      tex.version === versions + 1
    const pixel = () => {
      const k = (address(0) - 22) / 4
      return [
        ...tex.image
          .getContext('2d')
          .getImageData((k % 10) * 128 + 2, Math.floor(k / 10) * 80 + 2, 1, 1)
          .data,
      ].slice(0, 3)
    }
    const before = pixel()
    s.printer.roll[0].ice = true
    draw()
    return {
      recycled,
      before,
      after: pixel(),
      slots: new Set(initial).size,
      stable:
        samples.every((x) => x.same) &&
        initial.every((k, j) => k === returned[j]),
      writes,
      restoreSound,
      swapped,
      reprint,
      median: duration[10],
    }
  })
  const long = await p.evaluate(() => {
    const { scene, s, printer } = testRoll
    const mesh = scene.getObjectByName('标签纸带')
    const roll = s.printer.roll
    const update = () => printer.update(s, () => {})
    const addresses = () => {
      const g = mesh.geometry
      const result = []
      if (g.drawRange.count !== roll.length * 6) throw Error('纸带截断')
      for (const group of g.groups) {
        for (
          let i = group.start / 6;
          i < (group.start + group.count) / 6;
          i++
        ) {
          const uv = g.attributes.uv
          const x = Math.round(uv.getX(4 * i) * 10)
          const row = Math.round(
            (1 - Math.max(uv.getY(4 * i), uv.getY(4 * i + 2))) * 24,
          )
          result.push(group.materialIndex * 240 + row * 10 + x)
          if (i > 0)
            for (let d = 0; d < 6; d++) {
              const a = g.attributes.position.array
              if (a[i * 12 + 6 + d] !== a[i * 12 - 12 + d])
                throw Error('断纸 ' + i)
            }
        }
      }
      if (new Set(result).size !== roll.length) throw Error('重复签位')
      return result
    }
    for (let i = 241; i <= 500; i++)
      roll.push({ ...roll[0], id: 200, n: i, qty: 500, at: s.time })
    update()
    window.paperAddresses = addresses
    const before = addresses()
    testRoll.cam.position.set(-0.1, 1.57, 1.62)
    testRoll.cam.rotation.set(-1.49, 0, 0)
    step(0.02)
    return before
  })
  await p.screenshot({ path: 'foldback.jpg', quality: 93 })
  const remaining = await p.evaluate((before) => {
    const { s, printer } = testRoll
    const roll = s.printer.roll
    const update = () => printer.update(s, () => {})
    const addresses = window.paperAddresses
    roll.splice(0, 245)
    update()
    const after = addresses()
    s.foldTray = true
    update()
    addresses()
    return [
      before.length,
      after.length,
      after.every((v, i) => v === before[i + 245]),
    ]
  }, long)
  assert.deepEqual(remaining, [500, 255, true])
  console.log(remaining)
  console.log(report)
  assert.deepEqual(errors, [])
  assert.ok(report.recycled)
  assert.deepEqual(report.before, [188, 64, 34])
  assert.deepEqual(report.after, [18, 103, 103])
  assert.equal(report.slots, 200)
  assert.equal(report.writes, 0)
  assert.equal(report.restoreSound, 0)
  assert.equal(report.reprint, 1)
  assert.ok(report.stable && report.swapped)
} finally {
  await browser.close()
}
