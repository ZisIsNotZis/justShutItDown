import { openShop } from './browser-fixture.mjs'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let world
rush(100, 'auto', 0.3, false, 3, true, undefined, false, {
  upper: true,
  supply: true,
  observe(s, id) {
    if (!world && id === '清果皮') world = structuredClone(s)
  },
})
assert.ok(world.melon > 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, world)
  await p.reload()
  await enter()
  const msg = await p.evaluate(() => {
    point(-2.1, 1.28)
    onkeydown({ code: 'KeyS' })
    step(0.46)
    onkeyup({ code: 'KeyS' })
    onmousemove({ movementX: -0.39 / 0.002, movementY: 0.12 / 0.002 })
    step(0.25)
    return document.querySelector('#tips').innerText
  })
  console.log(msg)
  assert.match(msg, /皮桶满了，按 G/)
  await p.screenshot({ path: 'rush-peels.jpg', quality: 94 })
  await p.keyboard.press('g')
  const end = await p.evaluate(() => {
    step(16)
    return read()
  })
  console.log(end.prepper.task, end.prep.rinds, end.prepper.trashBags)
  assert.equal(end.prep.rinds, 0)
  assert.equal(end.prepper.trashBags, 1)
  assert.ok(!end.prepper.dirty[0])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
