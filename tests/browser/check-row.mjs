import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stagedRow, inletRow } from '../../tools/row-fixture.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = stagedRow()
  s.jug.dock.tea = 1499
  await reloadShop(p, s)
  await enter()
  const hint = await p.evaluate(() => {
    point(-1.4, 0.495, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.3)
    return document.querySelector('#tips').innerText
  })
  assert.match(hint, /还差 1 ml/)
  await p.screenshot({ path: 'row-hold.jpg', quality: 94 })
  await reloadShop(p, stagedRow())
  await enter()
  const mid = await p.evaluate(() => {
    point(-1.4, 0.495, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(-1.4, 1.17, 0.34)
    step(2)
    return read()
  })
  assert.equal(mid.press.stage, 'dose')
  await p.screenshot({ path: 'auto-row.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(20)
    return read()
  })
  assert.equal(end.press.filled, 5)
  assert.equal(end.ledger.autoRows, 1)
  assert.equal(end.jug.dock.tea, 0)
  await reloadShop(p, inletRow())
  await enter()
  const held = await p.evaluate(() => {
    point(-1.4, 0.495, 0.622)
    onkeydown({ code: 'ShiftLeft' })
    click(2)
    onkeyup({ code: 'ShiftLeft' })
    step(2)
    return read()
  })
  assert.ok(held.jug.running && held.press.rowFill)
  await p.reload()
  await enter()
  const finished = await p.evaluate(() => {
    step(24)
    return read()
  })
  assert.equal(finished.ledger.rowDraws, 1)
  assert.equal(finished.press.filled, 5)
  assert.equal(finished.tea, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
