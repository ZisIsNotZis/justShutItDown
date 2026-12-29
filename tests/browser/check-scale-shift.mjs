import { openShop } from './browser-fixture.mjs'
import { scaleShift } from '../../tools/scale-shift.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(b)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, scaleShift())
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  const before = await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    click()
    step(5.99)
    click()
    point(0.067, 0.33, 0.68)
    click()
    point(-2.04, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(1.2)
    onkeyup({ code: 'KeyQ' })
    point(-1.72, 1.06, 0.42)
    onkeydown({ code: 'KeyQ' })
    step(1.5)
    onkeyup({ code: 'KeyQ' })
    point(-0.75, 1.04, 0.42)
    step(3.8)
    return [read(), document.querySelector('#coach').innerText]
  })
  console.log(
    before[0].slots.slice(3, 8).map((c) => c?.tea),
    before[0].staff.task,
    before[1],
  )
  assert.equal(Math.round(before[0].slots[3]?.tea), 288)
  assert.equal(before[0].slots[4], null)
  assert.match(before[1], /补第1杯/)
  if (process.env.CAPTURE)
    await p.screenshot({ path: 'scale-shift.jpg', quality: 95 })
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  const end = await p.evaluate((back) => {
    const text = () => document.querySelector('#coach strong').textContent
    const log = []
    // Leave room for the pickup route before strafing along the row.
    onkeydown({ code: 'KeyS' })
    if (back) step(0.12)
    onkeyup({ code: 'KeyS' })
    for (const x of [-2.04, -1.4, -1.08, -0.76]) {
      point(x, 1.06, back ? 0.15 : 0.42)
      // The clerk can cross behind us. Check the actual aiming marker
      // before pouring instead of assuming the requested stride succeeded.
      const marker = document.querySelector('#marker')
      if (!marker.hidden) {
        onkeydown({ code: 'KeyD' })
        for (let k = 0; k < 35 && !marker.hidden; k++) step(0.02)
        onkeyup({ code: 'KeyD' })
        if (!marker.hidden) throw new Error('未瞄准 ' + text())
        log.push('横移补位')
      }
      log.push(text())
      onkeydown({ code: 'KeyQ' })
      step(1.55)
      onkeyup({ code: 'KeyQ' })
    }
    // Look across to the dock without walking through the returning worker.
    const dz = back ? 1.13 : 0.86
    const yaw = Math.atan2(0.827, dz) / 0.002
    point(-0.76, 0.33, 1.54 - Math.hypot(0.827, dz))
    onmousemove({ movementX: yaw, movementY: 0 })
    step(0.01)
    log.push(text())
    click()
    onmousemove({ movementX: -yaw, movementY: 0 })
    point(-3.4, 1.08)
    step(45)
    return [read(), log]
  }, !!process.env.STEP_BACK)
  const [s, log] = end
  console.log(log, s.served, s.staff.task, s.jug, s.ledger.flows)
  assert.equal(s.jug.clicks, 5)
  assert.equal(s.staff.served, 5)
  assert.equal(s.ledger.errors + s.ledger.spilled, 0)
  assert.equal(s.jug.dock.tea, 0)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
