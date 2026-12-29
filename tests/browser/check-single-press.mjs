import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const wash = process.argv.find((a) => a.startsWith('--wash='))?.slice(7)
if (wash) assert.ok(['timer', 'early', 'late'].includes(wash))
const sensor = !!wash || process.argv.includes('--sensor')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 300
  s.tea = 3000
  s.teaDate = 500
  s.melon = 4
  s.fruitDates = [300, 300, 300, 300]
  s.book.locals = 2
  for (const id of [
    '五杯锤',
    '偏心锤头',
    '计件器',
    '下架melon',
    '上架melonLemon',
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  if (wash) s.press.dirtyUntil = s.time + 20
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.shortCups = 'right'
    document.exitPointerLock()
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.1))
  const hint = p.locator('#coach strong')
  assert.match(await hint.innerText(), /N 散单用五杯锤/)
  const result = await p.evaluate((sensor) => {
    point(-1.943, 0.69, 0.622)
    if (!sensor) return null
    click()
    const bought = read()
    click()
    const disabled = read()
    click()
    return [
      bought.press.trigger,
      disabled.press.trigger,
      read().press.trigger,
      read().money,
    ]
  }, sensor)
  if (sensor) assert.deepEqual(result, [true, false, true, s.money - 26])
  if (wash) {
    const state = await p.evaluate((mode) => {
      point(-1.943, 0.51, 0.622)
      click()
      if (mode !== 'timer') click()
      point(-2.36, 0.51, 0.614)
      step(31.05 - read().time)
      if (mode === 'early') click()
      point(-2.2, 0.88, 0.614)
      step(32.45 - read().time)
      return read()
    }, wash)
    assert.equal(state.press.timedWash, wash === 'timer')
    assert.equal(state.press.stage, wash === 'late' ? 'idle' : 'wash')
    if (wash === 'timer')
      await p.screenshot({ path: 'press-rinse.jpg', quality: 94 })
  }
  await p.keyboard.press('n')
  await p.evaluate(() => {
    step(0.1)
    document.exitPointerLock()
  })
  await p.waitForSelector('#resume')
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.1))
  if (wash) {
    const after = await p.evaluate(() => {
      const loading = read().press.stage
      step(48 - read().time)
      return [loading, read().press.dirtyUntil]
    })
    assert.deepEqual(after, wash === 'late' ? ['idle', 47] : ['wash', null])
  }
  assert.match(await hint.innerText(), /N 散单改手捣/)
  assert.equal(await p.evaluate(() => localStorage.shortCups), 'right')
  await p.exposeFunction('capturePress', () =>
    p
      .screenshot({
        path: sensor ? 'sensor-press.jpg' : 'single-press.jpg',
        quality: 94,
      })
      .then(() => true),
  )
  const started = await p.evaluate(() => {
    const down = window.onmousedown
    window.pressesLogged = 0
    window.onmousedown = function (event) {
      window.pressesLogged++
      return down.call(this, event)
    }
    return read().time
  })
  const trail = await followGuide(p, false)
  const end = await p.evaluate(() => read())
  console.log({
    sensor,
    wash,
    seconds: end.time - started,
    downs: await p.evaluate(() => window.pressesLogged),
  })
  assert.ok(trail.some((line) => line.includes('放左排第一格')))
  if (sensor) {
    const late = wash === 'late'
    if (wash) assert.equal(await p.evaluate(() => window.pressesLogged), late ? 16 : 14)
    assert.equal(end.ledger.machineLog.rows.单杯感应.sold, late ? 0 : 1)
    assert.equal(
      trail.some((line) => line.includes('左键开五杯锤')),
      late,
    )
  }
  assert.equal(end.served, 1)
  assert.ok(!end.ledger.handHits)
  assert.deepEqual(end.ledger.machineLog.pressUse, {
    starts: 1,
    hits: 8,
    washes: wash ? 1 : 0,
    ...(wash === 'timer' ? { timed: 1 } : {}),
  })
  assert.equal(end.ledger.machineLog.rows.偏心锤头.sold, 1)
  await p.keyboard.press('c')
  await followGuide(p, true)
  const receipt = await p.locator('#balance').innerText()
  assert.match(
    receipt,
    wash ? /启动 1 次 · 冲洗 2 次/ : /启动 1 次 · 冲洗 1 次/,
  )
  if (wash === 'timer') assert.match(receipt, /其中定时自洗\s+1 次/)
  assert.deepEqual(errors, [])
  console.log(receipt.match(/五杯锤 · 落锤[^\n]+\n[^\n]+/)?.[0])
} finally {
  await browser.close()
}
