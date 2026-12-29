import { traceShakePans } from '../../tools/shake-probe.mjs'
import { earnClass, lid, shake } from '../../tools/sim/simulate-foam.mjs'
import { heatWater } from '../../src/simulate-prep.js'
import { act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const s = earnClass(false, true, true)
const use = (id) => act(s, id, 0)
heatWater(s)
use('茶包')
use('泡茶')
if (!s.ice.bin) {
  use('制冰机')
  use('加冰')
}
tick(s, 8)
use('泡茶')
for (let i = 0; i < 2; i++) {
  for (const id of ['取杯', '标签机', 1, '茶阀']) use(id)
  tick(s, 4.125)
  for (const id of ['茶阀', 1, '糖泵']) use(id)
  lid(s)
  shake(s)
  if (!i) {
    use(8)
    act(s, 8, 1)
    tick(s, 26)
  }
}
console.log(
  s.time,
  s.hands.map((c) => [c?.label, c?.foamUntil, c?.until]),
)
assert.ok(s.hands[1].foamUntil < s.time)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.15))
  const tips = await p.locator('#tips').innerText()
  console.log(tips)
  assert.match(tips, /左手杯签 #\d+ · 2.*泡沫还剩/)
  assert.match(tips, /右手杯签 #\d+ · 1.*重新摇.*按 E/)
  await p.screenshot({ path: 'two-foam.jpg' })
  await p.evaluate(traceShakePans)
  const [before, after] = await p.evaluate(() => {
    const before = read()
    onkeydown({ code: 'KeyE' })
    step(1.25)
    onkeyup({ code: 'KeyE' })
    return [before, read()]
  })
  assert.equal(before.hands[0].foamUntil, after.hands[0].foamUntil)
  assert.ok(after.hands[1].foamUntil > after.time + 28)
  assert.equal(
    (await p.locator('#tips').innerText()).match(/泡沫还剩/g)?.length,
    2,
  )
  const both = await p.evaluate(() => {
    step(31)
    onkeydown({ code: 'KeyQ' })
    onkeydown({ code: 'KeyE' })
    step(1.25)
    onkeyup({ code: 'KeyQ' })
    onkeyup({ code: 'KeyE' })
    return read()
  })
  assert.ok(both.hands.every((c) => c.foamUntil > both.time + 28))
  const pans = await p.evaluate(() => window.shakePans)
  console.log(pans)
  assert.equal(pans.filter((p) => p > 0).length, 8)
  assert.equal(pans.filter((p) => p < 0).length, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
