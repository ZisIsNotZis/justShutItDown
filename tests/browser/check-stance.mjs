import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const start = await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    unpackBoiler()
    click()
    point(-3.82, 1.02, 3.08 - 2.98)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(0.12)
    return read()
  })
  assert.equal(start.hands[0]?.tool, '瓜箱')
  assert.ok(start.boiler.on)
  assert.ok(Math.abs(start.stance.yaw + Math.PI) < 1e-8)
  await p.reload()
  await p.waitForSelector('#resume')
  console.log(await p.locator('#status').textContent())
  assert.match(await p.locator('#status').textContent(), /双手抱着瓜箱.*瓜筐/)
  await p.evaluate(() => advance(performance.now()))
  await p.screenshot({ path: 'stance-back.jpg', quality: 92 })
  await enter()
  const resumed = await p.evaluate(() => read())
  assert.deepEqual(resumed.stance, start.stance)
  assert.deepEqual(resumed.hands, start.hands)
  await p.screenshot({ path: 'stance-crate.jpg', quality: 92 })
  const unloaded = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(1.6)
    point(-4.03, 1.06, 0.37)
    click()
    step(0.1)
    return read()
  })
  assert.equal(unloaded.supply.stock, 2)
  assert.deepEqual(unloaded.hands, [null, null])
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    const pose = read().stance
    click()
    return [pose, read().hands[0]?.tool]
  })
  assert.deepEqual(after, [unloaded.stance, '整瓜'])
  assert.deepEqual(errors, [])
  console.log('后门抱箱读档、转身拆箱、原地读档点击取瓜通过')
} finally {
  await browser.close()
}
