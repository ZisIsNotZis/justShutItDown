import { overnight } from '../../tools/scrap-fixture.mjs'
import { yieldPeak } from '../../src/motion-grid.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { clearance } from '../../src/aisle.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const shop = fresh()
  shop.money = 100000
  act(shop, '请店员', 0)
  tick(shop, 2)
  const { x, z } = shop.staff
  shop.stance = { x: x - 0.32, z: z - 0.5, yaw: 0, pitch: -0.43 }
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, shop)
  await p.reload()
  await enter()
  const path = await p.evaluate(() => {
    const path = []
    for (const frames of [5, 5, 45]) {
      onkeydown({ code: 'KeyS' })
      for (let i = 0; i < frames; i++) {
        step(0.02)
        const { stance, staff } = read()
        path.push([stance.x, stance.z, staff.x, staff.z])
      }
      onkeyup({ code: 'KeyS' })
    }
    return path
  })
  console.log(path[0], path[9], path.at(-1))
  for (const [a, b, c, d] of path)
    assert.ok(Math.hypot(a - c, b - d) >= clearance - 1e-7)
  assert.equal(path[9][0], shop.stance.x)
  assert.ok(path[9][1] < z)
  assert.ok(path.at(-1)[1] > z + 0.15)
  const rear = fresh()
  for (const id of ['请备料员', '店员备瓜', '店员管茶']) act(rear, id, 0)
  tick(rear, 5)
  assert.equal(rear.prepper.x, 0.96)
  rear.stance = { x: 1.205, z: 1.54, yaw: Math.PI, pitch: -0.43 }
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, rear)
  await p.reload()
  await enter()
  const passage = await p.evaluate(() => {
    const points = []
    for (const [code, count] of [
      ['KeyW', 18],
      [null, 48],
      ['KeyS', 30],
      [null, 55],
    ]) {
      if (code) onkeydown({ code })
      for (let i = 0; i < count; i++) {
        step(0.02)
        const { stance, prepper } = read()
        points.push([stance.x, stance.z, prepper.x, prepper.z])
      }
      if (code) onkeyup({ code })
    }
    return points
  })
  console.log(passage[0], passage[65], passage.at(-1))
  for (const [a, b, c, d] of passage)
    assert.ok(Math.hypot(a - c, b - d) >= clearance - 1e-7)
  assert.ok(passage[65][1] >= 2.17)
  assert.ok(Math.abs(passage[65][2] - 0.96) > 0.8)
  assert.equal(passage.at(-1)[2], 0.96)
  const jam = overnight()
  act(jam, '动线屏', 0)
  act(jam, '店员收废杯', 0)
  jam.stance = { x: -3.97, z: 1.54, yaw: 0, pitch: -0.43 }
  tick(jam, 32, jam.stance)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, jam)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.3))
  const message = await p.locator('#tips').innerText()
  assert.match(message, /按 D 让一步/)
  await p.screenshot({ path: 'counter-yield.jpg', quality: 93 })
  await p.keyboard.down('d')
  await p.evaluate(() => step(0.4))
  await p.keyboard.up('d')
  const result = await p.evaluate(() => {
    step(6)
    return read()
  })
  console.log(
    message,
    result.ledger.staffDiscarded,
    yieldPeak(result.ledger.motion),
  )
  assert.ok(result.ledger.staffDiscarded > 0)
  assert.equal(result.staff.yieldSeat, undefined)
  assert.doesNotMatch(await p.locator('#tips').innerText(), /按 D 让一步/)
  assert.ok(yieldPeak(result.ledger.motion).ticks > 0)
  const close = restore(result)
  tick(close, 45)
  act(close, '打烊', 0)
  assert.equal(close.phase, 'closed')
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, close)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.2))
  assert.match(
    await p.locator('#balance').textContent(),
    /阿满最常受阻的玩家站位.*店主让开可通/,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
