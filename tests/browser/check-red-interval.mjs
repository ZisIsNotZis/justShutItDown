import { regular, tomorrow } from '../../tools/red-regular.mjs'
import { tailRoute } from '../../tools/sim/simulate-red-tail.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

let start
tailRoute(tomorrow(regular()), '留尾', 0.35, {
  continuous: true,
  observe(s, id) {
    if (id === '红茶包' && s.redStock.eta > 0) start ??= structuredClone(s)
  },
})
assert.ok(start)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, start, 'continuous')
  await enter()
  const cue = () =>
    p.evaluate(() => {
      step(0.05)
      return document.querySelector('#coach').innerText
    })
  assert.match(await cue(), /收奶入柜/)
  await p.keyboard.press('j')
  assert.doesNotMatch(await cue(), /收奶入柜/)
  await p.keyboard.press('j')
  const stocked = await p.evaluate(() => {
    function turn() {
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.02)
    }
    window.rear = (x, y, z) => {
      point(x, y, 3.08 - z)
      turn()
      step(0.05)
    }
    window.front = turn
    rear(-1.52, 0.235, 2.721)
    click(2)
    front()
    rear(0.86, 0.69, 2.77)
    click(2)
    front()
    rear(0.205, 0.54, 2.77)
    return read()
  })
  assert.equal(stocked.dairy.shelf.length, 1, JSON.stringify(stocked.hands))
  assert.match(await cue(), /订两小盒奶/)
  await p.screenshot({ path: 'red-interval.jpg', quality: 94 })
  const cooking = await p.evaluate(() => {
    click(2)
    front()
    step(2)
    rear(1.62, 1.07, 2.864)
    click(2)
    onmousedown({ button: 2 })
    step(1.1)
    onmouseup({ button: 2 })
    return read()
  })
  console.log(
    cooking.time,
    cooking.redStock,
    cooking.dairy,
    cooking.kitchen.pot,
  )
  assert.ok(cooking.dairy.eta > 0)
  assert.equal(cooking.kitchen.pot.stirs, 3)
  assert.equal(cooking.hands[0].label.n, 1)
  await p.reload()
  await enter()
  const resume = await p.evaluate(() => {
    step(0.05)
    return read()
  })
  assert.equal(resume.kitchen.pot.stirs, 3)
  assert.equal(resume.ledger.flows.鲜奶进货, -600)
  assert.ok(resume.redStock.eta > 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
