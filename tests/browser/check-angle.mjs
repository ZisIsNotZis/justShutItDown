import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const offset of [0, 0.19]) {
    const s = fresh()
    s.day = 2
    s.book.off.lemon = false
    s.stance = {
      x: -2.1052270236577457,
      z: 1.227966259758996,
      yaw: -239.64524523370082 + offset,
      pitch: 0.05315391041708063,
    }
    await p.evaluate((s) => {
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'continuous'
      document.exitPointerLock()
    }, s)
    await p.reload()
    await enter()
    const report = await p.evaluate(() => {
      step(0.15)
      const prompt = () => document.querySelector('#coach strong').textContent
      const before = prompt()
      const marker = document.querySelector('#marker')
      const top = marker.style.top
      onkeydown({ code: 'KeyT' })
      onkeyup({ code: 'KeyT' })
      step(0.35)
      const after = prompt()
      const aligned = marker.hidden
      const untouched = !read().boiler.on
      click()
      step(0.15)
      const state = read()
      return {
        before,
        top,
        after,
        aligned,
        untouched,
        on: state.boiler.on,
        pose: state.stance,
      }
    })
    console.log(report)
    assert.match(report.before, /烧水机/)
    if (!offset) assert.ok(parseFloat(report.top) > 52, '目标框应避开被挡的开关')
    assert.doesNotMatch(report.before, /退半步/)
    assert.ok(report.aligned && report.untouched && report.on)
    assert.equal(report.pose.x, s.stance.x)
    assert.equal(report.pose.z, s.stance.z)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
