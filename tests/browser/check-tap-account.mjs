import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { prepReport } from '../../src/prep-screen.js'
import { liveAccount } from '../../src/live-account.js'
import { writeFileSync } from 'node:fs'
import { act } from '../../src/shop.js'

const morning = festivalMorning()
for (const id of ['计件器', '撑袋架', '装备料屏', '货架感应', '算缺口'])
  act(morning, id, 0)
const cupPlan = prepReport(morning).quote.cups
let lastBag, fifth, first
const samples = [[], []]
function record(s, n, i) {
  const a = liveAccount(s)
  const { cost, bags, materials } = a.supplies
  const net = a.net + a.tickets.sales - cost
  samples[i].push({
    n,
    net,
    cupsSugarOnly: net + bags.cents + materials.total,
    bags: bags.cents,
    ...materials,
  })
}
const baseline = runFestival(structuredClone(morning), true, 1, false, 'paid', {
  cupPlan,
  beforeTea(s, n) {
    record(s, n, 0)
    if (n === 5) fifth = structuredClone(s)
  },
}).s
const adjusted = runFestival(morning, true, 1, false, 'paid', {
  cupPlan,
  leadMl: 11,
  drain: true,
  beforeTea(s, n) {
    record(s, n, 1)
    if (n === 1) first = structuredClone(s)
    if (n === 97) lastBag = structuredClone(s)
  },
})
const results = samples.map((rows, i) => {
  const actual = (i ? adjusted.s : baseline).history[0].net
  assert.equal(rows.length, 100)
  function errors(field) {
    const delta = rows.map((r) => Math.abs(r[field] - actual))
    return [delta.reduce((a, b) => a + b, 0) / rows.length, Math.max(...delta)]
  }
  const before = errors('cupsSugarOnly'),
    after = errors('net')
  console.log({ actual, before, after })
  assert.ok(after[0] < before[0])
  return { actual, before, after, rows }
})
writeFileSync('tap-forecast.json', JSON.stringify(results, null, 2))
assert.equal(lastBag.served, 96)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(s) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'on'
    }, s)
    await p.reload()
    await enter()
  }
  await load(first)
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  const estimate = p.locator('#balance')
  await estimate
    .getByText('货架感应 · 再订原料')
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  assert.match(await estimate.innerText(), /全交后经营净现金试算\s*¥611.61/)
  await p.screenshot({ path: 'tap-forecast.jpg', quality: 94 })
  await p.keyboard.up('b')
  for (const id of ['取杯', '标签机', 1]) act(fifth, id, 0)
  await load(fifth)
  await p.evaluate(() => {
    point(0, 1.407, 0.314)
    step(0.15)
  })
  assert.match(await p.locator('#tips').innerText(), /近四杯平均多 11 ml/)
  await p.screenshot({ path: 'tap-feedback.jpg', quality: 94 })
  await load(lastBag)
  await p.evaluate(() => {
    point(-0.219, 1.313, 0.1)
    step(0.15)
  })
  const tip = await p.locator('#tips').innerText()
  console.log(tip)
  assert.match(tip, /末袋要补珍珠.*泡 1 升也够/)
  await p.screenshot({ path: 'last-bag-tea.jpg', quality: 94 })
  const tea = await p.evaluate(() => {
    onmousedown({ button: 0 })
    step(1.2)
    onmouseup()
    return read().tea
  })
  assert.equal(tea, 0)
  await load(baseline)
  const slip = p.locator('#balance')
  const record = slip.getByText('手阀实交', { exact: false }).first()
  await record.waitFor({ timeout: 4000 })
  assert.match(
    await slip.innerText(),
    /手阀实交 100 杯\s*多接 1120 ml · 少接 0 ml/,
  )
  await record.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'tap-account.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
