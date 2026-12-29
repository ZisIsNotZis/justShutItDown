import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const staged = process.argv.includes('--staged')
let saved
runFestival(festivalMorning(), true, 0, false, 'manual', {
  physical: staged,
  hand: true,
  drain: true,
  observe(s) {
    saved = structuredClone(s)
  },
})
if (staged) {
  for (const id of ['取杯', '标签机', 1]) act(saved, id, 0)
  assert.equal(saved.slots[1].label.n, 92)
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, saved)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    step(0.3)
  })
  const tip = await p.locator('#tips').innerText()
  console.log(tip)
  assert.match(tip, /第89杯余/)
  if (staged) assert.match(tip, /阀下第92杯缺茶和珠/)
  await p.screenshot({
    path: staged ? 'rush-pad.jpg' : 'rush-bag.jpg',
    quality: 94,
  })
  const stats = await p.evaluate(() => {
    click()
    point(2.34, 1.1)
    click()
    step(0.4)
    const result = read()
    return [result.served, result.book.queue[0].left, result.bays.甲位]
  })
  console.log(stats, await p.locator('#tips').innerText())
  assert.deepEqual(stats, [91, 9, null])
  assert.match(await p.locator('#receipt').innerText(), /接龙还差 9[/]100 杯/)
  const tea = await p.evaluate(() => {
    point(-0.219, 1.313, 0.1)
    step(0.15)
    const hint = document.querySelector('#tips').innerText
    if (!hint.includes('续接沿用旧期限')) throw Error(hint)
    onmousedown({ button: 0 })
    step(0.48)
    onmouseup()
    return read().tea
  })
  assert.equal(tea, 0)
  if (staged) {
    const cup = await p.evaluate(() => read().slots[1])
    assert.equal(cup.label.n, 92)
    assert.equal(cup.tea, 0)
    assert.equal(cup.until, undefined)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
