import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let saved
runFestival(festivalMorning(), true, 0, false, 'manual', {
  rework: true,
  drain: true,
  observe(s) {
    saved = structuredClone(s)
  },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, saved)
  await p.reload()
  await enter()
  const aim = async () =>
    p.evaluate(() => {
      point(3.47, 1.002, 0.367)
      step(0.4)
      return document.querySelector('#tips').innerText
    })
  assert.match(await aim(), /抽红盖第 89 杯/)
  await p.keyboard.press('q')
  await p.evaluate(() => step(0.45))
  assert.match(await p.locator('#tips').innerText(), /抽红盖第 90 杯/)
  await p.screenshot({ path: 'red-pocket.jpg', quality: 94 })
  await p.keyboard.press('e')
  const pair = await p.evaluate(() => {
    step(0.5)
    return read()
  })
  assert.deepEqual(
    pair.hands.map((c) => c.label.n),
    [89, 90],
  )
  await p.reload()
  await enter()
  async function recycle(two) {
    return p.evaluate((two) => {
      point(-3.97, 0.48, 0.558)
      click()
      if (two) click(2)
      point(2.94, 1.066, 0.256)
      click()
      if (two) click(2)
      step(0.4)
      return read()
    }, two)
  }
  const mid = await recycle(true)
  assert.deepEqual(mid.clean.hands, [false, false])
  assert.match(await aim(), /抽红盖第 91 杯/)
  await p.keyboard.press('q')
  const end = await recycle(false)
  assert.deepEqual(end.bays.甲位.pockets, [3])
  assert.equal(end.bays.甲位.cups[0].label.n, 92)
  assert.deepEqual(
    end.printer.roll.slice(-3).map((l) => l.n),
    [89, 90, 91],
  )
  assert.equal(end.ledger.cupWaste.filled, 3)
  console.log(end.bays.甲位.pockets, end.ledger.cupWaste)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
