import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const shop = prepared()
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, shop)
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(0.69, 0.35, 0.625)
    click()
    return read()
  })
  console.log('购买', after.ledger.flows, await p.locator('#tips').innerText())
  assert.equal(after.counterInstalled, true)
  assert.equal(after.ledger.flows.设备, shop.ledger.flows.设备 - 1800)
  await followGuide(p, false, true)
  const log = await p.evaluate(() => read().ledger.machineLog)
  assert.deepEqual(log.rows.搅拌机, { touched: 1, sold: 1 })
  await p.reload()
  await enter()
  const slip = p.locator('#balance')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.05))
  console.log(await slip.innerText())
  assert.match(await slip.innerText(), /手阀实交 1 杯\s*多接 0 ml · 少接 0 ml/)
  assert.match(
    await slip.innerText(),
    /自动设备 · 参与交付\s*1 杯[\s\S]*搅拌机\s*1 \/ 1/,
  )
  await slip
    .getByText('加工份数', { exact: false })
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'machine-log.jpg', quality: 94 })
  await p.keyboard.up('b')
  await p.keyboard.press('c')
  await followGuide(p, true)
  assert.match(await slip.innerText(), /搅拌机\s*1 \/ 1/)
  await p.keyboard.press('t')
  await p.evaluate(() => step(0.05))
  assert.match(await slip.innerText(), /七日对账[\s\S]*搅拌机 · 1天\s*1 \/ 1/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
