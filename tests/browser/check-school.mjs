import { chromium } from 'playwright'
import { lessons } from '../../src/lessons.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const offline of [true, false]) {
    const p = await browser.newPage({
      viewport: offline
        ? { width: 1024, height: 600 }
        : { width: 1280, height: 800 },
    })
    p.setDefaultTimeout(12000)
    const errors = []
    const media = []
    p.on('request', (r) => {
      if (/^https?:/.test(r.url()) && (offline || r.resourceType() === 'media'))
        media.push(r.url())
    })
    p.on('pageerror', (e) => errors.push(e.message))
    if (offline) await p.context().setOffline(true)
    await p.goto(
      offline
        ? new URL('../../dist/你还是关店吧.html', import.meta.url).href
        : (process.env.TEA_TEST_URL ?? 'http://localhost:5173'),
    )
    const open = p.locator('#study'),
      movie = p.locator('#school video')
    await p.waitForSelector('canvas')
    assert.equal(media.length, 0)
    await open.click()
    const active = p.locator('#school nav [aria-pressed=true]')
    for (const [i, item] of lessons.entries()) {
      if (i) await p.locator('[data-forward]').click()
      await p.waitForFunction(() => {
        const v = document.querySelector('#school video')
        return v.readyState >= 2 && v.currentTime > 0 && !v.paused
      })
      assert.match(await active.textContent(), new RegExp(item.title))
      assert.equal(await movie.evaluate((v) => v.videoWidth), 768)
      assert.equal(
        await p.evaluate(() => document.pointerLockElement === null),
        true,
      )
      if (i === 1) await p.locator('#school input[type=checkbox]').check()
      if (i > 0) assert.equal(await movie.evaluate((v) => v.playbackRate), 0.5)
      if (i === 4 && !offline) await p.screenshot({ path: 'school-pot.jpg' })
    }
    const help = p.locator('[data-help]')
    const query = p.locator('#desk input')
    await help.click()
    assert.ok(await movie.evaluate((v) => v.paused))
    await query.fill('纯茶 没单')
    assert.match(await p.locator('#desk').innerText(), /等客人/)
    await query.fill('离柜 奶盒')
    assert.match(await p.locator('#desk').innerText(), /进柜只暂停计时/)
    await query.fill('计件器')
    assert.match(await p.locator('#desk').innerText(), /合计只交一杯/)
    await query.fill('贴错签')
    assert.match(await p.locator('#desk').innerText(), /持杯手点标签机换签，持签手点退签/)
    await query.fill('不会有的事')
    assert.match(await p.locator('#desk').innerText(), /没找到/)
    await query.fill('珍珠锅')
    await p.locator('#desk button').first().click()
    assert.equal(await p.locator('#lessonTitle').innerText(), lessons[4].title)
    assert.equal(await movie.evaluate((v) => v.playbackRate), 0.5)
    await help.click()
    await query.fill('取餐')
    if (offline) await p.screenshot({ path: 'counter-help.jpg', quality: 92 })
    await help.click()
    if (offline) assert.deepEqual(media, [])
    await p.keyboard.press('Escape')
    await p.waitForSelector('#school', { state: 'hidden' })
    await p.locator('#start').click()
    await p.waitForFunction(() => !!document.pointerLockElement && document.querySelector("#intro").style.display === "none")
    await p.waitForSelector('#coach:not([hidden]) strong')
    await p.keyboard.press('k')
    await p.waitForFunction(() => !document.pointerLockElement && document.querySelector('#school').open)
    assert.equal(await p.locator('#lessonTitle').innerText(), lessons[0].title)
    assert.match(await p.locator('#lessonCue').innerText(),/撕|拆|烧水/)
    const saved = await p.evaluate(()=>localStorage.tea1)
    if (offline) await p.screenshot({path:'first-lesson.jpg',quality:94})
    await p.locator('[data-forward]').click()
    assert.equal(await p.evaluate(()=>localStorage.tea1),saved)
    await p.locator('[data-return]').click()
    await p.waitForFunction(()=>!!document.pointerLockElement && document.querySelector("#intro").style.display === "none")
    await p.evaluate(() => {
      onmousemove({
        movementX: -Math.atan2(0.525, 1.675) / 0.002,
        movementY: (-0.065 - 0.43) / 0.002,
      })
    })
    await p.waitForFunction(() =>
      document.querySelector('#tips').textContent.includes('烧水'),
    )
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForFunction(title => document.querySelector("#study").textContent.includes(title), lessons[0].title)
    await open.click()
    assert.equal(await p.locator('#lessonTitle').innerText(), lessons[0].title)
    const shift = await p.evaluate(() => localStorage.tea1)
    await p.locator('[data-back]').click()
    await p.locator('[data-return]').click()
    assert.equal(await p.evaluate(() => localStorage.tea1), shift)
    assert.deepEqual(errors, [])
    console.log(offline ? '离线' : '网页', lessons.length, '节，暂停与返回通过')
    await p.close()
  }
} finally {
  await browser.close()
}
