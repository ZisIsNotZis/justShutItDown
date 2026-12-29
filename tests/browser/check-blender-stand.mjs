import { ready } from '../../tools/pearl-velvet.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const setup = ready()
  setup.money += 32
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, setup)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    const turn = (side) => {
      onmousemove({ movementX: (side * Math.PI) / 0.002, movementY: 0 })
      step(0.03)
    }
    point(2.85, 0.502, 0.22)
    turn(1)
    click(2)
    point(2.85, 0.65, 0.22)
    click(2)
    point(2.85, 1.44, -0.1)
    click()
    step(1)
    turn(-1)
    point(1.62, 1.07, 0.216)
    turn(1)
    click()
    turn(-1)
    point(2.85, 0.918, 0.34)
    turn(1)
    click()
    return read()
  })
  console.log(start.blender, await p.locator('#tips').innerText())
  assert.equal(start.blender.sprayer, true)
  assert.equal(start.blender.cup.pearls, 1)
  assert.ok(start.hands.every((c) => !c))
  assert.ok(start.time < start.blender.until)
  await p.evaluate(() => {
    point(2.85, 1.07, 0.34)
    const s = read()
    step(s.blender.until - s.time + 0.54)
  })
  assert.ok(await p.evaluate(() => read().blender.flow?.stand))
  await p.screenshot({ path: 'blender-stand.jpg', quality: 92 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    point(2.85, 1.07, 0.34)
    // Reload preserves both the rear-facing stance and the remaining pour.
    const restored = read()
    if (Math.cos(restored.stance.yaw) > -0.99)
      throw Error('读档后没有面向搅拌机')
    step(0.5)
    if (!read().blender.cup?.blended) throw Error('出料还没结束')
    click(2)
    if (!read().hands[1]?.blended) throw Error('没拿到架上的杯子')
    step(0.25)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.72, 1.1)
    click(2)
    point(2.34, 1.1)
    click(2)
    step(2)
    return read()
  })
  console.log(end.blender, end.hands, errors)
  assert.equal(end.ledger.flows.售茶, 1400)
  assert.equal(end.ledger.autoRinses, 1)
  assert.equal(end.blender.dirty, false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
