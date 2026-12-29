import { relay } from '../../tools/sim/simulate-relay.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, relay())
  await enter()
  const a = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    click()
    click()
    point(-1.4, 0.495, 0.622)
    click()
    point(-1.4, 1.24, 0.42)
    onkeydown({ code: 'KeyS' })
    step(0.39)
    onkeyup({ code: 'KeyS' })
    onkeydown({ code: 'KeyD' })
    step(0.87)
    onkeyup({ code: 'KeyD' })
    onmousemove({ movementX: -415, movementY: -45 })
    for (let i = 0; i < 95 && !read().staff.hands[0]; i++) step(0.1)
    return read()
  })
  await p.screenshot({ path: 'relay.jpg' })
  console.log(
    a.staff.task,
    a.staff.assignment,
    a.press.stage,
    a.staff.hands.map((c) => c?.label.n),
  )
  assert.equal(a.staff.assignment, 2)
  assert.deepEqual(
    a.staff.hands.map((c) => c?.label.n),
    [2, 1],
  )
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    onkeydown({ code: 'KeyS' })
    step(0.39)
    onkeyup({ code: 'KeyS' })
    step(20)
    return read()
  })
  console.log(b.staff.task, b.staff.served, b.money)
  assert.equal(b.staff.served, 5)
  assert.equal(b.money, 43)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
