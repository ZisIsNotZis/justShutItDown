import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, { qty: 4, left: 4, drink: 'melon', ice: true })
  s.printer.roll = []
  for (let i = 0; i < 4; i++)
    s.slots[9 + i] = {
      ...cup(),
      tea: 300,
      fruit: true,
      hits: 4,
      until: 150,
      label: { id: o.id, n: i + 1, qty: 4, drink: 'melon', ice: true },
    }
  await p.addInitScript((s) => (localStorage.tea1 = JSON.stringify(s)), s)
  await p.addInitScript(() => {
    window.iceNotes = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.abs(this.buffer.duration - 0.18) < 0.0001) window.iceNotes++
      return start.apply(this, args)
    }
  })
  for (const mode of [
    '逐杯',
    '左手冰斗',
    '右手冰斗',
    '反扫',
    '横移到底',
    '逆向到底',
    '缺冰',
  ]) {
    await p.reload()
    await enter()
    const half = await p.evaluate((mode) => {
      const doser = () => point(1.1, 1.56, -0.14)
      const bin = () => point(1.1, 1.386, 0.272)
      const caps = () => point(1.72, 1.36, -0.125)
      const pad = (x) => point(x, 1.06, 0.42)
      const xs = [1.08, 1.4, 1.72, 2.04]
      if (mode === '反扫' || mode === '逆向到底') xs.reverse()
      const straight = mode.endsWith('到底')
      doser()
      const start = read().time
      const ice = mode === '右手冰斗' ? 2 : 0,
        lid = 2 - ice
      if (mode === '逐杯') {
        for (let i = 0; i < 4; i += 2) {
          pad(xs[i])
          click()
          pad(xs[i + 1])
          click(2)
          bin()
          click()
          click(2)
          caps()
          click()
          click(2)
          point(xs[i + 1], 0.94, 0.42)
          click(2)
          point(xs[i], 0.94, 0.42)
          click()
        }
      } else {
        click(ice)
        if (mode !== '缺冰') {
          bin()
          click(ice)
        }
        caps()
        click(lid)
        pad(xs[0])
        onmousedown({ button: ice })
        onmousedown({ button: lid })
        step(0.02)
        if (!straight) pad(xs[1])
      }
      window.finish = () => {
        if (mode !== '逐杯') {
          if (!straight) pad(xs[2])
          pad(xs[3])
          onmouseup()
          doser()
          click(ice)
          caps()
          click(lid)
        }
        point(2.39, 0.72, 0.643)
        click()
        if (mode === '反扫' || mode === '逆向到底') xs.reverse()
        pad(xs[3])
        onmousedown({ button: 0 })
        if (straight) pad(xs[0])
        else for (const x of xs.slice(0, 3).reverse()) pad(x)
        onmouseup()
        point(2.34, 1.1)
        click()
        return { elapsed: read().time - start, s: read() }
      }
      return read()
    }, mode)
    if (mode === '缺冰') {
      assert.equal(await p.evaluate(() => window.iceNotes), 0)
      assert.ok(half.slots.slice(9, 13).every((c) => !c.ice && !c.lid))
      continue
    }
    if (mode !== '逐杯' && !mode.endsWith('到底')) {
      assert.equal(
        half.hands.find((c) => c?.tool === '冰斗')?.count,
        2,
        JSON.stringify([half.hands, half.slots.slice(9, 13)]),
      )
      assert.equal(half.hands.find((c) => c?.tool === '杯盖')?.count, 3)
      if (mode === '左手冰斗') await p.screenshot({ path: 'ice-sweep.jpg' })
    }
    const end = await p.evaluate(() => finish())
    assert.equal(
      end.s.served,
      4,
      JSON.stringify([end.s.hands, end.s.slots.slice(9, 13)]),
    )
    assert.equal(end.s.ice.bin, 8)
    assert.equal(await p.evaluate(() => window.iceNotes), 4, mode)
    assert.deepEqual(end.s.hands, [null, null])
    console.log(mode, end.elapsed)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
