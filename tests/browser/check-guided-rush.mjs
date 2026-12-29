import { soilRod } from '../../src/hygiene.js'
import { dockPrice } from '../../src/rod-wash.js'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  const wash = process.argv.includes('--wash')
  const machine = process.argv.includes('--machine')
  s.money = 170 + (wash ? dockPrice : 0)
  if (machine) {
    s.money += 250
    for (const id of ['五杯锤', '大口阀', '联动泵']) act(s, id, 0)
  }
  if (wash) act(s, '装洗棒座', 0)
  s.book.visits = 3
  for (const id of ['定量阀', '动线屏', '当班手环']) act(s, id, 0)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  prepareFive(s)
  tick(s, s.brew)
  act(s, '泡茶', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  assert.equal(s.book.queue[0].qty, 5)
  if (wash) {
    soilRod(s)
    s.clean.rodUntil = s.time
  }
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
    localStorage.teaQuality = 'low'
  }, s)
  const stage = machine || process.argv.includes('--stage')
  if (stage) await p.evaluate(() => (localStorage.stageCups = 'left'))
  await p.reload()
  await enter()
  if (!wash)
    await p.exposeFunction('captureRelay', () =>
      p.screenshot({ path: 'relay-cups.jpg', quality: 94 }).then(() => true),
    )
  const trail = await followGuide(p, false)
  const end = await p.evaluate(() => read())
  console.log(
    trail.filter((t) => /留着|上一杯|定量接茶中/.test(t)).slice(0, 14),
  )
  assert.equal(end.served, 5)
  if (stage) {
    assert.ok(trail.some((t) => t.includes('边排边贴')))
    assert.ok(trail.some((t) => t.includes('按签加瓜')))
    if (!machine) assert.ok(trail.some((t) => t.includes('趁接茶做下一杯')))
  }
  if (wash) {
    assert.ok(trail.some((t) => t.includes('按洗棒')))
    await p.evaluate(() => {
      onkeydown({ code: 'KeyC' })
      onkeyup({ code: 'KeyC' })
      step(0.1)
    })
    const close = await followGuide(p, true)
    assert.ok(close.some((t) => t.includes('按洗棒')))
    assert.equal(await p.evaluate(() => read().phase), 'closed')
  } else if (machine) {
    assert.equal(end.press.count, 20)
    assert.equal(end.press.filled, 5)
    assert.equal(end.jug.dock.tea, 0)
  } else {
    assert.ok(trail.some((t) => t.includes('右键取接满')))
    assert.ok(trail.some((t) => t.includes('放下一杯瓜底')))
  }
  assert.equal(end.ledger.spilled, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
