import { handover } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = handover()
  s.staff.assignment = 3
  s.staff.dairy = true
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const held = await p.evaluate(() => {
    point(1.1, 1.386)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    point(-0.5, 1.1)
    return read()
  })
  assert.equal(held.moving, '加冰')
  const result = await p.evaluate(() => {
    const tasks = []
    for (let i = 0; i < 300; i++) {
      step(0.1)
      const s = read()
      if (tasks.at(-1) !== s.staff.task) tasks.push(s.staff.task)
      if (s.staff.served === 2) break
    }
    return { tasks, s: read() }
  })
  console.log(
    result.tasks,
    result.s.staff.walked,
    result.s.staff.served,
    result.s.ice,
  )
  assert.equal(result.s.moving, '加冰')
  assert.equal(result.s.staff.served, 2)
  assert.equal(result.s.ice.bin, 12)
  assert.equal(result.s.ice.reserve, 23)
  const placed = await p.evaluate(() => {
    point(1.1, 1.1)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
    step(0.05)
    return [read().moving, document.querySelector('#tips').textContent]
  })
  console.log(placed)
  assert.equal(placed[0], null)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
