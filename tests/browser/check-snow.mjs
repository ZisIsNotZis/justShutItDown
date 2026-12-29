import { snowOrder } from '../../tools/sim/simulate-snow.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const double = process.argv.includes('--double')
const pearl = double || process.argv.includes('--pearl')
const prefix = double ? 'double-snow' : pearl ? 'pearl-snow' : 'snow'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (err) => console.log(err.stack))
  await reloadShop(p, snowOrder(pearl, double))
  await enter()
  const size = await p.evaluate(() => {
    onkeydown({ code: 'KeyR' })
    step(0.1)
    const card = document.querySelector('#recipes')
    return [card.clientHeight, card.scrollHeight]
  })
  console.log('配方高度', size)
  if (!pearl) await p.screenshot({ path: 'snow-recipe.jpg' })
  assert.equal(size[0], size[1])
  const viewport = p.viewportSize()
  await p.setViewportSize({ width: 640, height: 320 })
  await p.mouse.wheel(0, 1200)
  await p.waitForFunction(
    () => {
      const card = document.querySelector('#recipes')
      return (
        card.scrollTop > 0 &&
        card.scrollTop + card.clientHeight >= card.scrollHeight - 1
      )
    },
    null,
    { polling: 50, timeout: 4000 },
  )
  await p.setViewportSize(viewport)
  const a = await p.evaluate(
    ([pearl, double]) => {
      onkeyup({ code: 'KeyR' })
      function turn() {
        onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
        step(0.01)
      }
      function rear(x) {
        point(x, 1.07, 3.08 - 2.864)
        turn()
      }
      if (pearl) {
        point(-0.465, 2.388, 3.08 - 3.24)
        turn()
        click()
        if (!read().book.off.pearlSnow) throw Error('新品价牌没点到')
        click()
        turn()
      }
      point(-0.525, 1.678, -0.135)
      click()
      if (pearl) {
        step(4.1)
        rear(1.62)
        click()
        for (let i = 0; i < 3; i++) {
          step(0.29)
          click()
        }
        turn()
      }
      step(6.2)
      point(0.625, 1.43, 0.052)
      click()
      point(0, 1.58)
      click()
      rear(0.86)
      click()
      turn()
      if (pearl) {
        rear(1.62)
        step(10)
        click()
        step(1.9)
        click()
        step(0.3)
        click()
        turn()
      }
      point(-1.78, 1.1)
      click()
      click(2)
      point(-2.7, 1.56, 0.594)
      click(2)
      rear(0.86)
      click(2)
      turn()
      rear(0.21)
      click(2)
      click(2)
      finishDose(1)
      turn()
      if (pearl) {
        rear(1.62)
        click(2)
        if (read().hands[1]?.pearls !== 1)
          throw Error(JSON.stringify(read().kitchen.pot))
        if (double) click(2)
        turn()
      }
      point(1.1, 1.1)
      click(2)
      point(0.36, 0.94)
      click(2)
      point(0, 0.94)
      click()
      step(4)
      point(0, 1.58)
      click()
      point(0, 1.41)
      click()
      step(double ? 2.24 : 2.74)
      click()
      point(0, 1.06)
      click()
      point(0.36, 1.06)
      onkeydown({ code: 'KeyQ' })
      step(1.13)
      onkeyup({ code: 'KeyQ' })
      return read()
    },
    [pearl, double],
  )
  console.log('刷新前茶量', a.slots[2].topTea)
  assert.ok(Math.abs(a.slots[2].topTea - 113) < 1e-4)
  if (!pearl) await p.screenshot({ path: 'snow-pour.jpg' })
  await p.reload()
  await enter()
  const b = await p.evaluate(() => {
    point(0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(1.2)
    onkeyup({ code: 'KeyQ' })
    step(0.2)
    click(2)
    point(1.72, 1.1)
    click(2)
    point(2.34, 1.1)
    step(1.7)
    return read()
  })
  assert.ok(Math.abs(b.hands[1].topTea - (double ? 180 : 220)) < 1e-4)
  await p.screenshot({ path: prefix + '.jpg', quality: 94 })
  const end = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(end.served, 1)
  assert.equal(end.ledger.flows.售茶, double ? 1200 : pearl ? 1100 : 1000)
  assert.deepEqual(errors, [])
  console.log('雪线交付', end.served, end.money)
} finally {
  await browser.close()
}
