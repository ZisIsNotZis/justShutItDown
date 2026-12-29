// Run from any output directory with TEA_TEST_URL pointing to the game.
// Equipment and staff are paid from the same shift before the replay clock.
import { followGuide } from '../../tests/browser/follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from '../../tests/browser/browser-fixture.mjs'
import { act } from '../../src/shop.js'
import { continuous } from './simulate-continuous.mjs'
import { teaPlan } from '../../src/tea-plan.js'

let save
continuous(
  9,
  2,
  true,
  (s, id, line) => {
    if (!save && id === '订瓜' && line.includes('先订一箱'))
      save = structuredClone(s)
  },
  true,
  undefined,
  false,
)
assert.equal(save.book.queue.length, 5)
const last = save.book.queue.at(-1)
const target = save.book.queue.reduce((n, o) => n + o.left, 0)
const steps = [
  '装备料屏',
  '回订单',
  '固定合算',
  '定量阀',
  '请备料员',
  '店员备瓜',
  '店员清皮',
  '台上制冰',
]
const choices = {
  逐单: 2,
  合算页: 1,
  固定: 3,
  定量: 4,
  洗切: 6,
  清运: 7,
  制冰: 8,
  手阀清运: 7,
  手阀制冰: 8,
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const mode of process.argv.length > 2
    ? process.argv.slice(2)
    : Object.keys(choices)) {
    assert.ok(Object.hasOwn(choices, mode))
    const s = structuredClone(save)
    for (const id of steps.slice(0, choices[mode])) {
      if (mode.startsWith('手阀') && id === '定量阀') continue
      act(s, id, id === '店员备瓜' ? 1 : 0)
    }
    assert.equal(!!s.auto, choices[mode] >= 4 && !mode.startsWith('手阀'))
    if (choices[mode] === 8) assert.ok(s.maker?.on)
    if (choices[mode] >= 6) assert.ok(s.prepper.receive)
    if (choices[mode] >= 7) assert.ok(s.prepper.autoClean)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'continuous'
    }, s)
    await p.reload()
    await enter()
    await p.setViewportSize({ width: 480, height: 304 })
    const trail = await followGuide(
      p,
      false,
      false,
      780,
      last.id,
      null,
      save.served + target,
    )
    const end = await p.evaluate(() => read())
    assert.equal(end.ledger.errors, save.ledger.errors)
    const served = end.served - save.served,
      missed = end.ledger.missed - save.ledger.missed
    assert.equal(served + missed, target)
    console.log({
      mode,
      spent: +(save.money - s.money).toFixed(2),
      ...teaPlan(s),
      served,
      missed,
      elapsed: +(end.time - save.time).toFixed(2),
      spare: +(last.due - end.time).toFixed(2),
      last: trail.slice(-3),
    })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
