import { readFile } from 'node:fs/promises'
import { unpackSave } from '../../src/saves.js'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'

process.env.TEA_TEST_URL = new URL(
  '../../dist/你还是关店吧.html',
  import.meta.url,
).href
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(20000)
  const pause = async () => {
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForSelector('#practicePanel:visible')
  }
  const old = await p.evaluate(() => {
    step(0.25)
    read()
    return [localStorage.tea1, localStorage['tea1.write']]
  })
  await p.evaluate(() => {
    step(3)
    read()
  })
  await pause()
  const current = await p.evaluate(() => localStorage.tea1)
  assert.ok(JSON.parse(current).time > JSON.parse(old[0]).time)
  const inject = await p.addInitScript(([raw, key]) => {
    localStorage.tea1 = raw
    localStorage['tea1.write'] = key
  }, old)
  await p.reload()
  await inject.dispose()
  assert.equal(await p.evaluate(() => localStorage.tea1), current)
  assert.match(await p.locator('#saveStatus').innerText(), /已恢复本页/)
  const press = async (id) => {
    await Promise.all([p.waitForEvent('load'), p.locator(id).click()])
    await p.waitForSelector('#practicePanel:visible')
  }
  await press('#trial')
  const baseline = await p.evaluate(() => history.state.teaPractice)
  assert.equal(await p.evaluate(() => history.state.teaRecovery.raw), baseline)
  await enter()
  await p.evaluate(() => step(6))
  await pause()
  assert.equal(await p.evaluate(() => history.state.teaRecovery.raw), baseline)
  const clear = await p.addInitScript(() => {
    localStorage.removeItem('tea1')
    localStorage.removeItem('tea1.previous')
  })
  await press('#returnShop')
  await clear.dispose()
  assert.equal(await p.evaluate(() => localStorage.tea1), baseline)
  const outside = await p.addInitScript((raw) => {
    localStorage.tea1 = JSON.stringify({ ...JSON.parse(raw), money: 77 })
    localStorage['tea1.write'] = 'another-tab'
  }, baseline)
  await p.reload()
  await outside.dispose()
  const [backup] = await Promise.all([
    p.waitForEvent('download'),
    p.locator('#exportAlternate').click(),
  ])
  const saved = unpackSave(await readFile(await backup.path(), 'utf8'))
  assert.equal(saved.money, JSON.parse(baseline).money)
  assert.equal(saved.time, JSON.parse(baseline).time)
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).money), 77)
  await enter()
  await p.evaluate(() => step(4))
  await pause()
  const probe = () =>
    p.evaluate(() => {
      const h = history.state?.teaRecovery
      const info = (raw) => raw && [JSON.parse(raw).money, JSON.parse(raw).time]
      return [
        info(localStorage.tea1),
        localStorage['tea1.write'],
        info(h?.raw),
        h?.writes,
        info(h?.conflict),
      ]
    })
  const before = await probe()
  await p.reload()
  const after = await probe()
  if (after[0]?.[0] !== 77) console.error('刷新前后', before, after)
  await p.locator('#restoreAlternate').click()
  const preview = p.locator('#saves output')
  assert.match(
    await preview.innerText(),
    /将载入第.*\d\d:\d\d.*待交 0 杯.*当前第.*77\.00/,
  )
  await p.locator('#cancelSave').click()
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).money), 77)
  await p.locator('#restoreAlternate').click()
  await press('#acceptSave')
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.tea1).money),
    saved.money,
  )
  assert.equal(await p.locator('#restoreAlternate').isVisible(), false)
  await p.locator('#restoreBeforeImport').click()
  await press('#acceptSave')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).money), 77)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
