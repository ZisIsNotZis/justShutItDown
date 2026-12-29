import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 160
  s.ledger.opening = 16000
  for (const x of ['摇茶机', '装压盖', '接单开关', '接单开关']) act(s, x, 0)
  const o = s.book.queue[0]
  Object.assign(o, { drink: 'latte', qty: 2, left: 2, ice: false, sugar: 1 })
  s.shaker.feed[12] = 1
  s.printer.roll = []
  s.hands[0] = {
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 1,
    until: 120,
    label: { id: o.id, n: 1, qty: 2, drink: o.drink, sugar: 1, ice: false },
  }
  s.slots[8] = {
    ...structuredClone(s.hands[0]),
    label: { ...s.hands[0].label, n: 2 },
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, s)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    window.notes = []
    const original = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (v, t) {
      if (v === 840 || v === 546) notes.push([v, t])
      return original.call(this, v, t)
    }
    window.hint = () => document.querySelector('#coach strong').textContent
    point(2.04, 0.94, 0.42)
    click()
    step(0.1)
    return [hint(), read().shaker, notes]
  })
  assert.ok(first[1].jobs[12]?.press)
  assert.match(first[0], /取五盖/)
  const grabbed = await p.evaluate(() => {
    point(1.72, 1.105, 0.272)
    click()
    step(0.16)
    point(1.72, 1.552, 0.558)
    return [hint(), read().hands]
  })
  assert.match(grabbed[0], /装入左盖仓/)
  assert.equal(grabbed[1][0].count, 5)
  await p.screenshot({ path: 'cap-refill.jpg', quality: 92 })
  const end = await p.evaluate(() => {
    click()
    const mid = read()
    point(0.76, 1.1, 0.42)
    click()
    point(1.72, 0.94, 0.42)
    click()
    step(0.64)
    const working = read()
    const focus = document.querySelector('#coach small').textContent
    point(2.04, 1.09, 0.42)
    click()
    point(2.34, 1.105, 0.272)
    click()
    step(1.2)
    point(1.72, 1.1, 0.42)
    click()
    point(2.34, 1.105, 0.272)
    click()
    return [mid.shaker, working.shaker, notes, focus, read().served]
  })
  assert.equal(end[1].feed[11], 4)
  assert.equal(end[0].feed[11], 5)
  assert.ok(end[0].jobs[12])
  assert.equal(end[1].finished, 1)
  assert.ok(end[1].jobs[11])
  assert.match(end[3], /1\/2/)
  assert.equal(end[4], 2)
  assert.deepEqual(
    end[2].map((n) => n[0]),
    [840, 546],
  )
  assert.ok(Math.abs(end[2][1][1] - end[2][0][1] - 0.14) < 0.001)
  for (const mode of ['手动', '满仓', '补仓', '双放', '双手手摇']) {
    const state = structuredClone(s)
    if (mode === '手动' || mode === '双手手摇') delete state.shaker
    if (mode === '满仓' || mode === '双放')
      state.shaker.feed[11] = state.shaker.feed[12] = 5
    if (mode === '双放' || mode === '双手手摇') {
      state.hands[1] = state.slots[8]
      state.slots[8] = null
    }
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, state)
    await p.reload()
    await enter()
    const t0 = await p.evaluate(() => read().time)
    const trail = await followGuide(p, false, false, 200, o.id)
    const finish = await p.evaluate(() => read())
    console.log(
      mode,
      (finish.time - t0).toFixed(2),
      finish.served,
      trail.filter((l) => !/走近|看这里|转身/.test(l)).join(' / '),
    )
    if (mode === '满仓' || mode === '手动')
      assert.ok(trail.some((l) => l.includes('一起收尾')))
    if (mode === '双手手摇')
      assert.ok(trail.some((l) => l.includes('按住 Q 和 E')))
    if (mode === '双放') assert.ok(trail.some((l) => l.includes('一起取回')))
    if (mode === '补仓') assert.ok(trail.some((l) => l.includes('取五盖')))
    assert.equal(finish.served, 2)
    assert.equal(finish.ledger.errors, 0)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
