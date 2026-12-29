import { financed } from '../../tools/sim/simulate-finance.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const firstWeek = career({ firstPace: 2 }).s
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, firstWeek)
  await p.reload()
  await enter()
  const log = p.locator('#balance')
  async function key(k) {
    await p.keyboard.press(k)
    await p.evaluate(() => step(0.05))
    return log.innerText()
  }
  assert.match(await key('ArrowDown'), /54.9 秒内交付\s*1 杯/)
  for (let i = 0; i < 3; i++) await key('ArrowRight')
  assert.match(await log.innerText(), /54.9 秒内交付\s*3 杯/)
  assert.match(await key('ArrowUp'), /行政小叶 · 西瓜茉莉.*54.9 秒/)
  assert.match(await log.innerText(), /同一时刻 · 第 4 天\s*3 杯/)
  await p.screenshot({ path: 'first-slip.jpg', quality: 93 })
  const { s, d } = financed(false, 25, firstWeek)
  assert.equal(d.cups, 100)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  const text = await key('ArrowDown')
  assert.match(text, /梁叔的跟班笔记/)
  assert.match(text, /首笔比留票那天\s*早 14.1 秒/)
  assert.match(text, /开门前少 23.1 秒 · 开门到首笔多 9.1 秒/)
  assert.match(text, /门倒是开早了/)
  await log.evaluate((el) => {
    const row = [...el.children].find((x) =>
      x.textContent.includes('梁叔的跟班笔记'),
    )
    el.scrollTop +=
      row.getBoundingClientRect().top - el.getBoundingClientRect().top - 85
  })
  await p.screenshot({ path: 'host-opening.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
