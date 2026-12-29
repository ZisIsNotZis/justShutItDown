import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { barShop } from '../../tools/bar-fixture.mjs'
import { runFestival } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'
import { tailAdvice } from '../../src/rush-bag.js'
import { openShop } from './browser-fixture.mjs'

const initial = barShop()
const shift = structuredClone(initial)
const policy = {
  physical: true,
  finishCrew: true,
  pipeline: true,
  teach: true,
  drain: true,
  giveWay: [],
}
let tea, lane
runFestival(shift, true, 0.7, false, 'manual', {
  ...policy,
  beforeTea(s, n) {
    if (n === 93) tea = structuredClone(s)
  },
})
assert.equal(shift.served, 100)
assert.match(tailAdvice(tea), /上袋还没交/)
for (const edit of [
  (s) => (s.slots[2] = null),
  (s) => (s.staff.hands[1].stale = true),
  (s) => s.bays.甲位.cups.pop(),
  (s) => (s.kitchen.pot.left = 12),
  (s) => (s.teaDate = s.time + 125),
]) {
  const copy = structuredClone(tea)
  edit(copy)
  assert.equal(tailAdvice(copy), undefined)
}
initial.pearlLessons = structuredClone(shift.pearlLessons)
act(initial, '店员珍珠', 0)
runFestival(initial, true, 0.7, false, 'manual', {
  ...policy,
  help: true,
  onYield(s, pose) {
    lane ??= structuredClone({ ...s, stance: pose })
  },
})
assert.equal(initial.served, 100)
assert.equal(lane.hands[0].label.n, 47)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(s) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'continuous'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.2))
  }
  await load(tea)
  const hint = await p.locator('#coach').innerText()
  console.log(hint)
  assert.match(hint, /93\/100[\s\S]*上袋还没交/)
  await p.screenshot({ path: 'bar-tail.jpg', quality: 93 })
  await load(lane)
  const tips = await p.locator('#tips').innerText()
  console.log(tips)
  const move=await p.locator('#coach').innerText()
  console.log(move)
  assert.match(move,/先按 D 让出奶糖档/)
  assert.match(tips, /端稳杯子，按 D 挪 60 厘米/)
  await p.screenshot({ path: 'bar-lane.jpg', quality: 93 })
  const after = await p.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(0.6 / 2.25)
    onkeyup({ code: 'KeyD' })
    for (let i = 0; i < 180 && read().slots[2]; i++) step(0.1)
    return read()
  })
  assert.equal(after.hands[0].label.n, 47)
  assert.ok(!after.slots[2])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
