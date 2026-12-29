import { runFestival } from '../../tools/sim/simulate-festival.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { act } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { s } = career()
  act(s, '次日', 0)
  const { p, enter, errors } = await openShop(browser)
  for (let i = 0; i < 2; i++) {
    if (i) await p.reload()
    else await reloadShop(p, s)
    await enter()
    await p.evaluate(() => {
      onkeydown({ code: 'KeyB' })
      onkeydown({ code: 'ArrowUp' })
      step(0.1)
    })
    const log = p.locator('#balance')
    assert.match(await log.innerText(), /百杯这局我认输/)
    assert.equal(await log.locator('aside').count(), 4)
    await p.screenshot({ path: 'calls.jpg' })
    await p.evaluate(() => {
      onkeydown({ code: 'ArrowDown' })
      step(0.1)
    })
    assert.match(
      await log.innerText(),
      new RegExp('第 ' + s.history[0].day + ' 天'),
    )
    assert.match(await log.innerText(), /收班现金/)
    assert.match(await log.innerText(), /100 杯交付/)
    assert.match(await log.innerText(), /分段对比第 6 天/)
    await log
      .getByText('年会追时', { exact: false })
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await p.screenshot({ path: 'century.jpg' })
    await p.evaluate(() => {
      onkeyup({ code: 'KeyB' })
      step(0.1)
    })
    assert.ok(await log.isHidden())
  }
  const { s: school } = runFestival()
  const best = school.calls.schoolTimes.校庆.单人
  assert.equal(best.day, 7)
  act(school, '次日', 0)
  // Simulate upgrading an existing shop with a retained receipt.
  delete school.calls.schoolTimes
  await reloadShop(p, school)
  await enter()
  await p.evaluate(() => {
    onkeydown({ code: 'KeyB' })
    onkeydown({ code: 'ArrowUp' })
    step(0.1)
  })
  const log = p.locator('#balance')
  assert.match(await log.innerText(), /百杯，敢再来一回/)
  const row = log.getByText('校庆 · 单人 · 第 7 天', { exact: false })
  assert.match(await row.innerText(), new RegExp(best.splits[3].toFixed(1)))
  await row.evaluate((el) => el.scrollIntoView({ block: 'nearest' }))
  await p.screenshot({ path: 'school-best.jpg', quality: 93 })
  await p.evaluate(() => {
    onkeydown({ code: 'ArrowDown' })
    step(0.1)
  })
  assert.match(await log.innerText(), /单人 · 七点起算[\s\S]*新纪录/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
