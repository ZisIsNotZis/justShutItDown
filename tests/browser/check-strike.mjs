import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { act } from '../../src/shop.js'
import { runFestival } from '../../tools/sim/simulate-festival.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, runFestival().s)
  await p.reload()
  await enter()
  await p.keyboard.press('Enter')
  const show = async () =>
    p.evaluate(() => {
      onkeydown({ code: 'Tab', preventDefault() {} })
      step(0.05)
      const text = document.querySelector('#receipt').textContent
      onkeyup({ code: 'Tab' })
      step(0.05)
      return text
    })
  await p.evaluate(() => {
    step(0.1)
    point(2.34, 1.68, -0.29)
  })
  assert.match(await show(), /待回复.*撤场班组/)
  await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(3.33, 1.97, -0.21)
    click()
    point(3.33, 1.46, -0.21)
    click()
    point(3.33, 1.8, -0.21)
    click()
  })
  assert.match(await show(), /换糖运费至少 ¥1.00/)
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    click()
    step(2)
    point(3.33, 1.97, -0.21)
    click()
    point(3.33, 1.8, -0.21)
    click()
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.5, 1.68, -0.29)
    step(1)
  })
  const receipt = await show()
  assert.match(receipt, /第55杯 前补糖.*5 个空瓶/)
  assert.match(receipt, /第5队.*81–100 号/)
  await p.screenshot({ path: 'strike-roll.jpg', quality: 94 })
  const { s } = runFestival()
  act(s, '次日', 0)
  act(s, '接校庆', 0)
  const auto = process.argv.includes('--pot-auto')
  const parallel = auto || process.argv.includes('--pot')
  if (parallel) act(s, '计件器', 0)
  if (auto) {
    act(s, '珍珠搅拌器', 0)
    act(s, '珍珠提篮器', 0)
  }
  const closed = runFestival(s, true, 1, false, 'manual', {
    physical: true,
    parallel,
    mixBeforeLift: parallel,
  }).s
  await p.evaluate((state) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, closed)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#closingCall').innerText(), /撤场这 25 袋/)
  const report = p.locator('#balance')
  const mark = report.getByText('撤场班组 · 久等线', { exact: false }).first()
  await mark.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  assert.match(await report.innerText(), /100 杯 · .*秒/)
  if (auto) {
    const bill = await report.innerText()
    assert.match(bill, /手动 0 次 · 自动 84 次/)
    assert.match(bill, /珍珠搅拌器 · 14 锅\s*60 \/ 60/)
    assert.match(bill, /珍珠提篮器 · 14 锅\s*60 \/ 60/)
    assert.match(bill, /¥0.77 \/ 杯/)
    assert.match(bill, /¥0.53 \/ 杯/)
    await report
      .getByText('珍珠提篮器 · 14 锅')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  } else if (parallel) {
    assert.match(await report.innerText(), /手动 84 次 · 自动 0 次/)
    assert.match(await report.innerText(), /截至实收 100 杯/)
    const last = report.getByText('截至实收 52 杯', { exact: false }).first()
    await last.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  }
  await p.screenshot({
    path: auto
      ? 'strike-pot-auto.jpg'
      : parallel
        ? 'strike-pot.jpg'
        : 'strike-splits.jpg',
    quality: 94,
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
