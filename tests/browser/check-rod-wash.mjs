import { openShop } from './browser-fixture.mjs'
import { act, fresh } from '../../src/shop.js'
import { soilRod } from '../../src/hygiene.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  for (const local of [false, true]) {
    const s = fresh()
    soilRod(s)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    const route = await p.evaluate((local) => {
      point(-1.1, 1.22, 0)
      const xs = [read().stance.x]
      if (local) {
        point(-0.96, 0.69, 0.634)
        click()
      } else {
        point(-0.92, 1.44, 0.045)
        click()
        point(2.94, 1.066, 0.27)
      }
      xs.push(read().stance.x)
      click()
      step(0.2)
      const mid = read()
      return {
        xs,
        hand: mid.hands[0],
        cycle: mid.clean.cycle,
        installed: !!mid.rodWasher,
        local: !!mid.clean.localRod,
      }
    }, local)
    console.log(route)
    await p.screenshot({ path: local ? 'dock-local.jpg' : 'dock-main.jpg' })
    assert.ok(route.cycle > 1)
    assert.equal(route.local, local)
    assert.equal(route.installed, local)
    assert.equal(route.hand, null)
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      point(-1.1, 1.22, 0)
      step(2.5)
      return read()
    })
    assert.equal(end.clean.rod, false)
    assert.equal(end.clean.bench, 1)
    assert.equal(end.clean.cycle, 0)
    assert.equal(!!end.rodWasher, local)
    const distance =
      Math.abs(route.xs[0] - route.xs[1]) + Math.abs(route.xs[1] - end.stance.x)
    console.log(distance)
    assert.ok(local ? distance < 0.4 : distance > 7.9)
  }
  const contact = fresh()
  contact.melon = 2
  contact.fruitDates = [8, 120]
  act(contact, '装洗棒座', 0)
  for (const h of [0, 1]) {
    act(contact, '取杯', h)
    act(contact, '加瓜', h)
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, contact)
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(-1.1, 1.22, 0)
    click()
    step(1)
    return [read().clean.rodUntil, document.body.innerText]
  })
  console.log(first)
  assert.equal(first[0], 8)
  assert.match(first[1], /棒上残留还剩/)
  await p.screenshot({ path: 'rod-contact.jpg' })
  await p.reload()
  await enter()
  const blocked = await p.evaluate(() => {
    point(-1.1, 1.22, 0)
    step(8)
    click(2)
    return [read().hands[1].hits, document.body.innerText]
  })
  assert.equal(blocked[0], 0)
  assert.match(blocked[1], /残留到期/)
  // Repeat with the idle sensor armed, using the same fruit dates.
  act(contact, 8, 1)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, contact)
  await p.reload()
  await enter()
  const armed = await p.evaluate(() => {
    point(-0.96, 0.55, 0.634)
    click(2)
    step(0.2)
    return read().autoRod
  })
  assert.ok(armed)
  await p.evaluate(() => {
    point(-1.1, 1.22, 0)
    click()
    step(3.6)
  })
  assert.ok(await p.evaluate(() => read().clean.localRod))
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(-0.96, 0.69, 0.634)
    step(Math.max(0, read().clean.cycle - 0.8))
  })
  assert.match(await p.locator('#tips').innerText(), /消毒中/)
  await p.screenshot({ path: 'rod-auto.jpg', quality: 94 })
  await p.evaluate(() => step(1.3))
  assert.equal(await p.evaluate(() => read().clean.rod), false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
