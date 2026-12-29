import { previousShift } from '../../tools/sim/simulate-pressure.mjs'
import { openRush } from '../../tools/sim/simulate-open.mjs'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'
import { fresh } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const { closed } = openRush(previousShift(), true, Infinity, 300, null, true, {
  rehire: true,
  prepare: true,
  timed: -1,
  walk: aisleWalk(),
  pot: 'lift',
})
const day = closed.history[0]
assert.deepEqual(day.pearlFlow, { loaded: 12, sent: 8 })
assert.deepEqual(day.pearlLoss, { cup: 1, expired: 2, staleTray: 1 })
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const load = async (s) => {
    await reloadShop(p, s)
    await enter()
  }
  const s = fresh()
  s.kitchen.pot = { stage: 'ready', end: 12, left: 5, stirs: 3 }
  s.time = 20
  await load(s)
  await p.evaluate(() => {
    point(1.62, 0.616, 0.25)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
  })
  assert.match(await p.locator('#tips').innerText(), /清锅会弃 5 勺.*可移 3 勺/)
  await p.screenshot({ path: 'pearl-warning.jpg', quality: 93 })
  assert.equal(
    await p.evaluate(() => {
      click()
      step(0.05)
      return read().ledger.pearlLoss.pot
    }),
    5,
  )
  await load(closed)
  const slip = p.locator('#balance')
  for (const weekly of [false, true]) {
    if (weekly) {
      await p.keyboard.press('t')
      await p.evaluate(() => step(0.06))
    }
    const text = await slip.innerText()
    assert.match(text, /珍珠下锅 \/ 交出\s*12 勺 \/ 8 勺/)
    assert.match(
      text,
      /锅里到期\s*2 勺\s*盒里到期\s*1 勺\s*随杯倒掉的珍珠\s*1 勺/,
    )
    if (weekly) assert.match(text, /未分项弃珠\s*12 勺/)
    else {
      assert.doesNotMatch(text, /未分项弃珠/)
      await slip
        .getByText('盒里到期')
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await p.screenshot({ path: 'pearl-loss.jpg', quality: 93 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
