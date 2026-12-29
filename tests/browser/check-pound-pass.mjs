import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { install } from '../../src/labels.js'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  const lemon = process.argv.includes('--lemon')
  if (lemon) act(s, '上架lemon', 0)
  for (let i = 3; i < 8; i++) s.slots[i] = { ...cup(), fruit: true, until: 180 }
  const button = process.argv.includes('--right') ? 2 : 0
  act(s, '接单开关', 0)
  const order = s.book.queue[0]
  if (lemon) {
    Object.assign(order, { drink: 'lemon', sugar: 1, ice: true })
    for (let i = 4; i <= 6; i++)
      s.slots[i] = { ...cup(), lemon: true, ice: true, until: 180 }
  }
  order.qty = order.left = 3
  install(s)
  tick(s, 1)
  act(s, '标签机', 1 - button / 2)
  act(s, '捣棒', button / 2)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate((button) => {
    point(-1.72, 1.055, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    onmousedown({ button })
    onkeyup({ code: 'ShiftLeft' })
    onmousedown({ button: 2 - button })
    point(-1.08, 1.055, 0.42)
    onmouseup({ button: 2 - button })
    point(-1.4, 1.055, 0.42)
    step(0.18)
    return read()
      .slots.slice(3, 8)
      .map((c) => c.hits)
  }, button)
  assert.deepEqual(start, lemon ? [0, 2, 1, 0, 0] : [0, 3, 0, 0, 0])
  assert.deepEqual(
    await p.evaluate(() =>
      read()
        .slots.slice(4, 7)
        .map((c) => c.label?.n),
    ),
    [1, 2, 3],
  )
  console.log(start, await p.locator('#tips').innerText())
  if (!button)
    await p.screenshot({
      path: lemon ? 'lemon-pass.jpg' : 'pound-pass.jpg',
      quality: 93,
    })
  const hits = await p.evaluate(() => {
    step(3)
    onmouseup()
    return read()
      .slots.slice(3, 8)
      .map((c) => c.hits)
  })
  assert.deepEqual(hits, lemon ? [0, 2, 2, 2, 0] : [0, 4, 4, 4, 0])
  if (lemon) {
    const mid = await p.evaluate((button) => {
      const code = button ? 'KeyE' : 'KeyQ'
      onkeydown({ code })
      onkeyup({ code })
      point(-1.08, 1.055, 0.42)
      onkeydown({ code: 'ShiftLeft' })
      onmousedown({ button })
      onkeyup({ code: 'ShiftLeft' })
      point(-1.72, 1.055, 0.42)
      point(-1.4, 1.055, 0.42)
      step(0.12)
      return read()
        .slots.slice(4, 7)
        .map((c) => [c.juice, c.zest || 0])
    }, button)
    console.log('沿壁', mid, await p.locator('#tips').innerText())
    assert.deepEqual(mid, [
      [2, 0],
      [2, 1],
      [2, 2],
    ])
    if (!button) await p.screenshot({ path: 'lemon-zest.jpg', quality: 94 })
    const end = await p.evaluate((button) => {
      step(2)
      onmouseup()
      const code = button ? 'KeyE' : 'KeyQ'
      onkeydown({ code })
      onkeyup({ code })
      return read()
        .slots.slice(4, 7)
        .map((c) => [c.juice, c.zest, c.hits, c.impact?.edge])
    }, button)
    assert.deepEqual(end, Array(3).fill([2, 2, 4, true]))
  }
  const cancel = await p.evaluate((button) => {
    point(-2.31, 1.055, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    onmousedown({ button })
    onkeyup({ code: 'ShiftLeft' })
    point(-2.04, 1.055, 0.42)
    point(-1.72, 1.055, 0.42)
    step(0.12)
    onmouseup()
    step(1)
    return read().slots[3].hits
  }, button)
  assert.equal(cancel, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
