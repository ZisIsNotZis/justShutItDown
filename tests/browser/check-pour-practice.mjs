import { unpackSave } from '../../src/saves.js'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(8000)
  const s = fresh()
  prepareFive(s)
  s.tea = 3000
  s.teaDate = 360
  act(s, '接单开关', 0)
  tick(s, 1)
  for (const id of ['取杯', '标签机', '加瓜', ...Array(4).fill('暴锤'), 1])
    act(s, id, 0)
  await reloadShop(p, s)
  const attempt = async (seconds, first = false) => {
    await enter()
    const tea = await p.evaluate(
      ({ seconds, first }) => {
        if (first) point(0, 1.407, 0.314)
        click()
        step(seconds - 0.01) // click() already advances 10 ms
        click()
        step(0.1)
        if (first) return read().slots[1].tea
      },
      { seconds, first },
    )
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForSelector('#practicePanel:visible')
    if (first) return Math.round(tea)
    const text = await p.textContent('#trialLog')
    return Number(text.match(/这次 · ([0-9]+) ml/)?.[1])
  }
  async function press(id) {
    await Promise.all([
      p.waitForEvent('load'),
      p.evaluate((id) => document.querySelector(id).click(), id),
    ])
    await p.waitForSelector('#practicePanel:visible')
  }
  assert.equal(await attempt(4.5, true), 360)
  assert.ok(await p.isVisible('#retryPour'))
  const db = () => p.evaluate(() => localStorage.tea1)
  const original = await db()
  await press('#retryPour')
  if ((await db()) !== original) assert.ok(await p.isVisible('#practiceConflict'))
  assert.equal(Math.round(JSON.parse(original).slots[1].tea), 360)
  assert.equal(
    await p.evaluate(() => JSON.parse(history.state.teaPractice).slots[1].tea),
    0,
  )
  assert.equal(await attempt(3), 240)
  assert.match(await p.textContent('#trialLog'), /还差茶/)
  await press('#trial')
  const drillEntry = await db()
  assert.equal(await attempt(3.75), 300)
  const report = await p.textContent('#trialLog')
  console.log(report)
  assert.match(report, /原单接了 360 ml/)
  assert.match(report, /这次 · 300 ml · 茶量合格/)
  assert.match(report, /上次 · 240 ml/)
  await enter()
  const resets = await p.evaluate(() => {
    const times = []
    for (const seconds of [3.0, 3.75, 3.6, null]) {
      onmousemove({ movementX: 180, movementY: 28 })
      const start = performance.now()
      onkeydown({ code: 'Backspace' })
      onkeyup({ code: 'Backspace' })
      times.push(performance.now() - start)
      step(0.1)
      if (seconds == null) {
        onkeydown({ code: 'Space' })
        step(3)
        onkeydown({ code: 'ShiftLeft' })
        onkeyup({ code: 'ShiftLeft' })
        step(2.5)
        onkeyup({ code: 'Space' })
      } else {
        click()
        step(seconds - 0.01)
        click()
      }
      step(0.1)
    }
    return times
  })
  console.log('原位重练处理毫秒', resets)
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#practicePanel:visible')
  const repeat = await p.textContent('#trialLog')
  console.log(repeat)
  assert.match(repeat, /练了 6 杯 · 连续 3 杯茶量合格/)
  assert.match(repeat, /这次 · 300 ml/)
  assert.match(repeat, /上次 · 288 ml/)
  await p.screenshot({ path: 'pour-practice.jpg', quality: 92 })
  assert.equal(await db(), drillEntry)
  // Replace the live save while paused, after the last visible recap.
  assert.equal(await p.isVisible('#practiceConflict'), (await db()) !== original)
  await p.evaluate(() => {
    localStorage.tea1 = 'other window'
    document.querySelector('#returnShop').click()
  })
  assert.ok(await p.isVisible('#practiceConflict'))
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.evaluate(() => document.querySelector('#exportPracticeSource').click()),
  ])
  const saved = unpackSave(await readFile(await file.path(), 'utf8'))
  assert.equal(Math.round(saved.slots[1].tea), 360)
  assert.equal(saved.tea, JSON.parse(original).tea)
  assert.equal(await db(), 'other window')
  await p.evaluate(raw => { localStorage.tea1 = raw }, original)
  await press('#returnShop')
  assert.equal(await p.evaluate(() => history.state.practiceSource), undefined)
  assert.equal(await p.evaluate(() => history.state.pourDrill), undefined)
  await enter()
  const returned = await p.evaluate(() => read())
  assert.equal(Math.round(returned.slots[1].tea), 360)
  assert.equal(returned.tea, JSON.parse(original).tea)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
