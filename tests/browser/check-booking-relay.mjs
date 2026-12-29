import { openRush } from '../../tools/sim/simulate-open.mjs'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'
import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let state, short
openRush(previousShift(), true, Infinity, 300, null, true, {
  rehire: true,
  prepare: true,
  walk: aisleWalk(),
  timed: -3,
  pot: 'lift',
  alternate: true,
  observe(s, id, line) {
    if (!short && id === '撤临期瓜') short = structuredClone(s)
    if (
      !state &&
      line.includes('趁接茶取下') &&
      s.slots[1].label.drink === 'jasmine'
    )
      state = structuredClone(s)
  },
})
assert.ok(state)
const n = state.slots[1].label.n
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, state)
  await p.reload()
  await enter()
  async function hint(re) {
    await p.evaluate(() => step(0.02))
    const t = await p.locator('#coach').innerText()
    console.log(t)
    assert.match(t, re)
  }
  await hint(/双手接力/)
  await p.keyboard.press('Shift+n')
  await hint(/右键趁接茶取下一杯/)
  await p.evaluate(() => {
    point(-1.78, 1.1)
    click(2)
  })
  await hint(/右键给下一杯贴签/)
  await p.evaluate(() => {
    point(-2.7, 1.56, 0.594)
    click(2)
    point(0, 1.06)
    step(3)
  })
  await hint(/左键接回满杯/)
  const both = await p.evaluate(() => {
    click()
    return read()
  })
  assert.deepEqual(
    both.hands.map((c) => c.label.n),
    [n, n + 1],
  )
  await p.reload()
  await enter()
  await hint(/右键放下一杯/)
  await p.screenshot({ path: 'booking-relay.jpg', quality: 94 })
  await p.evaluate(() => {
    point(0, 0.94)
    click(2)
  })
  await hint(/左键开定量阀/)
  await p.evaluate(() => {
    point(0, 1.41)
    click()
  })
  await hint(/左键压紧杯盖|左键按杯签加冰/)
  const result = await p.evaluate(() => {
    if (read().hands[0].label.ice) {
      point(1.1, 1.1)
      click()
    }
    point(1.72, 1.1)
    click()
    return read()
  })
  assert.ok(result.open && result.hands[0].lid)
  assert.ok(result.slots[1].tea > 0)
  assert.ok(short)
  const rest = short.fruitDates.filter((t) => t !== short.fruitDates[0])
  const removed = short.fruitDates.length - rest.length
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, short)
  await p.reload()
  await enter()
  await p.evaluate(() => point(-2.4, 1.1))
  await hint(/可撤首批/)
  assert.match(await p.locator('#tips').textContent(), /Shift 点击撤这批/)
  const cleared = await p.evaluate(
    (h) => {
      onkeydown({ code: 'ShiftLeft' })
      click(h)
      onkeyup({ code: 'ShiftLeft' })
      return read()
    },
    short.hands[0] ? 2 : 0,
  )
  assert.deepEqual(cleared.fruitDates, rest)
  assert.equal(cleared.ledger.earlyFruitWaste, removed)
  assert.equal(cleared.ledger.wasteFruit, short.ledger.wasteFruit + removed)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
