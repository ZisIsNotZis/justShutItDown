import { financed } from '../../tools/sim/simulate-finance.mjs'
import { service } from '../../tools/sim/simulate-counter-service.mjs'
import { pumpRun } from '../../tools/sim/simulate-pump-rows.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
let snapshot
const split = process.argv.includes('--split')
if (split) {
  service(financed(false).s, 300, (s, id, line) => {
    if (
      !snapshot &&
      id === '大口阀' &&
      line.includes('主桶尾茶') &&
      s.slots.slice(3, 8).every((c) => c?.fruit)
    )
      snapshot = structuredClone(s)
  })
} else {
  const run = pumpRun(100, 0.3, false, true, (s, id, line) => {
    if (!snapshot && id === '大口阀' && line.includes('主桶够一排'))
      snapshot = structuredClone(s)
  })
  assert.equal(run.cycles, 20)
}
assert.ok(snapshot)
const firstExpiry = Math.min(snapshot.teaDate, snapshot.jug.dock.until ?? Infinity)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, snapshot, split ? 'continuous' : 'on-' + snapshot.day, {
    stageCups: 'left',
  })
  await enter()
  await p.evaluate(() => {
    point(0.067, 0.695, 0.622)
    step(0.2)
  })
  const hint = () => p.locator('#coach').innerText()
  console.log(await hint())
  assert.match(await hint(), split ? /主桶尾茶/ : /主桶够一排/)
  await p.evaluate(() => {
    click()
    step(2)
  })
  await p.reload()
  await enter()
  if (split) {
    const stopped = await p.evaluate(() => {
      point(0.067, 0.695, 0.622)
      step(0.2)
      return read()
    })
    assert.equal(stopped.jug.running, false)
    assert.ok(stopped.jug.interrupted)
    assert.ok(Math.abs(stopped.jug.dock.tea - 420) < 1e-5)
    assert.equal(stopped.jug.dock.until, firstExpiry)
    assert.match(await hint(), /还差 1080 ml/)
    assert.match(await p.locator('#tips').innerText(), /断流停阀/)
    await p.screenshot({ path: 'jug-resume.jpg', quality: 94 })
    await p.evaluate(() => click())
  }
  const remaining = await p.evaluate((split) => {
    step(split ? 4.5 : 4.1)
    point(-1.4, 0.495, 0.622)
    step(0.25)
    return read()
  }, split)
  if (split) assert.equal(remaining.jug.dock.until, firstExpiry)
  assert.equal(remaining.jug.running, false)
  assert.ok(Math.abs(remaining.jug.dock.tea - 1500) < 1e-6)
  console.log(await hint())
  assert.match(await hint(), /捣瓜分茶/)
  if (!split) await p.screenshot({ path: 'pump-next-row.jpg', quality: 94 })
  const after = await p.evaluate(() => {
    click()
    step(16)
    return read()
  })
  assert.equal(after.ledger.pumpFills, snapshot.ledger.pumpFills + 5)
  for (const cup of after.slots.slice(3, 8))
    assert.ok(Math.abs(cup.tea - 300) < 1e-6)
  assert.equal(after.ledger.spilled, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
