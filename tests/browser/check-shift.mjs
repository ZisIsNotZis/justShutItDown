import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { coopStore } from '../../src/coop-store.js'
import { asSeat } from '../../src/coop.js'
import { act } from '../../src/shop.js'

const dir = await mkdtemp(join(tmpdir(), 'shift-'))
const host = fileURLToPath(new URL('../../dist/双人开店.mjs', import.meta.url))
const shared = join(dir, '两人.json')
const single = join(dir, '一个人.json')
function convert(flag, from, to) {
  execFileSync(process.execPath, [host, flag, from, '--out', to], {
    cwd: dir,
    timeout: 10000,
  })
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  process.env.TEA_TEST_URL = new URL(
    '../../dist/你还是关店吧.html',
    import.meta.url,
  ).href
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(8000)
  const original = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    step(0.2)
    document.exitPointerLock()
    return read()
  })
  assert.ok(original.hands[0])
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.click('#exportSave'),
  ])
  convert('--to-coop', await download.path(), shared)
  const store = coopStore(shared)
  const s = store.world
  assert.deepEqual(s.hands, original.hands)
  assert.equal(s.positions[0].x, original.stance.x)
  asSeat(s, 1, () => {
    act(s, '取杯', 1)
    act(s, 8, 1)
  })
  assert.ok(s.slots[8])
  assert.ok(store.save())
  convert('--to-solo', shared, single)
  await p.locator('#saves input').setInputFiles(single)
  await Promise.all([p.waitForEvent('load'), p.click('#acceptSave')])
  await enter()
  const back = await p.evaluate(() => read())
  assert.deepEqual(back.hands, original.hands)
  assert.deepEqual(back.slots[8], s.slots[8])
  assert.equal(back.money, 29.4)
  assert.equal(back.stance.x, original.stance.x)
  assert.equal(back.partner, undefined)
  assert.deepEqual(JSON.parse(await readFile(shared)).partner.hands, [
    null,
    null,
  ])
  assert.deepEqual(errors, [])
  console.log(
    '离线单机取杯导出，主机二号位补杯，载回单机保留手上杯、台面杯和两笔杯材',
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
