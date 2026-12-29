import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(new URL('../../dist/你还是关店吧.html', import.meta.url).href)
  await page.waitForSelector('canvas')
  const sizes = [
    [1280, 720],
    [1024, 600],
    [960, 540],
    [860, 540],
    [800, 450],
    [540, 320],
    [390, 844],
    [640, 360],
  ]
  async function checkLayout(opening) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const bad = await page.evaluate((opening) => {
        const article = document.querySelector('#intro article')
        const errors = []
        if (article.scrollWidth > article.clientWidth + 1)
          errors.push('横向溢出')
        if (opening && innerWidth >= 860 && innerHeight >= 540 &&
            article.scrollHeight > article.clientHeight + 1)
          errors.push('初次进店要滚动')
        const ids = ['start']
        if (opening && innerWidth >= 640) ids.push('openingCue', 'bet', 'study')
        for (const id of ids) {
          const el = document.getElementById(id)
          const b = el.getBoundingClientRect()
          for (const x of [b.x + 6, b.right - 6])
            for (const y of [b.y + 6, b.bottom - 6])
              if (!el.contains(document.elementFromPoint(x, y))) errors.push(id)
        }
        return errors
      }, opening)
      assert.deepEqual(bad, [], width + '×' + height + ' ' + bad.join(' '))
      if (opening && [1280, 640].includes(width))
        await page.screenshot({ path: 'entry-' + width + '.jpg', quality: 94 })
    }
  }
  await checkLayout(true)
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'start')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#coach.glance, #entryError:not([hidden])')
  assert.deepEqual(await page.locator('#entryError:visible').allTextContents(), [])
  assert.ok(await page.evaluate(() => !!document.pointerLockElement))
  await page.keyboard.press('t')
  await page.waitForSelector('#coach.aligned')
  for (let i = 0; i < 3; i++) {
    await page.mouse.down()
    await page.mouse.up()
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r())),
    )
  }
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForSelector('#resume')
  const saved = await page.evaluate(() => JSON.parse(localStorage.tea1))
  assert.ok(saved.boiler.on)
  assert.ok(!saved.cartons.烧水机)
  await page.reload()
  await page.waitForSelector('#resume')
  await checkLayout(false)
  assert.ok(!(await page.locator('#openingCue').isVisible()))
  await page.screenshot({ path: 'entry-resume.jpg', quality: 94 })
  // Reject exactly one request on the restored shift. The second click
  // must still acquire a real lock and leave the saved counter intact.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    canvas.requestPointerLock = () => {
      delete canvas.requestPointerLock
      return Promise.reject(new DOMException('test', 'NotAllowedError'))
    }
  })
  await page.locator('#start').click()
  await page.waitForSelector('#entryError:visible')
  assert.match(await page.locator('#entryError').innerText(), /鼠标没锁住/)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.tea1).time), saved.time)
  await page.locator('#start').click()
  await page.waitForFunction(() => !!document.pointerLockElement)
  await page.waitForSelector('#entryError', {state:'hidden'})
  await page.evaluate(() => document.exitPointerLock())
  await page.close()

  // New offline shop in a browser where pointer lock is entirely unavailable.
  const free = await browser.newPage({ viewport: { width: 960, height: 600 } })
  free.on('pageerror', e => errors.push(e.message))
  await free.context().setOffline(true)
  await free.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined
  })
  await free.goto(new URL('../../dist/你还是关店吧.html', import.meta.url).href)
  const start = free.locator('#start')
  const savedShop = () => free.evaluate(() => JSON.parse(localStorage.tea1))
  const enterFree = async () => {
    await start.click()
    await free.waitForSelector('#intro', { state: 'hidden' })
    assert.equal(await free.evaluate(() => document.pointerLockElement), null)
  }
  await free.waitForSelector('canvas')
  await start.click()
  await free.waitForSelector('#entryError:visible')
  await free.keyboard.press('Space')
  assert.ok(await free.locator('#freeLook').isChecked())
  await free.screenshot({ path: 'entry-free.jpg', quality: 94 })
  await enterFree()
  await free.waitForSelector('#coach.glance')
  await free.keyboard.press('t')
  await free.waitForSelector('#coach.aligned')
  for (const key of [',', '.', ',']) await free.keyboard.press(key)
  await free.keyboard.press('Escape')
  await free.waitForSelector('#resume')
  const heated = await savedShop()
  assert.ok(heated.boiler.on)
  assert.ok(!heated.cartons.烧水机)
  await free.reload()
  await free.waitForSelector('#resume')
  assert.ok(await free.locator('#freeLook').isChecked())
  await enterFree()
  await free.mouse.move(100, 100)
  await free.mouse.move(800, 400)
  await free.keyboard.press('Escape')
  const still = await savedShop()
  assert.deepEqual(still.stance, heated.stance)
  await enterFree()
  await free.mouse.move(300, 240)
  await free.mouse.down({ button: 'middle' })
  await free.mouse.move(400, 200, { steps: 5 })
  await free.mouse.up({ button: 'middle' })
  await free.keyboard.press('Escape')
  const turned = await savedShop()
  assert.ok(Math.abs(turned.stance.yaw - still.stance.yaw + 0.2) < 0.001)
  assert.ok(Math.abs(turned.stance.pitch - still.stance.pitch - 0.08) < 0.001)
  await enterFree()
  await free.keyboard.down('ArrowRight')
  await free.keyboard.down('.')
  await free.evaluate(() => window.dispatchEvent(new Event('blur')))
  await free.waitForSelector('#resume')
  const blurred = await savedShop()
  assert.ok(blurred.stance.yaw < turned.stance.yaw)
  await enterFree()
  await free.keyboard.up('ArrowRight')
  await free.keyboard.up('.')
  await free.keyboard.down('b')
  await free.keyboard.down('ArrowUp')
  await free.keyboard.up('b')
  await free.evaluate(() => new Promise(resolve => requestAnimationFrame(() =>
    requestAnimationFrame(() => resolve()))))
  await free.keyboard.up('ArrowUp')
  await free.keyboard.press('Escape')
  assert.deepEqual((await savedShop()).stance, blurred.stance)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
