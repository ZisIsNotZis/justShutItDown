import { openShop } from './browser-fixture.mjs'
import { earnLemon } from '../../tools/sim/simulate-lemon.mjs'
import { classOrder } from '../../tools/sim/simulate-sports.mjs'
import { act } from '../../src/shop.js'
import { prepReport } from '../../src/prep-screen.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const van = process.argv.includes('--van')
  const lemon = process.argv.includes('--lemon')
  const s = lemon ? earnLemon(5) : classOrder()
  if (!lemon) {
    s.book.office = { qty: 100, take: 100 }
    if (van) {
      s.book.office.catering = true
      s.book.secondsPerCup = 12
    }
    s.dairy.shelf.push({ through: s.day })
    for (const id of ['上架melon', '订三箱', '订奶']) act(s, id, 0)
  }
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const a = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(3.33, 1.46, -0.21)
    click()
    point(3.33, 1.8, -0.21)
    click()
    point(2.5, 1.68, -0.29)
    step(0.3)
    return read()
  })
  assert.equal(a.prepPage, 'shortage')
  assert.deepEqual(
    prepReport(a).rows.map((x) => x.packs),
    lemon ? [0, 1, 0, 0, 1] : [2, 1, 7, 2],
  )
  await p.screenshot({
    path: lemon ? 'lemon-shortage.jpg' : 'shortage.jpg',
    quality: 94,
  })
  const slip = await p.evaluate(() => {
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
    return document.querySelector('#receipt').textContent
  })
  assert.match(slip, /开工后预计[差余] ¥/)
  assert.match(slip, /寄售 · 奶 ¥.*瓜 ¥.*干珠 ¥/)
  if (lemon) {
    assert.match(slip, /柠檬 1 筐 ¥2.00/)
    assert.match(slip, /补订 ¥12.00/)
    assert.ok(slip.includes('料＋杯 ¥15.00 · 差 ¥0.53'))
    assert.ok(slip.includes('全装袋 ¥15.75 · 差 ¥1.28 · 分单装 3 袋'))
    await p.screenshot({ path: 'lemon-cup-quote.jpg', quality: 94 })
    assert.deepEqual(errors, [])
    console.log(prepReport(a).title, prepReport(a).quote)
  } else {
    assert.ok(
      slip.includes('接 100 杯 / 共 124 杯 · 料＋杯 ¥102.40 · 差 ¥48.68'),
    )
    assert.ok(slip.includes('接 30 杯 / 共 54 杯 · 料＋杯 ¥32.30 · 现款够'))
    assert.ok(slip.includes('按预订日剔除到期货 · 奶 1 盒'))
    assert.ok(slip.includes('全装袋 ¥110.15 · 差 ¥56.43 · 分单装 31 袋'))
    assert.ok(slip.includes('装袋 ¥35.80 · 留款后余 '))
    assert.ok(slip.includes('装袋 ¥35.80 · 留款后余 ¥9.12 · 开工后差 ¥16.56'))
    assert.ok(slip.includes('开工后差 ¥1.50 · 手递余 ¥0.50'))
    assert.ok(slip.includes('开工后预计差 ¥113.59'))
    assert.match(slip, /前台还缺 .*份冰.*至少提 .*趟/)
    assert.match(slip, /清果皮、扎袋送后场/)
    assert.match(slip, /4 件、散买 4 只/)
    if (van) {
      assert.doesNotMatch(slip, /undefined|NaN/)
      assert.match(slip, /小叶·送餐组 · 960 秒前累计交 124 杯 · 预计撤单，到点还差 45 杯/)
      assert.match(slip, /720 秒内累计交 54 杯 · 按点交齐可余 72 秒/)
    }
    await p.locator('#receipt').evaluate(el => {
      const range = document.createRange()
      const node = el.firstChild
      range.setStart(node, node.textContent.indexOf('小叶询单试算'))
      range.collapse(true)
      el.scrollTop += range.getBoundingClientRect().top - el.getBoundingClientRect().top - 45
    })
    await p.screenshot({ path: van ? 'van-pace.jpg' : 'quote.jpg', quality: 94 })
    await p.evaluate(() => {
      onkeyup({ code: 'Tab' })
      step(0.03)
    })
    await p.reload()
    await enter()
    const b = await p.evaluate(() => {
      point(2.145, 2.155, -0.18)
      click()
      step(25)
      point(2.5, 1.68, -0.29)
      step(0.3)
      return read()
    })
    assert.equal(b.prepPage, 'shortage')
    assert.equal(b.book.office.take, 30)
    assert.deepEqual(
      prepReport(b).rows.map((x) => x.packs),
      [1, 1, 0, 2],
    )
    assert.equal(b.money, a.money)
    assert.equal(prepReport(b).quote.total, 2000)
    await p.screenshot({ path: 'shortage-30.jpg', quality: 94 })
    console.log(
      prepReport(a).title,
      prepReport(b).title,
      b.supply.eta,
      b.dairy.dock.length,
    )
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
