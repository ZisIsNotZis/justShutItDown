import { pair } from '../../tools/mixed-sugar.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const before = await p.evaluate(() => {
    step(0.15)
    return read().stance
  })
  const coach = p.locator('#coach')
  assert.match(await p.locator('#tips').innerText(), /按 T 对准烧水机/)
  await p.keyboard.press('h')
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#tips').innerText(), /阀下空垫/)
  await p.keyboard.press('h')
  await p.evaluate(() => step(0.1))
  assert.match(await coach.innerText(), /烧水机/)
  assert.equal(
    await coach.evaluate((m) => m.classList.contains('glance')),
    true,
  )
  await p.screenshot({ path: 'glance-before.jpg', quality: 92 })
  await p.keyboard.press('t')
  const [interrupted, settled] = await p.evaluate(() => {
    step(0.03)
    onmousemove({ movementX: 60, movementY: 0 })
    const initial = read().stance
    step(0.25)
    return [initial, read().stance]
  })
  assert.deepEqual(interrupted, settled)
  assert.notEqual(settled.yaw, before.yaw)
  await p.keyboard.press('t')
  const aim = await p.evaluate(() => {
    step(0.3)
    return read()
  })
  assert.equal(aim.boiler.on, false)
  assert.equal(aim.stance.x, before.x)
  assert.equal(aim.stance.z, before.z)
  assert.equal(
    await coach.evaluate((m) => m.classList.contains('aligned')),
    true,
  )
  await p.screenshot({ path: 'glance.jpg', quality: 92 })
  const after = await p.evaluate(() => {
    unpackBoiler()
    click()
    return read()
  })
  assert.equal(after.boiler.on, true)
  const beforeTurn = after.stance
  await p.evaluate(() => step(0.1))
  assert.ok(await p.locator('#coach.orient').count(), await coach.innerText())
  await p.screenshot({ path: 'find-dock.jpg', quality: 93 })
  await p.keyboard.press('t')
  const far = await p.evaluate(() => {
    step(0.55)
    return read()
  })
  assert.equal(far.stance.x, beforeTurn.x)
  assert.equal(far.stance.z, beforeTurn.z)
  assert.ok(Math.abs(far.stance.yaw - beforeTurn.yaw) > Math.PI / 2)
  assert.deepEqual(far.hands, after.hands)
  assert.ok(await p.locator('#turn').isHidden())
  await p.screenshot({ path: 'find-aisle.jpg', quality: 93 })
  const walk = await p.evaluate(() => {
    const keys = []
    for (let n = 0; n < 50; n++) {
      const code = document.querySelector('#marker').dataset.walk
      if (!code) break
      keys.push(code)
      onkeydown({ code: 'Key' + code })
      step(0.08)
      onkeyup({ code: 'Key' + code })
      step(0.02)
    }
    if (document.querySelector('#coach.glance')) {
      onkeydown({ code: 'KeyT' })
      step(0.45)
    }
    const ready = document.querySelector('#coach.aligned')
    if (ready) click()
    return [
      keys.join(''),
      read().hands[0]?.tool,
      document.querySelector('#coach').innerText,
    ]
  })
  assert.equal(walk[1], '茶盒', JSON.stringify(walk))
  // The cabinet is visible, but the rim cannot reach the nozzle.
  const milk = pair(false)
  milk.hands[0].tea = 220
  act(milk, 8, 1)
  act(milk, '鲜奶', 1)
  milk.stance = { x: -0.24, z: 1.54, yaw: Math.atan2(-1.1, -1.4), pitch: -0.16 }
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, milk)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.12))
  const hint = await coach.innerText()
  assert.match(hint, /走近.*鲜奶/)
  assert.equal(
    await coach.evaluate((m) => m.matches('.aligned,.glance')),
    false,
  )
  await p.evaluate(() => click())
  assert.equal(await p.evaluate(() => read().hands[0].dose), undefined)
  assert.match(await p.locator('#tips').innerText(), /够不着奶嘴/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
