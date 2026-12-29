import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = previousShift()
for (const id of ['次日', '装备料屏', '接单开关']) act(s, id, 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const prep = previousShift()
  for (const id of ['次日', '装备料屏', '烧水机']) act(prep, id, 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, prep)
  await p.reload()
  await enter()
  const hint = async () => {
    await p.evaluate(() => step(0.03))
    return p.locator('#coach').innerText()
  }
  assert.match(await hint(), /预订缺 2600 ml/)
  await p.keyboard.press('j')
  assert.doesNotMatch(await hint(), /预订[要缺]/)
  await p.keyboard.press('j')
  assert.match(await hint(), /预订缺 2600 ml/)
  assert.equal(await p.evaluate(() => read().money), prep.money)
  const buy = (x, y, z) =>
    p.evaluate(
      ([x, y, z]) => {
        point(x, y, 3.08 - z)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.03)
        click()
        onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
        step(0.03)
        return read()
      },
      [x, y, z],
    )
  const milk = await buy(0.205, 0.69, 2.77)
  assert.equal(milk.money, prep.money - 10)
  assert.ok(milk.dairy.eta > 23)
  assert.match(await hint(), /预订要 8 勺/)
  const pearl = await buy(2.25, 0.44, 2.78)
  assert.equal(pearl.money, prep.money - 15)
  assert.ok(pearl.dry.eta > 17)
  assert.doesNotMatch(await hint(), /预订[要缺]/)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const current = await p.evaluate(() => {
    point(2.905, 1.273, 0.302)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    return read()
  })
  assert.equal(current.book.secondsPerCup, 10)
  await p.evaluate(() => {
    onkeydown({ code: 'ControlLeft' })
    click()
    click()
    click()
    click(2)
    onkeyup({ code: 'ControlLeft' })
    read()
  })
  await p.reload()
  await enter()
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.05))
  const text = await p.locator('#receipt').innerText()
  assert.match(text, /保口碑/)
  assert.match(text, /整队留 60 秒机动/)
  console.log(text.slice(0, 420))
  assert.match(text, /最紧 #95.*36 杯/)
  assert.match(text, /每杯留 10 秒/)
  await p.screenshot({ path: 'deadline-margin.jpg', quality: 94 })
  await p.keyboard.up('Tab')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
