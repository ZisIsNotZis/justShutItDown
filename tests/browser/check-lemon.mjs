import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
const rod = process.argv.includes('--rod')
const rush = process.argv.includes('--rush')
const motor = process.argv.includes('--motor')
const bulk = motor || rush || process.argv.includes('--bulk')
const sliced = (bulk && !rush) || process.argv.includes('--slice')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.locals = 2
  act(s, '下架melon', 0)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam);if(!window.shot&&s.hands.some(c=>c?.lemon&&c.foamUntil)){window.drawShop();window.shot=r.domElement.toDataURL("image/jpeg",.95)}',
      ),
    })
  })
  await p.reload()
  await enter()
  const off = await p.evaluate(() => {
    point(-0.465, 2.823, 3.08 - 3.14)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    window.drawShop()
    return read().book.off.lemon
  })
  console.log('菜单', off, await p.locator('#tips').innerText())
  await p.screenshot({ path: '/tmp/menu302.jpg' })
  assert.equal(off, false)
  if (bulk) {
    const dock = await p.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-3.82, 2.23, 3.08 - 3.015)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      click()
      step(24.1)
      window.drawShop()
      return read().citrusStock
    })
    console.log('后门', dock, await p.locator('#tips').innerText())
    await p.screenshot({ path: 'citrus-dock.jpg', quality: 94 })
    assert.equal(dock?.place, 'dock')
    const sink = await p.evaluate(() => {
      click()
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-3.53, 1.044, 0.32)
      click()
      step(0.4)
      window.drawShop()
      return read().citrusStock
    })
    console.log('水池', sink, await p.locator('#tips').innerText())
    await p.screenshot({ path: 'citrus-sink.jpg', quality: 94 })
    assert.equal(sink?.place, 'sink')
    await p.evaluate(() => {
      step(2.1)
      click()
      point(-1.91, 1.65)
      window.drawShop()
    })
    await p.screenshot({ path: 'citrus-carry.jpg', quality: 94 })
    const rack = await p.evaluate(() => {
      click()
      window.drawShop()
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      return read().citrusStock
    })
    console.log('上架', rack)
    assert.equal(rack?.place, 'rack')
  }
  if (motor) {
    const partial = await p.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-1.56, 1.65)
      onkeydown({ code: 'ShiftLeft' })
      click()
      click(2)
      onkeyup({ code: 'ShiftLeft' })
      step(0.52)
      window.drawShop()
      return read().citrus
    })
    assert.equal(partial.motor.left, 3)
    await p.screenshot({ path: 'motor-running.jpg', quality: 94 })
    await p.reload()
    await enter()
    const full = await p.evaluate(() => {
      point(-1.56, 1.65)
      point(-1.78, 1.1)
      click(2)
      if (!read().citrus.motor || !read().hands[1]) throw Error('运转中取杯失败')
      step(4)
      point(-1.56, 1.65)
      window.drawShop()
      return read().citrus
    })
    assert.equal(full.ready.length, 3)
    assert.equal(full.ready[0].until, partial.fruit.until)
    assert.ok(!full.motor)
    await p.screenshot({ path: 'motor-full.jpg', quality: 94 })
    await p.evaluate(() => onmousemove({ movementX: Math.PI / 0.002, movementY: 0 }))
  } else if (sliced) {
    const result = await p.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-1.56, 1.65)
      onmousedown({ button: 0 })
      step(0.67)
      window.drawShop()
      onmouseup()
      return read().citrus
    })
    console.log('切片中', result, await p.locator('#tips').innerText())
    await p.screenshot({ path: 'slice.jpg', quality: 94 })
    assert.ok(result.fruit.n > 1)
    await p.reload()
    await enter()
    const after = await p.evaluate(() => {
      point(-1.56, 1.65)
      onmousedown({ button: 0 })
      step(1.8)
      onmouseup()
      window.drawShop()
      return read().citrus
    })
    console.log('成盘', after)
    await p.screenshot({ path: 'sliced.jpg', quality: 94 })
    assert.equal(after.ready.length, 1)
    await p.evaluate(() =>
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 }),
    )
  }
  const initial = await p.evaluate(
    ({ rod, rush }) => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(2.34, 1.68, -0.296)
      click()
      step(27)
      click()
      if (!read().hands[1]) {
        point(-1.78, 1.1)
        click(2)
      }
      point(-2.7, 1.56, 0.594)
      click(2)
      point(-1.25, 1.65)
      click(2)
      if (rush) {
        const before = read()
        if (before.hands[1].lemon || before.ledger.flows.柠檬片)
          throw Error('前架有果，普通夹取不应拆包')
        onkeydown({ code: 'ShiftLeft' })
        click(2)
        onkeyup({ code: 'ShiftLeft' })
        if (!read().hands[1].lemon) throw Error('急单拆包失败')
      }
      point(1.1, 1.1)
      click(2)
      if (rod) {
        point(-1.4, 0.94, 0.42)
        click(2)
        point(-0.92, 1.44, 0.045)
        click()
        point(-1.4, 1.055, 0.42)
        onmousedown({ button: 0 })
        step(0.61)
        onmouseup()
        onkeydown({ code: 'KeyQ' })
        onkeyup({ code: 'KeyQ' })
        window.drawShop()
        return read().slots[5]
      }
      point(-1.1, 1.285)
      onmousedown({ button: 2 })
      step(0.72)
      onmouseup()
      point(-0.945, 1.65)
      window.drawShop()
      return read().hands[1]
    },
    { rod, rush },
  )
  console.log('中心锤', initial, await p.locator('#tips').innerText())
  await p.screenshot({ path: 'lemon-bench.jpg', quality: 94 })
  assert.equal(initial?.label?.drink, 'lemon')
  assert.equal(initial.juice, 2)
  await p.reload()
  await enter()
  const peel = await p.evaluate((rod) => {
    if (rod) {
      point(-1.4, 1.055, 0.42)
      onmousedown({ button: 0 })
      step(0.27)
      onmouseup()
      window.drawShop()
      point(-0.92, 1.44, 0.045)
      click()
      point(-1.4, 1.055, 0.42)
      click(2)
      return read().hands[1]
    }
    point(-0.945, 1.65)
    onmousedown({ button: 2 })
    step(0.259)
    window.drawShop()
    onmouseup()
    return read().hands[1]
  }, rod)
  console.log('沿壁', peel.zest)
  await p.screenshot({ path: 'lemon-rim.jpg', quality: 94 })
  assert.equal(peel.zest, 2)
  const trail = await followGuide(p, false, false, 640, initial.label.id)
  const result = await p.evaluate(() => read())
  console.log('出杯', result.served, result.ledger.flows, trail.slice(-6))
  assert.equal(result.served, 1)
  assert.equal(result.ledger.flows.柠檬片, sliced ? undefined : -120)
  if (motor) {
    assert.equal(result.ledger.flows.设备, -2400)
    assert.equal(result.citrus.ready.length, 2)
    assert.equal(result.ledger.motorLoads, 3)
  }
  if (bulk) {
    assert.equal(result.ledger.flows.整筐柠檬, -200)
    assert.equal(result.ledger.flows.净柠檬, undefined)
    assert.equal(result.citrusStock.count, rush ? 4 : motor ? 1 : 3)
  } else if (sliced) assert.equal(result.ledger.flows.净柠檬, -80)
  assert.equal(result.ledger.flows.售茶, 800)
  await writeFile(
    'lemon-finish.jpg',
    Buffer.from((await p.evaluate(() => window.shot)).split(',')[1], 'base64'),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
