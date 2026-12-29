import { fresh, act, tick } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'
import { serveFoam } from '../../tools/sim/simulate-foam.mjs'
import { followGuide } from './follow-guide.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = fresh()
for (const key of Object.keys(menu)) if (key !== 'foam') act(s, '下架' + key, 0)
act(s, '接单开关', 0)
while (!s.book.queue.length && s.time < 500)
  tick(s, Math.max(0.1, s.book.next - s.time))
act(s, '接单开关', 0)
serveFoam(s, s.book.queue[0])
assert.equal(s.served, 1)
assert.equal(s.clean.tip, 'dirty')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  await p.keyboard.press('c')
  const trail = await followGuide(p, true, false, 320)
  console.log(trail.slice(-20))
  const closed = await p.evaluate(() => read())
  assert.equal(closed.phase, 'closed')
  assert.equal(closed.clean.tip, 'ready')
  await p.keyboard.press('Enter')
  await p.evaluate(() => {
    step(0.1)
    read()
  })
  await p.reload()
  await enter()
  const morning = await p.evaluate(() => {
    point(2.94, 0.84, 0.66)
    step(0.32)
    return read()
  })
  assert.equal(morning.day, 2)
  assert.equal(morning.clean.tip, 'ready')
  await p.screenshot({ path: 'sugar-tip.jpg', quality: 94 })
  const o = await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    for (let i = 0; i < 60 && !read().book.queue.length; i++) step(1)
    click()
    return read().book.queue[0]
  })
  assert.equal(o?.drink, 'foam')
  await p.keyboard.press('h')
  const path = await followGuide(p, false, true, 480, o.id)
  console.log(path.filter((l) => l.includes('糖嘴')))
  const end = await p.evaluate(() => read())
  assert.ok(path.some((l) => l.includes('装回净糖嘴')))
  assert.equal(end.served, 1)
  assert.equal(end.clean.tip, 'dirty')
  assert.equal(end.syrup.left, s.syrup.left - 1)
  assert.equal(end.ledger.flows.售茶, 600)
  assert.deepEqual(errors, [])
  console.log({
    day: end.day,
    time: end.time,
    served: end.served,
    left: end.syrup.left,
  })
} finally {
  await browser.close()
}
