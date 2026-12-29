import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(8000)
  const s = fresh()
  prepareFive(s)
  s.tea = 3000
  s.teaDate = 360
  act(s, '接单开关', 0)
  tick(s, 1)
  for (const id of ['取杯', '标签机', '加瓜', ...Array(4).fill('暴锤'), 1])
    act(s, id, 0)
  await reloadShop(p, s, 'on-1')
  await enter()
  await p.evaluate(() => point(0, 1.407, 0.314))
  const run = (time) => p.evaluate((t) => {
    step(t)
    return read()
  }, time)
  await p.keyboard.down('Space')
  const flowing = await run(3.5)
  assert.equal(flowing.tapGrip?.seat, 0, await p.locator('#tips').innerText())
  assert.match(await p.locator('#coach').innerText(), /松开空格/)
  await p.screenshot({ path: 'tap-hold.jpg', quality: 94 })
  await p.keyboard.up('Space')
  const partial = await run(0.4)
  assert.equal(partial.open, false)
  assert.ok(Math.abs(partial.slots[1].tea - 280) < 0.01)
  await p.keyboard.down('Shift')
  await p.keyboard.down('Space')
  await p.keyboard.up('Shift')
  assert.ok((await run(0.8)).trickle)
  assert.match(await p.locator('#coach').innerText(), /现在松开空格/)
  await p.keyboard.up('Space')
  const done = await run(0.5)
  assert.equal(done.open, false)
  assert.ok(Math.abs(done.slots[1].tea - 299.2) < 0.01)
  assert.ok(Math.abs(done.slots[1].tea + done.tea - 3000) < 0.01)
  await p.keyboard.down('Space')
  assert.ok((await run(0.05)).open)
  await p.keyboard.press('ShiftRight')
  const slow = await run(0.5)
  assert.ok(slow.trickle && slow.open)
  assert.ok(Math.abs(slow.slots[1].tea - 315.2) < 0.01)
  await p.evaluate(() => onmousemove({ movementX: Math.PI / 0.002, movementY: 0 }))
  assert.equal((await run(0.2)).open, false)
  await p.keyboard.up('Space')
  await p.evaluate(() => { onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 }); step(0.05) })
  await p.keyboard.down('Space')
  assert.ok((await run(0.05)).open)
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#practicePanel:visible')
  await p.keyboard.up('Space')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).open), false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
