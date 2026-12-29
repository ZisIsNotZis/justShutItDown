import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { spillPhoto } from '../../tools/rescue-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const sugar = process.argv.includes('--sugar')
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, spillPhoto(sugar))
  await p.reload()
  await enter()
  const hint = () => p.locator('#tips').innerText()
  await p.evaluate(() => {
    point(-2.7, 1.814, 0.56)
    step(1)
  })
  if (sugar) assert.match(await hint(), /糖量不对/)
  assert.match(await hint(), /滚轮翻到 #3-3/)
  await p.evaluate(() => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    step(0.1)
  })
  assert.match(await hint(), /Shift \+ 右键 单撕 #3-3/)
  await p.screenshot({
    path: sugar ? 'extra-sugar.jpg' : 'rescue.jpg',
    quality: 91,
  })
  const mid = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    point(-2.7, 1.56, 0.594)
    step(1.6)
    return read()
  })
  assert.equal(mid.hands[1].count, 1)
  assert.deepEqual(
    mid.printer.roll.map((l) => l.n),
    [2, 4, 5],
  )
  assert.match(await hint(), /左键换签，右键退签/)
  const result = await p.evaluate(() => {
    click()
    onkeydown({ code: 'KeyQ' })
    step(1)
    onkeyup({ code: 'KeyQ' })
    return read()
  })
  assert.equal(result.hands[0].label.n, 3)
  assert.equal(result.hands[0].shakes, 4)
  assert.equal(result.hands[1].strip[0].n, 1)
  assert.deepEqual(errors, [])
  console.log('已取三号签，四号仍在机内，一号留在右手')
} finally {
  await browser.close()
}
