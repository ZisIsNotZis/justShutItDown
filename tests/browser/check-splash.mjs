import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const flying = process.argv.includes('--ice')
  const s = fresh()
  s.slots[7] = { ...cup(), fruit: true, tea: 400, until: 250 }
  if (flying) Object.assign(s.slots[7], {tea: 210, ice: 3, iceAt: [-20,-10,0]})
  act(s, '捣棒', 0)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(-0.76, 1.11, 0.42)
    step(0.12)
  })
  assert.match(await p.locator('#tips').innerText(), flying ? /飞出一份冰/ : /会溅出约 50/)
  const a = await p.evaluate(() => {
    click()
    step(0.15)
    return read()
  })
  assert.equal(a.slots[7].tea, flying ? 210 : 350)
  if (flying) assert.equal(a.slots[7].ice, 2)
  await p.screenshot({ path: flying ? 'flying-ice.jpg' : 'splash.jpg', quality: 92 })
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(-0.76, 1.11, 0.42)
    step(0.65)
    click(2)
    return read()
  })
  assert.equal(b.hands[1].tea, flying ? 210 : 350)
  assert.equal(b.clean.splashes[7].ml, flying ? 0 : 50)
  if (flying) {
    await p.evaluate(() => { point(-.76, .94, .42); step(.2) })
    await p.screenshot({path: 'loose-ice.jpg', quality:94})
    await p.evaluate(() => step(120))
    await p.screenshot({path: 'ice-pool.jpg', quality:94, timeout:180000})
  }
  await p.evaluate(() => {
    point(2.94, 1.08, 0.256)
    click()
    point(2.94, 0.6, 0.67)
    click()
    point(-0.76, 0.94, 0.42)
    step(0.2)
  })
  if (!flying) await p.screenshot({ path: 'splash-down.jpg', quality: 92 })
  const c = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(c.clean.splashes[7], undefined)
  assert.equal(c.ledger.spilled, flying ? 0 : 50)
  if (flying) assert.equal(c.ledger.wasteIce, 1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
