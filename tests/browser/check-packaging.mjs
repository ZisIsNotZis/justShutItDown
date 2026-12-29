import { earnBooking } from '../../tools/sim/simulate-regular.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  let s = fresh()
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  use('订杯', '打烊')
  async function load() {
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
  }
  async function slip(key) {
    if (key) await p.keyboard.press(key)
    return p.evaluate(() => {
      step(0.1)
      const el = document.querySelector('#balance')
      if (el.scrollWidth > el.clientWidth) throw Error('账目横向溢出')
      return el.innerText
    })
  }
  await load()
  await slip('2')
  assert.match(
    await p.locator('#closingCall').innerText(),
    /包装付了 ¥6.30/,
  )
  for (const key of [null, 't']) {
    const text = await slip(key)
    assert.match(text, /用 0 余 30/)
    assert.match(text, /期末余货\s*¥6.30/)
  }
  use('次日', '收杯', '取杯', '五连杯', 3, 4, '五连杯')
  s.slots[3].tea = s.slots[4].tea = 300
  await load()
  await p.keyboard.down('b')
  await slip()
  const today = await slip('0')
  console.log(today.slice(0, 340))
  assert.match(today, /用 2 余 28/)
  assert.match(today, /耗用合计\s*¥0.42/)
  assert.match(today, /期末余货\s*¥5.88/)
  await p.screenshot({ path: 'packaging.jpg', quality: 94 })
  await p.keyboard.up('b')
  s = fresh()
  s.money = 160
  s.ledger.opening = 16000
  use(
    '装备料屏',
    '货架感应',
    '订小奶',
    '打烊',
    '次日',
    '打烊',
    '次日',
    '打烊',
    '次日',
    '奶架',
  )
  await load()
  const hint = await p.evaluate(() => {
    point(3.33, 1.46, -0.21)
    step(0.35)
    return document.querySelector('#tips').innerText
  })
  console.log(hint)
  assert.match(hint, /收奶柜小盒奶 ×2 今到期 · 约 ¥6.00/)
  await p.evaluate(() => {
    click()
    point(2.5, 1.68, -0.29)
    step(1.1)
  })
  assert.equal(await p.evaluate(() => read().prepPage), 'rack')
  await p.screenshot({ path: 'milk-risk-reader.jpg', quality: 94 })
  await p.evaluate(() => {
    point(-1.52, 0.38, 3.08 - 2.64)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    step(0.4)
  })
  assert.equal(await p.evaluate(() => read().hands[0]?.tool), '奶盒')
  await p.keyboard.down('b')
  await slip()
  const carrying = await slip('0')
  assert.match(carrying, /小盒奶 · 出 0 余 2/)
  assert.match(carrying, /收奶柜小盒奶 ×1 今到期 · 约 ¥3.00/)
  await p.screenshot({ path: 'milk-risk-slip.jpg', quality: 94 })
  await p.keyboard.up('b')
  s = fresh()
  s.money = 160
  s.ledger.opening = 16000
  use('装备料屏', '货架感应', '上架lemon', '收柠檬')
  tick(s, 25)
  use('收柠檬', '洗瓜')
  tick(s, 3)
  use('洗瓜', '柠檬架', '收柠檬', '打烊', '次日')
  await load()
  await p.keyboard.down('b')
  await slip()
  const baskets = await slip('0')
  for (const location of ['前架', '后门'])
    assert.ok(baskets.includes(location + '柠檬 ×4 今到期 · 约 ¥2.00'), baskets)
  await p.locator('#balance').getByText(/前架柠檬/).evaluate(el => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'lemon-risk-slip.jpg', quality: 94 })
  await p.keyboard.up('b')
  s = earnBooking()
  await load()
  await p.keyboard.down('b')
  await slip()
  assert.match(await slip(), /按耗用每人时结余\s*¥12.65/)
  const days = await slip('t')
  assert.match(days, /按耗用每人时结余\s*¥6.13/)
  assert.match(days, /按耗用每杯结余\s*¥3.74/)
  await p.locator('#balance').evaluate((el) => {
    const row = [...el.querySelectorAll('section')].find((r) =>
      r.textContent.includes('原料和包装调整后'),
    )
    row.scrollIntoView({ block: 'center' })
  })
  await p.screenshot({ path: 'booking-ledger.jpg', quality: 94 })
  await p.keyboard.up('b')
  s = fresh()
  use('订奶', '打烊')
  await load()
  await slip('2')
  assert.match(await p.locator('#closingCall').innerText(), /原料买了 ¥10.00/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
