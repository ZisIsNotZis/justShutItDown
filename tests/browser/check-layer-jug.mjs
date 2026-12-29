import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { relayShift } from '../../tools/sim/simulate-booking-relay.mjs'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
let save
relayShift(previousShift(), -3, true, {
  afterAction(s, id) {
    if (
      !save &&
      id === 2 &&
      s.jug?.running &&
      s.slots[2]?.label?.drink === 'snow'
    )
      save = structuredClone(s)
  },
})
assert.ok(save)
delete save.stance
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.alternateCups = 'on'
  }, save)
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    step((890 - read().jug.dock.tea) / 250)
    if (!document.body.innerText.includes('关大口阀'))
      throw Error(document.body.innerText.slice(-400))
    click()
    if (read().jug.running) throw Error('未关大口阀')
    point(0.067, 0.32, 0.654)
    click()
    point(0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(1.13)
    return read()
  })
  console.log(a.hands[0]?.tool, a.slots[2]?.topTea, a.jug.dock?.tea)
  assert.equal(a.hands[0]?.tool, '分茶壶')
  assert.ok(Math.abs(a.slots[2].topTea - 113) < 1e-4)
  await p.screenshot({ path: 'layer-jug.jpg' })
  await p.evaluate(() => onkeyup({ code: 'KeyQ' }))
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(1.07)
    onkeyup({ code: 'KeyQ' })
    point(0.067, 0.32, 0.654)
    click()
    return read()
  })
  assert.ok(Math.abs(b.slots[2].topTea - 220) < 1e-4)
  assert.ok(
    Math.abs(b.jug.dock.tea + 220 - save.jug.dock.tea - save.tea + b.tea) <
      1e-4,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
