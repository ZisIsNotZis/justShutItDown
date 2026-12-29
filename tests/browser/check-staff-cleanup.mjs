import { fresh, act } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '请店员', 0)
  s.prep.rinds = 3
  s.prep.rindAt = 0
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const pose = await p.evaluate(() => {
    onkeydown({ code: 'KeyG' })
    onkeyup({ code: 'KeyG' })
    onkeydown({ code: 'KeyS' })
    step(0.35)
    onkeyup({ code: 'KeyS' })
    onkeydown({ code: 'KeyD' })
    step(1.24)
    onkeyup({ code: 'KeyD' })
    onmousemove({ movementX: -1.26 / 0.002, movementY: -0.095 / 0.002 })
    for (let i = 0; i < 150; i++) {
      step(0.1)
      const w = read().staff
      if (w.task === '送厨余' && w.x >= 1.45) return w
    }
    return read().staff
  })
  console.log(pose.task, pose.x, pose.z)
  assert.equal(pose.hands[0]?.tool, '厨余袋')
  await p.screenshot({ path: 'staff-cleanup.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    onkeydown({ code: 'KeyW' })
    step(0.78)
    onkeyup({ code: 'KeyW' })
    step(15)
    return read()
  })
  assert.equal(end.ledger.staffTrash, 1)
  assert.deepEqual(end.staff.dirty, [false, false])
  const change = fresh()
  change.money = 120
  change.prep.rinds = 2
  change.prep.rindAt = 0
  for (const id of ['请店员', '请备料员', '喊清运', '请备料员']) act(change, id, 0)
  await reloadShop(p, change)
  await enter()
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#receipt').innerText(), /G 让阿满接手/)
  await p.screenshot({ path: 'waste-relief.jpg', quality: 92 })
  await p.keyboard.up('Tab')
  await p.keyboard.press('g')
  const after = await p.evaluate(() => {
    step(35)
    return read()
  })
  assert.equal(after.ledger.staffTrash, 1)
  assert.equal(after.ledger.trash.peels, 2)
  assert.deepEqual(after.staff.dirty, [false, false])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
