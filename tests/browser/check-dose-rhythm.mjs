import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pair } from '../../tools/mixed-sugar.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = pair()
  s.money = 35
  s.hands[0].tea = s.hands[1].tea = 220
  s.hands[1].pearls = 1
  act(s, 1, 0)
  act(s, '鲜奶', 0)
  act(s, 1, 0)
  s.hands.reverse()
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.exposeFunction('captureDose', async () => {
    await p.screenshot({ path: 'dual-dose.jpg', quality: 94 })
  })
  let serial
  for (const queued of [false, true]) {
    await p.reload()
    await enter()
    const result = await p.evaluate(async (queued) => {
      point(0.535, 1.28, 0.14)
      const angle = -Math.atan2(0.325, 1.4)
      onmousemove({ movementX: (Math.PI + angle) / 0.002, movementY: 0 })
      step(0.1)
      const start = read().time
      click(2)
      if (!queued) finishDose(1)
      step(0.08)
      click()
      if (!queued) finishDose(0)
      onmousemove({ movementX: (-2 * angle) / 0.002, movementY: 0 })
      step(0.08)
      click(2)
      if (!queued) finishDose(1)
      step(0.08)
      click()
      step(0.08)
      click()
      let streams
      if (queued) {
        step(start + 0.78 - read().time)
        streams = read().hands.map((c) => c.dose?.field)
        await window.captureDose()
      }
      finishDose(0)
      finishDose(1)
      const s = read()
      return {
        elapsed: s.time - start,
        streams,
        cups: s.hands.map((c) => [c.milk, c.sugar]),
        milk: s.kitchen.milk,
        sugar: s.syrup.left,
      }
    }, queued)
    console.log(result)
    assert.deepEqual(result.cups, [
      [130, 2],
      [130, 1],
    ])
    assert.equal(result.milk, 520)
    assert.equal(result.sugar, 17)
    if (queued) {
      assert.deepEqual(result.streams, ['milk', 'sugar'])
      assert.ok(result.elapsed < serial)
    } else serial = result.elapsed
  }
  await p.reload()
  await enter()
  const walk = await p.evaluate(() => {
    point(0.86, 1.28, 0.15)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    onkeydown({ code: 'KeyW' })
    step(0.48)
    const during = read().dosePose
    step(0.75)
    const after = read()
    step(0.25)
    onkeyup({ code: 'KeyW' })
    onmousemove({
      movementX: Math.PI / 0.002,
      movementY: (Math.atan2(0.145, 1.81) - Math.atan2(0.29, 1.39)) / 0.002,
    })
    step(0.1)
    click()
    return {
      during,
      far: document.body.innerText.includes('够不着奶嘴'),
      remaining: read().kitchen.milk,
      received: after.hands.map((c) => c.milk),
      finished: !after.dosePose,
    }
  })
  console.log(walk)
  assert.ok(Math.abs(walk.during.yaw) < 0.001)
  assert.ok(Math.abs(walk.during.z - 1.16) < 0.001)
  assert.deepEqual(walk.received, [130, 130])
  assert.ok(walk.finished)
  assert.ok(walk.far)
  assert.equal(walk.remaining, 520)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
