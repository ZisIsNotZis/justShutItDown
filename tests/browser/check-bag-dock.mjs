import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const relay = process.argv.includes('--relay')
  const auto = relay || process.argv.includes('--auto')
  const state = auto
    ? festivalMorning()
    : { ...fresh(), opener: { left: 0, used: 0 } }
  if (auto) {
    for (const id of ['撑袋架', '请店员', '接单开关', '接单开关'])
      act(state, id, 0)
    act(state, '撑袋架', 1)
    if (relay) act(state, '整摞袋', 0)
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, state)
  await p.reload()
  await enter()
  let order = await p.evaluate((auto) => {
    point(-1.52, 1.76, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    onkeydown({ code: 'ShiftLeft' })
    click(auto ? 2 : 0)
    onkeyup({ code: 'ShiftLeft' })
    if (auto) {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(3.745, 0.194, 0.645)
    }
    step(auto ? 32 : 18.5)
    return read()
  }, auto)
  console.log(order.bagDock, await p.locator('#tips').innerText())
  if (auto) {
    if (order.staff.task === '借过一下！') {
      assert.equal(order.staff.target, '撑袋架')
      assert.match(await p.locator('#tips').innerText(), /阿满正送来预付袋/)
      assert.match(await p.locator('#tips').innerText(), /预付袋送到撑袋架/)
      order = await p.evaluate(() => {
        point(2.25, 0.5)
        step(4)
        point(3.745, 0.194, 0.645)
        step(0.1)
        return read()
      })
    }
    console.log(order.opener, order.staff.task, order.ledger.flows.打包袋)
    assert.ok(order.opener.autoBuy)
    assert.equal(order.bagDock.left, 10)
    assert.equal(order.opener.paid, 10)
    assert.equal(order.ledger.flows.打包袋, -300)
    if (relay) {
      assert.equal(order.hands[0].count, 10)
      assert.equal(order.bagStock.left, 10)
      const tips = await p.locator('#tips').innerText()
      assert.match(tips, /架已满.*出餐口/)
      assert.doesNotMatch(tips, /装入取餐台/)
    }
    await p.screenshot({
      path: relay ? 'bag-team.jpg' : 'bag-duty.jpg',
      quality: 92,
    })
  } else {
    assert.equal(order.bagDock.left, 20)
    const take = await p.evaluate(() => {
      click()
      step(0.45)
      return read()
    })
    assert.equal(take.hands[0]?.paid, true)
    await p.screenshot({ path: 'bag-dock.jpg', quality: 94 })
    const end = await p.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(3.745, 0.194, 0.645)
      click()
      step(0.4)
      return read()
    })
    console.log(end.opener, end.money)
    assert.equal(end.opener.paid, 10)
    assert.equal(end.money, 27)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
