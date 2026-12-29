import { twoRosters } from '../../tools/roster-fixture.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { act, tick, fresh } from '../../src/shop.js'
import { five } from '../../tools/sim/simulate-motion.mjs'
import { recordRoster } from '../../src/roster.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const { s } = financed(false)
act(s, '次日', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  for (const [x, y, text] of [
    [1.4, 0.69, '提前备冰'],
    [-4.01, 0.749, '收瓜'],
  ]) {
    const tip = await p.evaluate(
      ([x, y]) => {
        point(x, y, 0.607)
        step(0.05)
        return document.querySelector('#tips').innerText
      },
      [x, y],
    )
    console.log(tip)
    assert.ok(tip.includes('右键照第 6 天分工') && tip.includes(text))
    if (x > 0) await p.screenshot({ path: 'rehire.jpg', quality: 94 })
    if (x > 0) {
      const policy = await p.evaluate(() => {
        onkeydown({ code: 'ShiftLeft' })
        click()
        onkeyup({ code: 'ShiftLeft' })
        return read()
      })
      assert.ok(policy.protectCases && !policy.staff)
    }
    await p.evaluate(() => click(2))
  }
  await p.reload()
  await enter()
  const next = await p.evaluate(() => read())
  assert.ok(next.staff.forecastIce && next.prepper.receive)
  assert.equal(next.ledger.flows.工资, -4800)
  await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    step(0.05)
    click()
  })
  await p.keyboard.down('b')
  const slip = p.locator('#balance')
  await p.evaluate(() => step(0.1))
  assert.match(await slip.innerText(), /收班分工[\s\S]*提前备冰[\s\S]*收瓜/)
  assert.doesNotMatch(await slip.innerText(), /已暂停|已停接/)
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  assert.match(await slip.innerText(), /本班分工[\s\S]*提前备冰[\s\S]*收瓜/)

  assert.match(await slip.innerText(), /阿满 · 已暂停[\s\S]*小禾 · 在岗/)
  await slip.getByText(/阿满 · 已暂停/).scrollIntoViewIfNeeded()
  await p.screenshot({ path: 'duty-live.jpg', quality: 94 })
  assert.ok(next.protectCases)
  assert.match(await slip.innerText(), /杯袋、奶和干珠代订可用/)
  await p.keyboard.up('b')
  twoRosters(s)
  await reloadShop(p, s)
  await enter()
  const tipFor = async (x, y, delta = 0) =>
    p.evaluate(
      ([x, y, delta]) => {
        point(x, y, 0.607)
        if (delta) dispatchEvent(new WheelEvent('wheel', { deltaY: delta }))
        step(0.1)
        return document.querySelector('#tips').innerText
      },
      [x, y, delta],
    )
  assert.match(await tipFor(1.4, 0.69), /第 7 天分工.*装袋/)
  assert.match(
    await tipFor(1.4, 0.69, 100),
    /第 6 天分工.*提前备冰[\s\S]*直交 100/,
  )
  await p.screenshot({ path: 'roster-choice.jpg', quality: 94 })
  assert.match(await tipFor(-4.01, 0.749), /第 7 天分工.*管茶/)
  assert.match(
    await tipFor(-4.01, 0.749, -100),
    /第 6 天分工.*收瓜[\s\S]*上板 20/,
  )
  assert.equal(await p.evaluate(() => read().money), s.money)
  await p.evaluate(() => click(2))
  assert.match(await tipFor(1.4, 0.69), /第 6 天分工.*提前备冰/)
  await p.evaluate(() => click(2))
  await p.reload()
  await enter()
  const restored = await p.evaluate(() => read())
  assert.equal(restored.ledger.flows.工资, -4800)
  assert.equal(restored.staff.hiredFrom, 6)
  assert.equal(restored.prepper.hiredFrom, 6)
  assert.ok(restored.staff.forecastIce && restored.prepper.receive)
  assert.ok(!restored.staff.bagging && !restored.prepper.teaDuty)
  // Seed a fresh morning with a receipt from a five-cup route. Only
  // the roster is carried across here, not a full closing simulation.
  const shift = five()
  act(shift, '请店员', 0)
  tick(shift, 40)
  act(shift, '接杯区域', 0)
  recordRoster(shift)
  const morning = fresh()
  morning.day = 2
  morning.history = [{...shift.ledger,day:1,staffCups:5}]
  await reloadShop(p, morning)
  await enter()
  assert.match(await tipFor(1.4, 0.69), /左排单杯[\s\S]*直交 0/)
  assert.match(await tipFor(1.4, 0.69, 100), /途中.*右排单杯[\s\S]*直交 5/)
  await p.screenshot({ path: 'roster-midshift.jpg', quality: 94 })
  await p.evaluate(() => click(2))
  await p.reload()
  await enter()
  const hired = await p.evaluate(() => read().staff)
  assert.ok(hired.fromOutput && hired.assignment === 0 && !hired.outputs)
  const evening = fresh()
  evening.money = 100
  act(evening, '请备料员', 0)
  act(evening, '店员清皮', 0)
  evening.phase = 'service'
  evening.book.accepting = false
  evening.clean.bench = 6
  evening.clean.floorTea = 1575
  tick(evening, 90)
  act(evening, '店员清皮', 0)
  act(evening, '打烊', 0)
  act(evening, '次日', 0)
  assert.equal(evening.day, 2)
  await reloadShop(p, evening)
  await enter()
  assert.match(await tipFor(-4.01, 0.749, 100), /途中.*收班清洁[\s\S]*擦台 6 次 · 拖地 1575 毫升/)
  await p.screenshot({ path: 'roster-clean.jpg', quality: 94 })
  await p.evaluate(() => click(2))
  const helper = await p.evaluate(() => read().prepper)
  assert.ok(helper.autoClean && helper.fromOutput && !helper.outputs)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
