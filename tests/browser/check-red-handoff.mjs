import { openShop } from './browser-fixture.mjs'
import { redHandoffs } from '../../tools/sim/simulate-red.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { full } = redHandoffs()
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, full)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-0.35, 1.25, 0.08)
    onkeydown({ code: 'KeyW' })
    step(0.31)
    onkeyup({ code: 'KeyW' })
    onmousemove({ movementX: 1.31 / 0.002, movementY: 0 })
    step(0.05)
    return read()
  })
  assert.equal(first.staff.task, '等满袋核完')
  assert.match(await p.locator('body').innerText(), /先别提/)
  await p.screenshot({ path: 'rush-bays.jpg', quality: 93 })
  const milk = await p.evaluate(() => {
    for (let n = 0; n < 135; n++) {
      step(0.1)
      const s = read()
      if (s.staff.hands[1]?.dose) return s
    }
    return read()
  })
  assert.equal(milk.staff.hands[1]?.label.n, 9)
  assert.equal(milk.staff.hands[1].dose.field, 'milk')
  assert.equal(milk.served, 0)
  assert.deepEqual(
    Object.values(milk.bays).map((b) => b.cups.length),
    [4, 4],
  )
  await p.reload()
  await enter()
  const two = await p.evaluate(() => {
    for (let n = 0; n < 330; n++) {
      step(0.1)
      const s = read()
      if (s.staff.hands.every((c) => c?.label) && s.staff.task === '摇茶')
        return s
    }
    return read()
  })

  assert.deepEqual(
    two.staff.hands.map((c) => c?.label.n),
    [12, 11],
  )
  await p.evaluate(() => {
    onmousemove({ movementX: 0.34 / 0.002, movementY: 0 })
    step(0.25)
  })
  await p.screenshot({ path: 'rush-twins.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    step(20)
    return read()
  })
  assert.equal(end.served, 12)
  assert.equal(end.ledger.flows.售茶, 9200)
  assert.equal(end.ledger.flows.鲜奶, -1200)
  assert.equal(end.ledger.errors, 0)
  assert.deepEqual(errors, [])
  console.log(end.served, end.ledger.flows)
} finally {
  await browser.close()
}
