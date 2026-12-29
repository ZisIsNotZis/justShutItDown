import { act } from '../../src/shop.js'
import { studio, studioMorning, recordingMorning } from '../../tools/sim/simulate-studio.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let start
studio(studioMorning(), 0.35, 1.5, (s) => {
  if (
    !start &&
    s.slots[1]?.infused === 4 &&
    s.hands[0]?.tea === 350 &&
    !s.hands[0].dose
  )
    start = structuredClone(s)
})
assert.ok(start)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, start)
  await p.reload()
  await enter()
  const swap = await p.evaluate(() => {
    point(0, 1.06)
    step(0.2)
    click(2)
    step(0.3)
    return read()
  })
  assert.deepEqual(
    swap.hands.map((c) => c?.label.n),
    [2, 1],
  )
  await p.reload()
  await enter()
  const cue = await p.evaluate(() => {
    point(0, 0.94)
    step(0.2)
    return document.querySelector('#coach').innerText
  })
  assert.match(cue, /换上热垫/)
  await p.screenshot({ path: 'studio-swap.jpg', quality: 94 })
  const ready = await p.evaluate(() => {
    click()
    point(1.72, 1.1)
    click(2)
    step(8.3)
    return read()
  })
  assert.ok(ready.hands[1].lid)
  assert.equal(ready.slots[1].infused, 4)
  assert.equal(ready.blackPot.ml, 300)
  const fifth = recordingMorning()
  for (const id of ['请备料员', '店员备瓜', '接单开关', '接单开关'])
    act(fifth, id, 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, fifth)
  await p.reload()
  await enter()
  const assigned = await p.evaluate(() => {
    point(-2.055, 1.488, 3.08 - 2.833)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    onkeydown({ code: 'ShiftLeft' })
    click()
    step(0.3)
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.3)
    return read().prepper.redOrder
  })
  await p.screenshot({ path: 'studio-duty.jpg', quality: 94 })
  assert.deepEqual(assigned, { id: fifth.book.queue[0].id, left: 4 })
  await p.reload()
  await enter()
  assert.deepEqual(await p.evaluate(() => read().prepper.redOrder), assigned)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
