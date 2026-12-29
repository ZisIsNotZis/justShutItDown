import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { pressureRun } from '../../tools/sim/simulate-delivery-window.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let save, recent
pressureRun(previousShift(), -2, 0, (s, d) => {
  save = structuredClone(s)
  recent = d.recent
})
assert.ok(save && recent != null)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.alternateCups = 'off'
  }, save)
  await p.reload()
  await enter()
  const receipt = p.locator('#receipt')
  await p.evaluate(() => step(0.04))
  assert.match(await receipt.innerText(), /已无余量/)
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.05))
  const text = await receipt.innerText()
  console.log(text.slice(0, 180))
  assert.ok(text.includes('近 60 秒实交 ' + recent + ' 杯'))
  assert.match(text, /最紧 #95/)
  await p.screenshot({ path: 'delivery-window.jpg', quality: 93 })
  assert.match(text, /Shift[+]N 开双手接力/)
  await p.keyboard.press('Shift+n')
  await p.evaluate(() => step(0.03))
  assert.match(await receipt.innerText(), /双手接力已开/)
  const shifted = await receipt.evaluate((el) => {
    const strip = el.querySelector('.pace')
    const before = strip.getBoundingClientRect().top
    el.scrollTop = 100
    return before - strip.getBoundingClientRect().top
  })
  assert.ok(shifted > 50)
  await p.keyboard.up('Tab')
  await p.setViewportSize({ width: 640, height: 360 })
  await p.evaluate(() => step(0.04))
  const box = await receipt.boundingBox()
  assert.ok(box.x >= 0 && box.y + box.height < 180)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
