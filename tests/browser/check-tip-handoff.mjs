import { sixthMorning } from '../../tools/red-regular.mjs'
import { redRush } from '../../tools/sim/simulate-red.mjs'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = sixthMorning()
redRush({
  returning: s,
  manual: true,
  delegate: true,
  dual: true,
  paired: true,
  rolling: true,
  pads: 5,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((state) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const picked = await p.evaluate(() => {
    point(2.94, 0.837, 0.66)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    onkeydown({ code: 'KeyS' })
    step(0.27)
    onkeyup({ code: 'KeyS' })
    for (let i = 0; i < 60; i++) {
      step(0.1)
      if (read().staff.hands[0]?.tool === '糖嘴') break
    }
    return read()
  })
  console.log(picked.staff.task, picked.clean.tip, picked.staff.tipJob)
  assert.equal(picked.staff.hands[0]?.tool, '糖嘴')
  await p.reload()
  await enter()
  const rack = await p.evaluate(() => {
    const pos = read().stance
    const pitch = -Math.atan2(1.57 - 0.837, pos.z - 0.66)
    onmousemove({ movementY: (pos.pitch - pitch) / 0.002, movementX: 0 })
    for (let i = 0; i < 70; i++) {
      step(0.1)
      const a = read()
      if (a.clean.tip === 'washing' && a.clean.tipUntil - a.time < 0.9) return a
    }
    return read()
  })
  console.log(rack.staff.task, rack.clean.tip, rack.ledger.staffTipLoads)
  assert.equal(rack.clean.tip, 'washing')
  await p.screenshot({ path: 'tip-cycle.jpg', quality: 94 })
  assert.match(await p.locator('#tips').innerText(), /消毒中/)
  await p.keyboard.press('c')
  const trail = await followGuide(p, true, false, 400)
  console.log(trail.slice(-6))
  const closed = await p.evaluate(() => read())
  assert.equal(closed.phase, 'closed')
  assert.equal(closed.history[0].tipWashes, 1)
  assert.equal(closed.history[0].staffTipLoads, 1)
  assert.equal(closed.history[0].staffTipFits, 1)
  const receipt = await p.locator('#balance').innerText()
  assert.match(receipt, /阿满送洗 1 次、装回 1 次/)
  assert.match(receipt, /排掉的热水花了 ¥0.40/)
  await p.keyboard.press('Enter')
  const next = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.equal(next.day, 7)
  assert.equal(next.clean.tip, 'ready')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
