import { unpackSave } from '../../src/saves.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(8000)
  const original = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    step(0.2)
    document.exitPointerLock()
    return read()
  })
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.click('#exportSave'),
  ])
  const buffer = await readFile(await download.path())
  await p.evaluate(() => {
    const w = JSON.parse(localStorage.tea1)
    w.money = 23
    localStorage.tea1 = JSON.stringify(w)
  })
  await p.reload()
  const load = () =>
    p.locator('#saves input').setInputFiles({
      name: 'shift.json',
      mimeType: 'application/json',
      buffer,
    })
  await load()
  await p.click('#cancelSave')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).money), 23)
  await load()
  await p.waitForSelector('#acceptSave')
  await p.screenshot({ path: 'saves.jpg', quality: 86 })
  await Promise.all([p.waitForEvent('load'), p.click('#acceptSave')])
  // Compare the full import before resuming the in-game clock.
  assert.deepEqual(
    await p.evaluate(() => JSON.parse(localStorage.tea1)),
    original,
  )
  // read() triggers a save and would rotate the backup under test.
  await p.evaluate(() => {
    if (JSON.parse(localStorage['tea1.previous']).money !== 23)
      throw Error('导入前备份不对')
    localStorage.tea1 = 'broken'
  })
  await p.reload()
  await p
    .getByText(/已恢复上一次备份/)
    .first()
    .waitFor({ state: 'attached' })
  await enter()
  assert.equal(await p.evaluate(() => read().money), 23)
  // Syntactically valid JSON can still stall the scheduler after resume.
  const damaged = await p.evaluate(() => {
    const bad = read()
    bad.phase = 'service'
    bad.book.queue = [{ id: 1, left: 1, qty: 1 }]
    onpagehide = null
    return (localStorage.tea1 = JSON.stringify(bad))
  })
  await p.reload()
  await p
    .getByText(/已恢复上一次备份/)
    .first()
    .waitFor({ state: 'attached' })
  await enter()
  const recovered = await p.evaluate(() => {
    step(1)
    return { world: read(), damaged: localStorage['tea1.damaged'] }
  })
  assert.equal(recovered.damaged, damaged)
  assert.deepEqual(recovered.world.book.queue, [])
  assert.equal(recovered.world.money, 23)
  await p.evaluate(() => {
    step(4)
    read()
    step(2)
    read()
    document.exitPointerLock()
  })
  await p.reload()
  const [fallback] = await Promise.all([
    p.waitForEvent('download'),
    p.click('#exportBeforeImport'),
  ])
  const undo = unpackSave(await readFile(await fallback.path()))
  assert.equal(undo.money, 23)
  assert.equal(undo.time, original.time)
  assert.ok(
    (await p.evaluate(() => JSON.parse(localStorage.tea1).time)) > undo.time,
  )
  assert.deepEqual(errors, [])
  console.log('backup, cancellation, restore and recovery passed')
} finally {
  await browser.close()
}
