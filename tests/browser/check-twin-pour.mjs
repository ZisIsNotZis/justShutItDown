import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.hands = [120, 220].map((tea) => ({ ...cup(), tea, until: 180 }))
  for (const i of [8, 9, 10]) s.slots[i] = cup()
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    point(0.76, 1.08, 0.42)
    onkeydown({ code: 'Space' })
    step(0.2)
    onkeydown({ code: 'KeyI' })
    step(0.3)
    onkeyup({ code: 'KeyI' })
    step(0.1)
    return read()
      .slots.slice(8, 11)
      .map((c) => c.tea)
  })
  console.log(result, errors)
  await p.screenshot({ path: 'twin-pour.jpg', quality: 94 })
  assert.ok(result[0] > 90 && result[0] === result[1] && result[2] === 0)
  assert.deepEqual(
    await p.evaluate(() => {
      onkeyup({ code: 'Space' })
      step(0.3)
      onkeydown({ code: 'ShiftLeft' })
      onkeydown({ code: 'Space' })
      step(0.2)
      if (
        read()
          .slots.slice(8, 10)
          .some((c) => Math.round(c.tea) !== 108)
      )
        throw Error('松手或细倒异常')
      onkeyup({ code: 'ShiftLeft' })
      step(1)
      onkeyup({ code: 'Space' })
      return read()
        .slots.slice(8, 11)
        .map((c) => Math.round(c.tea))
    }),
    [120, 220, 0],
  )
  for (const h of [0, 1]) {
    const state = fresh()
    state.hands = [0, 1].map(() => ({ ...cup(), tea: 350, until: 180 }))
    for (const i of [8, 9, 10]) state.slots[i] = cup()
    await p.evaluate((state) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, state)
    await p.reload()
    await enter()
    const amounts = await p.evaluate((h) => {
      point(0.76, 1.08, 0.42)
      onkeydown({ code: 'Space' })
      step(0.75)
      const code = h ? 'KeyE' : 'KeyQ'
      onkeydown({ code })
      onkeydown({ code, repeat: true })
      step(0.25)
      onkeyup({ code })
      step(0.25)
      return read()
        .slots.slice(8, 11)
        .map((c) => Math.round(c.tea))
    }, h)
    assert.deepEqual(amounts, h ? [200, 120, 0] : [120, 200, 0])
    if (!h) await p.screenshot({ path: 'split-stop.jpg', quality: 94 })
    assert.deepEqual(
      await p.evaluate(() => {
        onkeyup({ code: 'Space' })
        step(0.2)
        onkeydown({ code: 'KeyQ' })
        step(0.1)
        onkeyup({ code: 'KeyQ' })
        return read()
          .slots.slice(8, 11)
          .map((c) => Math.round(c.tea))
      }),
      [amounts[0] + 16, amounts[1], 0],
    )
  }
  // An empty-hand keydown cannot start pouring a subsequently picked cup.
  for (const h of [0, 1]) {
    const state = fresh()
    state.slots[8] = { ...cup(), tea: 350, until: 180 }
    state.slots[9] = cup()
    await p.evaluate((state) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, state)
    await p.reload()
    await enter()
    const amounts = await p.evaluate((h) => {
      const code = h ? 'KeyE' : 'KeyQ'
      point(0.76, 1.08, 0.42)
      onkeydown({ code })
      click(2 * h)
      point(1.08, 1.08, 0.42)
      step(0.2)
      onkeydown({ code, repeat: true })
      step(0.1)
      const held = read().hands[h].tea
      onkeyup({ code })
      onkeydown({ code })
      step(0.2)
      onkeyup({ code })
      return [held, read().hands[h].tea, read().slots[9].tea].map(Math.round)
    }, h)
    assert.deepEqual(amounts, [350, 318, 32])
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
