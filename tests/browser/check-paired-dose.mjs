import { act } from '../../src/shop.js'
import { pair } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = pair()
  s.money = 30
  act(s, '计件器', 0)
  s.kitchen.milk = 780
  s.kitchen.milkUntil = 120
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    point(0.86, 1.48, 0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.15)
    return document.querySelector('#tips').innerText
  })
  console.log(hint)
  assert.match(hint, /空格按签量奶/)
  await p.keyboard.press('Space')
  const sugar = await p.evaluate(() => {
    step(0.07)
    onmousemove({
      movementX: Math.atan2(0.65, 1.6) / 0.002,
      movementY:
        (Math.atan2(1.57 - 1.88, Math.hypot(0.65, 1.6)) -
          Math.atan2(1.57 - 1.48, 1.54 - 0.1)) /
        0.002,
    })
    step(0.07)
    return document.querySelector('#tips').innerText
  })
  console.log(sugar)
  assert.match(sugar, /空格按签补两杯糖/)
  await p.keyboard.press('Space')
  await p.keyboard.press('Space')
  const midway = await p.evaluate(() => {
    onmousemove({ movementX: -90, movementY: 230 })
    step(0.65)
    return read()
  })
  console.log(midway.hands.map((c) => [c.milk, c.sugar, c.dose, c.nextDose]))
  assert.equal(midway.hands[0].dose.field, 'milk')
  assert.equal(midway.hands[1].dose.field, 'sugar')
  assert.equal(midway.syrup.left, 17)
  await p.screenshot({ path: 'paired-dose.jpg', quality: 94 })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(1.6)
    return read()
  })
  assert.deepEqual(
    result.hands.map((c) => [c.milk, c.sugar]),
    [
      [130, 1],
      [130, 2],
    ],
  )
  assert.equal(result.kitchen.milk, 520)
  assert.equal(result.ledger.flows.糖浆, -30)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 1.48, 0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.15)
  })
  assert.match(hint, /Shift\+空格双杯奶糖/)
  await p.keyboard.press('Shift+Space')
  const relay = await p.evaluate(() => {
    onmousemove({ movementX: 110, movementY: 108 })
    step(0.76)
    return read()
  })
  assert.equal(relay.hands[0].dose.field, 'milk')
  assert.equal(relay.hands[1].dose.field, 'sugar')
  await p.screenshot({ path: 'milk-relay.jpg', quality: 94 })
  const relayDone = await p.evaluate(() => {
    step(1.6)
    return read()
  })
  assert.deepEqual(relayDone.hands, result.hands)
  assert.equal(relayDone.kitchen.milk, 520)
  assert.equal(relayDone.syrup.left, 17)
  assert.equal(result.ledger.machineLog.bar.players.actions, 2)
  assert.equal(relayDone.ledger.machineLog.bar.players.actions, 1)
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.06))
  const account = p.locator('#balance')
  const text = await account.innerText()
  assert.match(text, /比逐份点少 4 次/)
  assert.match(text, /糖泵读签头\s*2 \/ 0/)
  await account
    .getByText('奶糖档 · 持杯出料')
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'bar-counter.jpg', quality: 94 })
  await p.keyboard.up('b')
  // One signed cup uses the same Space gesture without asking for a
  // second hand. Save halfway between the two spouts.
  s.slots[1] = s.hands[0]
  s.hands[0] = null
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  const singleHint = await p.evaluate(() => {
    point(0.86, 1.48, 0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.15)
    return document.querySelector('#tips').innerText
  })
  assert.match(singleHint, /空格按签连打奶糖/)
  await p.keyboard.press('Space')
  const moving = await p.evaluate(() => {
    onmousemove({ movementX: 110, movementY: 108 })
    step(0.545)
    return read()
  })
  assert.equal(moving.hands[1].nextDose.slide, true)
  assert.equal(moving.syrup.left, 18)
  await p.screenshot({ path: 'milk-slide.jpg', quality: 94 })
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    step(1.5)
    return read()
  })
  assert.equal(done.hands[1].milk, 130)
  assert.equal(done.hands[1].sugar, 2)
  assert.equal(done.ledger.flows.糖浆, -20)
  assert.equal(done.kitchen.milk, 650)
  assert.equal(done.slots[1].label.n, 3)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
