import { fresh, act } from './src/shop.js'
import { unpackSave } from './src/saves.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { mkdtemp, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const dir = await mkdtemp(join(tmpdir(), 'tea-file-'))
try {
  const file = join(dir, '离线 试玩.html')
  const dist = new URL('./dist/', import.meta.url)
  const pack = unzipSync(await readFile(new URL('你还是关店吧-试玩.zip', dist)))
  const names = ['你还是关店吧.html', '双人开店.mjs', '开店前读我.txt', '验收/双百杯开工.json']
  assert.deepEqual(Object.keys(pack).sort(), names.sort())
  for (const name of names) {
    const path = new URL(name, name === '开店前读我.txt' ? import.meta.url : dist)
    assert.ok((await readFile(path)).equals(pack[name]), name)
  }
  await writeFile(file, pack['你还是关店吧.html'])
  const trialFile = process.argv.includes('--joint-save')
    ? '双百杯开工.json' : join(dir, '双百杯开工.json')
  if (!process.argv.includes('--joint-save'))
    await writeFile(trialFile, pack['验收/双百杯开工.json'])
  const url = pathToFileURL(file).href
  const errors = [],
    external = []
  async function page() {
    const p = await browser.newPage({ viewport: { width: 1024, height: 600 } })
    p.setDefaultTimeout(12000)
    await p.context().setOffline(true)
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) external.push(r.url())
    })
    p.on('pageerror', (e) => errors.push(e.message))
    return p
  }
  const p = await page()
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const raf = window.requestAnimationFrame.bind(window)
    window.shopFrames = 0
    window.requestAnimationFrame = (fn) =>
      raf((time) => {
        window.shopFrames++
        fn(time)
      })
    window.testFrame = raf
    window.draws = 0
    for (const name of [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
    ]) {
      const draw = gl[name]
      gl[name] = function (...args) {
        if (this.canvas.parentNode === document.body) window.draws++
        return draw.apply(this, args)
      }
    }
    const lock = HTMLCanvasElement.prototype.requestPointerLock
    HTMLCanvasElement.prototype.requestPointerLock = function () {
      HTMLCanvasElement.prototype.requestPointerLock = lock
      return Promise.reject(new Error('模拟暂时拒绝'))
    }
  })
  await p.goto(url)
  await p.waitForSelector('canvas')
  async function checkStill(previous = 0) {
    await p.waitForFunction((n) => window.draws > n, previous)
    const measured = await p.evaluate(async () => {
      await new Promise(window.testFrame)
      const before = window.draws
      const calls = window.shopFrames
      for (let i = 0; i < 12; i++) await new Promise(window.testFrame)
      return [before, window.draws, window.shopFrames - calls]
    })
    assert.equal(measured[0], measured[1], '暂停后仍在绘制门店')
    assert.equal(measured[2], 0, '静止画面仍在请求动画帧')
    return measured[1]
  }
  let resting = await checkStill()
  await p.setViewportSize({ width: 1040, height: 620 })
  resting = await checkStill(resting)
  await p.keyboard.press('v')
  resting = await checkStill(resting)
  await p.keyboard.press('v')
  resting = await checkStill(resting)
  const start = p.getByRole('button', { name: '签了，开店！' })
  await p.locator('#intro footer').click()
  await start.click({ button: 'right' })
  assert.equal(await p.locator('#entryError').isVisible(), false)
  assert.equal(await p.evaluate(() => document.pointerLockElement), null)
  await start.focus()
  await p.keyboard.press('Enter')
  await p.waitForSelector('#entryError')
  assert.match(await p.locator('#entryError').innerText(), /鼠标/)
  await p.locator('#start').click()
  await p.waitForFunction(() => document.pointerLockElement)
  await p.waitForFunction(
    () => JSON.parse(localStorage.tea1 || 'null')?.time > 0,
  )
  const activeDraws = await p.evaluate(() => window.draws)
  assert.ok(activeDraws > resting)
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#exportSave')
  await checkStill(activeDraws)
  assert.equal(await p.locator('#entryError').isVisible(), false)
  const [download] = await Promise.all([
    p.waitForEvent('download'),
    p.click('#exportSave'),
  ])
  const buffer = await readFile(await download.path())
  const world = await p.evaluate(() => JSON.parse(localStorage.tea1))
  const automatic = p.locator('#adaptive')
  assert.equal(await automatic.isChecked(), false)
  await automatic.check()
  assert.match(await p.innerText('#quality'), /自动/)
  const edgeSetting = p.locator('#edges')
  const smoothing = () => p.evaluate(() =>
    document.querySelector('canvas').getContext('webgl2').getContextAttributes().antialias)
  const initial = await smoothing()
  assert.ok(await edgeSetting.isChecked())
  await edgeSetting.uncheck()
  assert.match(await p.innerText('#edgeNote'), /下次打开.*关闭/)
  assert.equal(await smoothing(), initial)
  await p.reload()
  await p.waitForSelector('canvas')
  assert.ok(await automatic.isChecked())
  assert.match(await p.innerText('#quality'), /自动 · 100%/)
  await p.keyboard.press('v')
  assert.equal(await automatic.isChecked(), false)
  assert.equal(await p.locator('canvas[data-engine]').evaluate(c => c.width), 780)
  assert.equal(await smoothing(), false)
  assert.equal(await edgeSetting.isChecked(), false)
  await edgeSetting.check()
  assert.match(await p.innerText('#edgeNote'), /下次打开.*开启/)
  await p.reload()
  await p.waitForSelector('canvas')
  assert.equal(await automatic.isChecked(), false)
  assert.match(await p.innerText('#quality'), /流畅 · 75%/)
  assert.equal(await smoothing(), initial)
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.tea1)), world)
  const q = await page()
  await q.goto(url)
  await q.waitForSelector('canvas')
  await q
    .locator('#saves input')
    .setInputFiles({ name: '转店.json', mimeType: 'application/json', buffer })
  await Promise.all([q.waitForEvent('load'), q.click('#acceptSave')])
  assert.deepEqual(await q.evaluate(() => JSON.parse(localStorage.tea1)), world)
  {
    const career = () => q.evaluate(() => [localStorage.tea1, localStorage['tea1.beforeImport']])
    const enterTrial = async (button) => {
      const saved = await career()
      await Promise.all([q.waitForEvent('load'), q.click(button)])
      await q.waitForSelector('#returnShop')
      const seed = await q.evaluate(() => JSON.parse(history.state.teaPractice))
      assert.equal(await q.isVisible('#saves'), false)
      await q.check('#freeLook')
      await q.click('#start')
      await q.waitForSelector('#intro', { state: 'hidden' })
      // H toggles first-day guidance off. Shift+H always enables guidance.
      await q.keyboard.press('Shift+h')
      await q.waitForSelector('#coach strong')
      await q.keyboard.press('Escape')
      await q.waitForSelector('#returnShop')
      await Promise.all([q.waitForEvent('load'), q.click('#trial')])
      await q.waitForFunction(() => !!history.state.lastTrial)
      await q.waitForSelector('#returnShop')
      assert.deepEqual(await q.evaluate(() => JSON.parse(history.state.teaPractice)), seed)
      assert.deepEqual(await career(), saved)
      await Promise.all([q.waitForEvent('load'), q.click('#returnShop')])
      await q.waitForSelector('#loadSave')
      assert.deepEqual(await career(), saved)
      return seed
    }
    await q.locator('#saves input').setInputFiles(trialFile)
    const sample = await enterTrial('#sampleSave')
    assert.equal(sample.day, 7)
    assert.equal(sample.printer.roll.length, 200)
    await q.locator('#saves input').setInputFiles(trialFile)
    await q.waitForSelector('#acceptSave')
    assert.match(await q.innerText('#saves output'), /第 7 天.*待交 200 杯/)
    await Promise.all([q.waitForEvent('load'), q.click('#acceptSave')])
    await q.waitForSelector('#restoreBeforeImport')
    const rush = await q.evaluate(() => JSON.parse(localStorage.tea1))
    assert.equal(rush.printer.roll.length, 200)
    assert.ok(rush.staff.active && rush.prepper.receive)
    // A simulated shift has no camera yet. Compare against the first
    // normal autosave, and verify that only the spawn pose was added.
    await q.waitForFunction(() => !!JSON.parse(localStorage.tea1).stance)
    assert.deepEqual(JSON.parse((await career())[0]), {
      ...rush, stance: { x: 0, z: 1.54, yaw: 0, pitch: -0.43 },
    })
    const freshTrial = await enterTrial('#freshTrial')
    assert.equal(freshTrial.day, 1)
    assert.equal(freshTrial.time, 0)
    assert.deepEqual(freshTrial.cartons, { 烧水机: 2, 珍珠锅: 2 })
    await q.click('#restoreBeforeImport')
    await Promise.all([q.waitForEvent('load'), q.click('#acceptSave')])
    assert.deepEqual(await q.evaluate(() => JSON.parse(localStorage.tea1)), world)
  }
  // Finished transfer contexts must not keep drawing while testing GPU recovery.
  await Promise.all([p.context().close(), q.context().close()])
  // Real GPU context loss while a cup is filling, including an offline
  // backup taken while WebGL is unavailable and a second loss after restart.
  const interrupted = await page()
  const filling = fresh()
  filling.tea = 2000
  filling.teaDate = 300
  for (const id of ['取杯', 1, '茶阀']) act(filling, id, 0)
  assert.ok(filling.open)
  await interrupted.addInitScript((w) => {
    localStorage.tea1 = JSON.stringify(w)
  }, filling)
  await interrupted.goto(url)
  const saved = () => interrupted.evaluate(() => JSON.parse(localStorage.tea1))
  let previous = 0
  for (const round of [1, 2]) {
    await interrupted.click('#start')
    await interrupted.waitForFunction(
      (t) =>
        document.pointerLockElement && JSON.parse(localStorage.tea1).time > t,
      previous,
    )
    await interrupted.evaluate(() => {
      window.ext = document
        .querySelector('canvas')
        .getContext('webgl2')
        .getExtension('WEBGL_lose_context')
      ext.loseContext()
    })
    await interrupted.waitForFunction(
      () =>
        !document.pointerLockElement &&
        document.querySelector('#entryError').textContent.includes('已暂停'),
    )
    const frozen = await saved()
    assert.ok(frozen.slots[1].tea > 0 && frozen.open)
    assert.equal(await interrupted.locator('#start').isVisible(), false)
    await interrupted.click('#entryError')
    assert.ok(await interrupted.evaluate(() => !document.pointerLockElement))
    if (round === 1) {
      await interrupted.screenshot({
        path: 'interrupted-shift.jpg',
        quality: 92,
      })
      const [copy] = await Promise.all([
        interrupted.waitForEvent('download'),
        interrupted.click('#exportSave'),
      ])
      const recovered = unpackSave(await readFile(await copy.path(), 'utf8'))
      assert.equal(recovered.time, frozen.time)
      assert.deepEqual(recovered.slots[1], frozen.slots[1])
    }
    await interrupted.waitForTimeout(1100)
    assert.deepEqual(await saved(), frozen)
    await interrupted.evaluate(() => ext.restoreContext())
    await interrupted.waitForFunction(() =>
      document.querySelector('#entryError').textContent.includes('画面已恢复'),
    )
    assert.equal(await interrupted.locator('#start').isVisible(), true)
    assert.deepEqual(await saved(), frozen)
    previous = frozen.time
  }
  // Simulate the visibility event without changing the browser running
  // the other acceptance tests. It must not resume when visible again.
  await interrupted.click('#start')
  await interrupted.waitForFunction(() => !!document.pointerLockElement)
  await interrupted.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await interrupted.waitForFunction(() => !document.pointerLockElement)
  const hidden = await saved()
  await interrupted.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await interrupted.waitForTimeout(1100)
  assert.deepEqual(await saved(), hidden)
  assert.equal(await interrupted.locator('#start').isVisible(), true)
  await interrupted.close()
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  const blocked = await page()
  const failure = await blocked.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (id, ...args) {
      return id === 'webgl2' ? null : get.call(this, id, ...args)
    }
  })
  await blocked.goto(url)
  await blocked.waitForSelector('#entryError')
  assert.match(await blocked.innerText('#entryError'), /WebGL 2/)
  assert.equal(await blocked.locator('#start').isVisible(), false)
  assert.equal(await blocked.locator('#exportSave').isVisible(), true)
  await failure.dispose()
  await Promise.all([
    blocked.waitForEvent('load'),
    blocked.click('#retryGraphics'),
  ])
  await blocked.waitForSelector('canvas, #entryError:not([hidden])')
  assert.deepEqual(
    await blocked.locator('#entryError:visible').allTextContents(),
    [],
  )
  await blocked.click('#start')
  await blocked.waitForFunction(() => document.pointerLockElement)
  console.log(
    '静止菜单停绘与唤醒、两次断画面暂停与导出、重试启动、离线启动、鼠标锁定重试、重载、跨浏览器上下文恢复与缺少 WebGL 2 提示通过',
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
