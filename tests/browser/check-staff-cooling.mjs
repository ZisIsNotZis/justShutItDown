import { fresh, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  prepareFive(s)
  act(s, '请店员', 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const plan = await p.evaluate(() => {
    point(1.4, 0.115, 0.622)
    step(0.2)
    const hint = document.querySelector('#tips').innerText
    onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
    click()
    step(0.2)
    const queued = read().staff.coolOnce
    click(2)
    const cancel = !!read().staff.coolOnce
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.2)
    return { hint, queued, cancel, task: read().staff.task }
  })
  console.log(plan)
  assert.match(plan.hint, /瓜台/)
  assert.ok(plan.queued && !plan.cancel)
  const held = await p.evaluate(() => {
    point(-1.1, 1.19, 0.27)
    for (let i = 0; i < 110 && !read().staff.hands[0]; i++) step(0.1)
    return read().staff.hands[0]
  })
  console.log(held)
  assert.equal(held?.count, 4)
  await p.reload()
  await enter()
  const arrived = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: -0.12 / 0.002 })
    for (let i = 0; i < 55; i++) {
      step(0.05)
      const w = read().staff
      if (w.task === '瓜台铺冰' && w.progress === 2) return true
    }
  })
  assert.ok(arrived)
  await p.screenshot({ path: 'staff-cooling.jpg', quality: 94 })
  const job = await p.evaluate(() => {
    for (let i = 0; i < 80 && !read().ledger.staffFruitIce; i++) step(0.1)
    const s = read()
    return {
      count: s.ledger.staffFruitIce,
      stock: s.ice.reserve,
      task: s.staff.task,
      held: s.staff.hands[0],
    }
  })
  console.log(job)
  assert.equal(job.count, 4)
  assert.equal(job.stock, 20)
  assert.equal(job.held, null)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
