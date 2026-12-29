import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { cup, fixedPads as pads } from '../../src/prep.js'
import { spots } from '../../src/layout.js'

const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(b)
  const s = fresh()
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  s.slots = s.slots
    .fill(null)
    .map((_, i) =>
      i >= pads.length
        ? null
        : { ...cup(), tea: 300 + i, until: 240, lid: true },
    )
  async function load() {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
  }
  await load()
  const misses = await p.evaluate((pads) => {
    const failed = []
    for (const [i, [x, z]] of pads.entries()) {
      point(x, 1.06, z)
      click()
      step(0.22)
      if (read().hands[0]?.tea !== 300 + i) throw Error('取杯 ' + i)
      click()
      step(0.22)
      if (read().slots[i]?.tea !== 300 + i) {
        failed.push([i, document.querySelector('#tips').innerText])
        point(x, 0.94, z)
        click()
      }
    }
    return failed
  }, pads)
  console.log('原位放回未命中', misses)
  assert.deepEqual(misses, [])
  // The same line of sight must reach the station after looking away.
  const aimed = await p.evaluate(() => {
    point(-1.72, 1.06, 0.42)
    click()
    step(0.22)
    point(-1.72, 1.32, 0.42)
    point(-1.72, 1.06, 0.42)
    step(0.25)
    return document.querySelector('#tips').innerText
  })
  assert.match(aimed, /取一只新杯/)
  await load()
  const y = 1.285
  const before = await p.evaluate((y) => {
    point(-1.78, y, 0.272)
    step(0.25)
    return document.querySelector('#tips').innerText
  }, y)
  assert.match(before, /取一只新杯/)
  await p.screenshot({ path: 'full-counter.jpg', quality: 90 })
  const picked = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(picked.hands[0]?.tea, 0)
  assert.deepEqual(picked.slots, s.slots)
  const result = await p.evaluate((y) => {
    point(-2.4, y, 0.272)
    click()
    point(-1.1, y, 0.272)
    onmousedown({ button: 0 })
    step(1.1)
    onmouseup()
    return read()
  }, y)
  assert.equal(result.hands[0].hits, 4)
  assert.deepEqual(result.slots, s.slots)
  for (const spot of ['左二', '右一', '右二', '左一', '后台']) {
    const name = Object.keys(s.layout).find((k) => s.layout[k] === spot)
    if (name) s.layout[name] = s.layout.取杯
    s.layout.取杯 = spot
    await load()
    const end = await p.evaluate(([x, z]) => {
      point(x, 1.285, z ? 1.54 - (z - 0.272 - 1.54) : 0.272)
      if (z) {
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.1)
      }
      click(2)
      if (!z) {
        const near = [
          -2.04, -1.72, -1.4, -1.08, -0.76, 0.76, 1.08, 1.4, 1.72, 2.04,
        ].sort((a, b) => Math.abs(x - a) - Math.abs(x - b))[0]
        point(near, 1.12, 0.42)
        click()
      }
      return read()
    }, spots[spot])
    assert.equal(end.hands[1]?.tea, 0, spot)
    if (spot !== '后台') {
      assert.ok(end.hands[0]?.lid, spot)
      assert.equal(end.slots.filter(Boolean).length, 12)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
