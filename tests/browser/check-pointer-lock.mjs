import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    // Simulate an older implementation that neither returns a promise nor
    // emits pointerlockerror when its request silently stalls.
    window.__realPointerLock = HTMLCanvasElement.prototype.requestPointerLock
    HTMLCanvasElement.prototype.requestPointerLock = function () {}
  })
  await page.goto(new URL('../../dist/你还是关店吧.html', import.meta.url).href)
  await page.waitForSelector('canvas')
  await page.locator('#start').click()
  await page.waitForSelector('#entryError:visible', { timeout: 7000 })
  assert.match(await page.locator('#entryError').innerText(), /仍未确认鼠标锁定/)
  assert.equal(await page.locator('#intro').isVisible(), true)

  // A promise that never settles is still pending, not a denial. It gets
  // the same actionable guidance without blocking the free-look choice.
  const pending = await browser.newPage()
  await pending.context().setOffline(true)
  await pending.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => new Promise(() => {})
  })
  await pending.goto(new URL('../../dist/你还是关店吧.html', import.meta.url).href)
  await pending.waitForSelector('canvas')
  await pending.locator('#start').click()
  await pending.waitForSelector('#entryError:visible', { timeout: 7000 })
  assert.match(await pending.locator('#entryError').innerText(), /仍未确认鼠标锁定/)
  await pending.close()

  // Use the real browser lock API, then make the user's free-look choice
  // before the browser's asynchronous lock-change event is delivered.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const nativeRequest = window.__realPointerLock
    canvas.requestPointerLock = function () {
      const result = nativeRequest.call(this)
      const toggle = document.querySelector('#freeLook')
      toggle.checked = true
      toggle.dispatchEvent(new Event('change'))
      return result
    }
  })
  await page.locator('#start').click()
  await page.waitForFunction(() => document.querySelector('#freeLook').checked)
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => document.pointerLockElement), null)
  assert.equal(await page.locator('#intro').isVisible(), true)
  assert.equal(await page.locator('#entryError').isVisible(), false)

  // Repeat while the free-look shift is already running. A late lock must
  // be released without pausing or replacing that active shift.
  await page.locator('#start').click()
  await page.waitForSelector('#intro', { state: 'hidden' })
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    let locked = true
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked ? canvas : null })
    document.exitPointerLock = () => {
      locked = false
      document.dispatchEvent(new Event('pointerlockchange'))
    }
    document.dispatchEvent(new Event('pointerlockchange'))
    window.__lateLockReleased = !locked
  })
  assert.equal(await page.evaluate(() => window.__lateLockReleased), true)
  assert.equal(await page.locator('#intro').isVisible(), false)
  assert.equal(await page.locator('#entryError').isVisible(), false)
} finally {
  await browser.close()
}
