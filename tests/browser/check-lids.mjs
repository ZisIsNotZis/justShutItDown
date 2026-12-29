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
      ice: true,
      until: 150,
      label: { id: o.id, n: i + 1, qty: 4, drink: 'melon', ice: true },
    }
  async function seed() {
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
  }
  await seed()
  const cap = await p.evaluate(() => {
    point(1.72, 1.36, -0.125)
    click(2)
    point(1.72, 1.06, 0.42)
    click(2)
    step(0.018)
    const state = read()
    return [state.slots[11].lid, state.slots[11].lidSide, state.hands[1].count]
  })
  assert.deepEqual(cap, [true, 1, 4])
  await p.screenshot({ path: 'lid-press.jpg', quality: 94 })
  await p.evaluate(() => step(0.19))
  await p.screenshot({ path: 'lid-seated.jpg', quality: 94 })
  assert.match(await p.locator('body').innerText(), /1 号 扫到 2 号/)
  s.slots[10].ice = false
  await seed()
  const guarded = await p.evaluate(() => {
    point(1.72, 1.36, -0.125)
    click()
    point(1.08, 1.06, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    onmousedown({ button: 0 })
    onkeyup({ code: 'ShiftLeft' })
    point(2.04, 1.06, 0.42)
    onmouseup()
    step(0.2)
    const s = read()
    return [s.slots.slice(9, 13).map((c) => c.lid), s.hands[0].count]
  })
  assert.deepEqual(guarded, [[true, false, true, true], 2])
  assert.match(await p.locator('body').innerText(), /退余盖 · 2 号少了冰/)
  await p.screenshot({ path: 'lid-guard.jpg', quality: 94 })
  s.slots[10].ice = true
  for (const bag of [0, 2]) {
    await seed()
    const result = await p.evaluate((bag) => {
      point(1.72, 1.36, -0.125)
      click(2 - bag)
      point(2.39, 0.72, 0.643)
      click(bag)
      point(2.04, 1.06, 0.42)
      onmousedown({ button: bag })
      onmousedown({ button: 2 - bag })
      onmouseup()
      step(0.05)
      const state = read()
      return [
        state.hands[bag / 2].cups.length,
        state.hands[1 - bag / 2].count,
        state.slots[12]?.lid ?? null,
      ]
    }, bag)
    console.log('先按袋，同帧放开', bag, result)
    assert.deepEqual(result, [1, 4, null])
  }
  for (const mode of ['逐杯', '左手盖', '右手盖', '按袋左盖', '按袋右盖']) {
    await seed()
    const before = await p.evaluate((mode) => {
      point(1.72, 1.36, -0.125)
      const start = read().time
      const exact = mode.startsWith('按袋')
      const lid = mode === '右手盖' || mode === '按袋右盖' ? 2 : 0,
        bag = 2 - lid
      const cap = () => point(1.72, 1.36, -0.125)
      const pad = (x) => point(x, 1.06, 0.42)
      const rack = () => point(2.39, 0.72, 0.643)
      const xs = [2.04, 1.72, 1.4, 1.08]
      if (mode === '逐杯') {
        for (const pair of [
          [2.04, 1.72],
          [1.4, 1.08],
        ]) {
          pad(pair[0])
          click()
          pad(pair[1])
          click(2)
          cap()
          click()
          click(2)
          point(pair[1], 0.94, 0.42)
          click(2)
          point(pair[0], 0.94, 0.42)
          click()
        }
        rack()
        click(bag)
        pad(xs[0])
        onmousedown({ button: bag })
      } else {
        if (exact) onkeydown({ code: 'ShiftLeft' })
        click(lid)
        if (exact) onkeyup({ code: 'ShiftLeft' })
        rack()
        click(bag)
        pad(xs[0])
        onmousedown({ button: 0 })
        onmousedown({ button: 2 })
      }
      step(0.02)
      pad(xs[1])
      window.finish = () => {
        pad(xs[2])
        pad(xs[3])
        onmouseup()
        if (mode !== '逐杯' && !exact) {
          cap()
          click(lid)
        }
        point(2.34, 1.1)
        click(bag)
        const s = read()
        return {
          served: s.served,
          hands: s.hands,
          slots: s.slots.slice(9, 13),
          elapsed: s.time - start,
        }
      }
      return read().hands
    }, mode)
    if (mode !== '逐杯') {
      assert.equal(
        before.find((c) => c?.tool === '杯盖')?.count,
        mode.startsWith('按袋') ? 2 : 3,
      )
      assert.equal(before.find((c) => c?.tool === '打包袋')?.cups.length, 2)
    }
    if (mode === '按袋右盖')
      await p.screenshot({ path: 'bag-lids.jpg', quality: 94 })
    if (mode === '右手盖') await p.screenshot({ path: 'lid-sweep.jpg' })
    const end = await p.evaluate(() => finish())
    assert.equal(end.served, 4, JSON.stringify([before, end]))
    assert.deepEqual(end.hands, [null, null])
    console.log(mode, end.elapsed)
  }
  // A six-cup booking has already collected one full bag. Pick up
  // exactly one lid after packing cup five, and free that hand on six.
  Object.assign(o, { qty: 6, left: 2, admin: true })
  s.slots[9] = s.slots[10] = null
  for (const [i, n] of [
    [11, 6],
    [12, 5],
  ])
    Object.assign(s.slots[i].label, { qty: 6, n })
  s.slots[12].lid = true
  await seed()
  const lastBag = await p.evaluate(() => {
    point(2.39, 0.72, 0.643)
    click()
    point(2.04, 1.06, 0.42)
    click()
    point(1.72, 1.36, -0.125)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    const count = read().hands[1]?.count
    point(1.72, 1.06, 0.42)
    onmousedown({ button: 0 })
    onmousedown({ button: 2 })
    onmouseup()
    step(0.2)
    const state = read()
    return [count, state.hands[0].cups.map((c) => c.label.n), state.hands[1]]
  })
  console.log('尾袋', lastBag)
  assert.deepEqual(lastBag, [1, [5, 6], null])
  await p.screenshot({ path: 'last-bag.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
