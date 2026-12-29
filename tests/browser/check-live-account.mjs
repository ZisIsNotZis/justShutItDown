import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { liveAccount } from '../../src/live-account.js'
import { act, tick } from '../../src/shop.js'
import { money } from '../../src/cash.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const account = p.locator('#balance')
  const frame = () => p.evaluate(() => step(0.06))
  const key = async (k) => {
    await p.keyboard.press(k)
    await frame()
    return account.innerText()
  }
  await followGuide(p, false)
  const s = await p.evaluate(() => read())
  assert.equal(s.served, 1)
  console.log(liveAccount(s))
  await p.evaluate(() => step(7))
  assert.match(await p.locator('#receipt').innerText(), /按住 B/)
  await p.reload()
  await enter()
  await p.keyboard.down('b')
  await frame()
  const net = liveAccount(await p.evaluate(() => read())).net
  const slip = await account.innerText()
  assert.ok(slip.includes(money(net)))
  assert.match(slip, /还差 2 杯/)
  assert.match(slip, /开早顺序[\s\S]*首笔交付/)
  await p.screenshot({ path: 'live-account.jpg', quality: 94 })
  assert.match(await key('ArrowUp'), /连麦记录/)
  assert.match(await key('ArrowDown'), /当班试算单/)
  await p.keyboard.up('b')
  await frame()
  await p.keyboard.press('c')
  await followGuide(p, true)
  const d = await p.evaluate(() => read().history[0])
  console.log('日结', d.net, d.flows)
  assert.equal(d.net, net)
  await key('Enter')
  await p.keyboard.down('b')
  await frame()
  assert.doesNotMatch(await account.innerText(), /当班试算单/)
  assert.match(await key('0'), /第 2 天[\s\S]*当班试算单/)
  assert.match(await account.innerText(), /早班小票[\s\S]*还剩/)
  assert.doesNotMatch(await key('ArrowDown'), /当班试算单/)
  await p.keyboard.up('b')
  // Branch the actual first delivery. Only the stock movements are injected.
  // Wait for pause to finish saving before installing the test branch.
  // Verify both the input snapshot and the loaded game before reading B.
  async function reopenSlip() {
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForFunction(() => !document.pointerLockElement, null, { polling: 50 })
    await p.evaluate((state) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, s)
    await p.reload()
    const initial = await p.evaluate(() => JSON.parse(localStorage.tea1))
    assert.equal(initial.time, s.time)
    assert.equal(initial.ice.bin, s.ice.bin)
    await enter()
    const loaded = await p.evaluate(() => read())
    assert.equal(loaded.ice.bin, s.ice.bin)
    assert.ok(Math.abs(loaded.time - s.time) < 0.3, [loaded.time, s.time].join(' / '))
    await p.keyboard.down('b')
    await frame()
    return account.innerText()
  }
  act(s, '撤冰清洗', 0)
  tick(s, 2)
  const shortage = await reopenSlip()
  assert.match(shortage, /冰盒少 2 份冰/)
  assert.doesNotMatch(shortage, /净现金到/)
  await p.screenshot({ path: 'first-shortfall.jpg', quality: 94 })
  await p.keyboard.up('b')
  act(s, '四份冰', 0)
  const poured = act(s, '加冰', 0)
  assert.equal(s.ice.bin, 4, poured)
  tick(s, s.fruitDates[0] - s.time - 1)
  assert.match(await reopenSlip(), /假如再卖 2 杯/)
  await p.evaluate(() => step(1.2))
  assert.match(await account.innerText(), /切瓜到期/)
  assert.doesNotMatch(await account.innerText(), /净现金到/)
  await p.keyboard.up('b')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
