import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { earnedRow, prepareInvestment } from '../../tools/sim/simulate-citrus-cash.mjs'
import { act, restore } from '../../src/shop.js'
import { cutoff } from '../../src/day.js'
import { writeFile, readFile, rename } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Run in a scratch directory. --basket forks the day 11 machine checkpoint.
const timer = process.argv.includes('--timer')
const tenth = timer || process.argv.includes('--tenth')
const sensor = tenth || process.argv.includes('--sensor')
const solo = sensor || process.argv.includes('--single')
const first = process.argv.includes('--first')
const view = process.argv.includes('--view')
const machine = !process.argv.includes('--manual')
const stock = process.argv.includes('--basket')
if (solo) assert.ok(machine && !stock)
function checkpoint() {
  if (timer) return 'timer-day10.json'
  if (tenth) return 'switch-day10.json'
  if (sensor) return 'sensor-week.json'
  if (solo) return 'single-week.json'
  if (stock) return 'stored-week.json'
  return machine ? 'press-week.json' : 'hand-week.json'
}
const file = checkpoint()
const resume = process.argv.includes('--resume')
let initial
if (resume || view || stock || tenth) {
  let source = file
  if (!view && tenth) source = 'sensor-week.json'
  if (!view && stock) source = 'press-day11.json'
  initial = JSON.parse(await readFile(source, 'utf8'))
} else {
  initial = prepareInvestment(earnedRow(1, true), { machine })
  for (const key of [
    '上架melon',
    '上架jasmine',
    '上架lemon',
    '计件器',
    '接单开关',
  ])
    act(initial, key, 0)
  if (sensor) act(initial, '单杯感应', 0)
}
if (tenth && !view) {
  assert.ok(initial.day === 9 && initial.phase === 'closed')
  initial = restore(initial)
  act(initial, '次日', 0)
  delete initial.stance
  if (timer) act(initial, '定时洗锤', 0)
  assert.equal(!!initial.press.timedWash, timer)
}
if (stock && !view) {
  assert.ok(initial.day === 11 && initial.phase === 'closed')
  initial = restore(initial)
  act(initial, '次日', 0)
  delete initial.stance // Match Enter in main.js
  act(initial, '收柠檬', 0)
  assert.equal(initial.ledger.flows.整筐柠檬, -200)
}
if (sensor) assert.equal(initial.press.trigger, true)
assert.ok(initial.counterInstalled)
assert.equal(!!initial.press?.rim, machine)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'r.render(scene, cam)',
      'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam)',
    )
    await route.fulfill({ response, body })
  })
  await reloadShop(p, initial, 'continuous', {
    singlePress: solo ? 'on' : 'off',
    shortCups: machine ? 'left' : 'off',
  })
  await enter()
  for (
    let day = initial.day + (resume && !stock && !tenth ? 1 : 0);
    !view && day <= (stock || tenth ? initial.day : first ? 9 : 15);
    day++
  ) {
    if (day > 9 && !stock && !tenth) {
      await p.keyboard.press('Enter')
      await p.evaluate(() => step(0.15))
    }
    const start = await p.evaluate(() => read())
    assert.equal(start.day, day)
    assert.equal(start.ledger.opening, start.history[0].closing)
    console.log('开工', day, start.phase, start.money)
    await p.evaluate(() => {
      const down = window.onmousedown
      window.testDowns = 0
      window.onmousedown = function (event) {
        window.testDowns++
        return down.call(this, event)
      }
    })
    try {
      const trail = await followGuide(p, false, false, 18000)
      if (stock)
        console.log(
          trail.filter((line) => /柠檬筐|电切|提已付/.test(line)).slice(0, 20),
        )
      await p.keyboard.press('c')
      await followGuide(p, true, false, 2400)
    } catch (err) {
      const state = await p.evaluate(() => read())
      console.log(
        state.day,
        state.time,
        state.phase,
        state.served,
        state.hands,
        state.book.queue.map((o) => [o.id, o.drink, o.left]),
      )
      throw err
    }
    const state = await p.evaluate(() => read())
    const d = state.history[0]
    assert.equal(d.day, day)
    assert.ok(d.cups > 0)
    if (stock) {
      assert.equal(d.flows.整筐柠檬, -200)
      assert.ok(d.machineLog.rows.电动压头.sold > 0)
    }
    if (timer) assert.ok(d.machineLog.pressUse.timed > 0)
    assert.ok(d.closed >= cutoff)
    assert.equal(
      d.closing,
      d.opening + Object.values(d.flows).reduce((a, b) => a + b, 0),
    )
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        day,
        cups: d.cups,
        net: d.net,
        cash: d.closing,
        errors: d.errors,
        missed: d.missed,
        inputs: await p.evaluate(() => window.testDowns),
        cycles: d.machineLog.pressUse,
        handHits: d.handHits ?? 0,
        machineHits: d.machineHits,
        devices: d.machineLog.rows,
      }),
    )
    await writeFile(file + '.tmp', JSON.stringify(state))
    await rename(file + '.tmp', file)
    if (machine && !solo && day === 11)
      await writeFile('press-day11.json', JSON.stringify(state))
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForFunction(() => !document.pointerLockElement, null, {
      polling: 50,
    })
    await p.reload()
    await enter()
    assert.equal(await p.evaluate(() => read().history[0].closing), d.closing)
  }
  await p.keyboard.press('t')
  await p.evaluate(() => {
    step(0.1)
    window.drawShop?.()
  })
  const balance = p.locator('#balance')
  if (machine) {
    const record = balance.getByText('设备原价 ÷ 参与交付杯数', { exact: true })
    await record.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const state = await p.evaluate(() => read())
    const text = await balance.innerText()
    for (const name of ['五杯锤', '偏心锤头', '电动压头']) {
      const sold = state.history.reduce(
        (sum, d) => sum + (d.machineLog?.rows[name]?.sold || 0),
        0,
      )
      assert.ok(text.includes('参与交付 ' + sold + ' 杯'), name)
    }
    await p.screenshot({
      path: tenth
        ? file.replace('.json', '.jpg')
        : sensor
          ? 'investment-sensor.jpg'
          : solo
            ? 'investment-single.jpg'
            : stock
              ? 'investment-basket.jpg'
              : 'investment-week.jpg',
      quality: 94,
    })
  }
  assert.deepEqual(errors, [])
  console.log((await balance.innerText()).slice(0, 700))
} finally {
  await browser.close()
}
