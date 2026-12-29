import { reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
export async function checkMilk(p, enter, double = false) {
  const milkOrder = fresh()
  milkOrder.book.locals = double ? 6 : 4
  act(milkOrder, '接单开关', 0)
  tick(milkOrder, 26.5)
  act(milkOrder, '接单开关', 0)
  await reloadShop(p, milkOrder)
  await enter()
  const boiled = await p.evaluate(() => {
    function turn() {
      onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
      step(0.01)
    }
    function rear(x, y = 1.07, z = 2.864) {
      point(x, y, 3.08 - z)
      turn()
    }
    Object.assign(window, { rear, turn })
    point(-0.525, 1.678, -0.135)
    click()
    step(10)
    point(0.625, 1.43, 0.052)
    click()
    point(0, 1.58)
    click()
    rear(1.62)
    onmousedown({ button: 0 })
    step(1.1)
    onmouseup()
    turn()
    rear(0.86)
    click()
    return read()
  })
  assert.equal(boiled.kitchen.pot.stirs, 3, JSON.stringify(boiled.kitchen))
  assert.equal(boiled.kitchen.milk, 780)
  if (!double) await p.screenshot({ path: 'milk-bar.jpg' })
  const prepared = await p.evaluate((double) => {
    turn()
    point(-1.78, 1.1)
    click(2)
    point(-2.7, 1.56, 0.594)
    click(2)
    point(0, 0.94)
    click(2)
    step(5)
    point(0, 1.58)
    click()
    point(0, 1.41)
    click()
    step(double ? 2.24 : 2.74)
    click()
    point(0, 1.06)
    click(2)
    rear(0.86)
    click(2)
    turn()
    rear(0.21)
    click(2)
    if (!double) click(2)
    finishDose(1)
    turn()
    rear(1.62)
    step(6)
    click()
    step(0.62)
    return read()
  }, double)
  assert.equal(prepared.kitchen.pot.stage, 'straining')
  if (!double) await p.screenshot({ path: 'pearls-straining.jpg', quality: 93 })
  const mixed = await p.evaluate((double) => {
    step(1.23)
    onmousedown({ button: 0 })
    step(0.48)
    onmouseup()
    click(2)
    if (double) click(2)
    turn()
    if (double) {
      point(1.1, 1.1)
      click(2)
    }
    point(1.72, 1.1)
    click(2)
    onkeydown({ code: 'KeyE' })
    step(1.3)
    onkeyup({ code: 'KeyE' })
    return read()
  }, double)
  assert.equal(mixed.hands[1].label.drink, 'boba')
  assert.equal(
    mixed.hands[1].pearls,
    double ? 2 : 1,
    JSON.stringify(mixed.kitchen),
  )
  assert.equal(mixed.hands[1].shakes, 4, JSON.stringify(mixed.hands))
  assert.equal(mixed.kitchen.pot.left, double ? 4 : 5)
  assert.equal(!!mixed.hands[1].label.extraPearls, double)
  await p.screenshot({ path: double ? 'double-boba.jpg' : 'milk-cup.jpg' })
  const refused = await p.evaluate(() => {
    point(3.58, 1.46, -0.495)
    click(2)
    return read()
  })
  assert.match(await p.locator('#tips').textContent(), /排头是 #1/)
  assert.equal(refused.served, 0)
  assert.equal(refused.hands[1].label.id, 2)
  assert.equal(refused.book.trust, 0)
  if (!double) await p.screenshot({ path: 'window.jpg' })
  const sold = await p.evaluate(() => {
    point(2.34, 1.1)
    click(2)
    return read()
  })
  assert.equal(
    sold.ledger.flows.售茶,
    double ? 1100 : 1000,
    JSON.stringify(sold.hands),
  )
  console.log(
    '珍珠鲜奶茶：开锅、搅拌、焖制、提篮沥水、拌糖、加奶加糖、摇匀、交付通过',
  )
}
