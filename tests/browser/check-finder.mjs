import { rush } from '../../tools/sim/simulate-party.mjs'
import { openShop } from './browser-fixture.mjs'
import { sportsMorning } from '../../tools/sim/simulate-sports.mjs'
import { act, tick, fresh } from '../../src/shop.js'
import { clipId, clips } from '../../src/labels.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = sportsMorning()
  s.book.office = { qty: 100, take: 100 }
  s.money = 300
  for (const id of [
    '上架melon',
    '接单开关',
    '接单开关',
    '急单先印',
    '大口阀',
    '定量壶嘴',
    '读签秤',
  ])
    act(s, id, 0)
  tick(s, 22)
  const [sport, office] = s.book.queue
  for (const [i, o] of [
    [3, sport],
    [4, office],
    [5, sport],
    [6, office],
    [7, office],
    [10, sport],
  ]) {
    act(s, '取杯', 0)
    act(s, clipId(clips(s).find((l) => l.first.id === o.id).first), 0)
    act(s, i, 0)
    assert.equal(s.slots[i].label.id, o.id)
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const frame = () => p.evaluate(() => step(0.05))
  const key = async (n) => {
    await p.keyboard.down('Tab')
    await frame()
    await p.keyboard.press(String(n))
    await frame()
    await p.keyboard.up('Tab')
    await frame()
  }
  const receipt = p.locator('#receipt')
  await key(1)
  await p.evaluate(() => point(-1.4, 1.02, 0.42))
  console.log(await receipt.innerText())
  assert.match(await receipt.innerText(), /夹上 21 张.*左2 右1/)
  await p.screenshot({ path: 'find-pads.jpg', quality: 94 })
  await key(2)
  assert.match(await receipt.innerText(), /夹上 97 张.*左3 右0/)
  await p.evaluate(() => point(-2.7, 1.814, 0.56))
  await p.screenshot({ path: 'find-paper.jpg', quality: 94 })
  const bundle = await p.evaluate(() => {
    click()
    return read().hands[0]
  })
  assert.equal(bundle.strip.length, 5)
  assert.ok(bundle.strip.every((l) => l.id === office.id))
  assert.match(await receipt.innerText(), /夹上 92 张/)
  await p.keyboard.down('Tab')
  await frame()
  const audit = await receipt.innerText()
  console.log(audit.slice(0,400))
  assert.match(audit, /未读到 4–8 号 · 西瓜茉莉/)
  assert.match(audit, /左秤 1–3 号/)
  assert.match(audit, /签夹 9–100 号/)
  await p.screenshot({ path: 'ticket-audit.jpg', quality: 94 })
  await p.keyboard.up('Tab')
  await frame()
  await key(0)
  assert.doesNotMatch(await receipt.innerText(), /夹上/)
  await key(1)
  await p.evaluate(() => {
    point(-2.04, 1.06, 0.42)
    click(2)
  })
  assert.match(await receipt.innerText(), /左1 右1/)
  await p.reload()
  await enter()
  await frame()
  assert.doesNotMatch(await receipt.innerText(), /夹上/)
  assert.equal(await p.evaluate(() => read().hands[1].label.id), sport.id)
  const pair = fresh()
  act(pair, '急单先印', 0)
  act(pair, '接单开关', 0)
  tick(pair, 24)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, pair)
  await p.reload()
  await enter()
  await p.evaluate(() => point(-2.7, 1.814, 0.56))
  await p.keyboard.down('Tab')
  await frame()
  assert.match(await receipt.innerText(), /〔1〕#1/)
  await p.evaluate(() => step(27 - read().time))
  assert.match(await receipt.innerText(), /〔2〕#2[^]*〔1〕#1/)
  await p.keyboard.press('1')
  await p.keyboard.up('Tab')
  await frame()
  assert.match(await receipt.innerText(), /找 #1 · 夹上 1 张/)
  const first = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(first.hands[0].strip[0].id, 1)
  await frame()
  const empty = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(empty.hands[1], null)
  assert.equal(empty.printer.roll[0].id, 2)
  await key(0)
  assert.equal(
    await p.evaluate(() => {
      click(2)
      return read().hands[1].strip[0].id
    }),
    2,
  )
  // The hardware and paper order are identical. Only the local filter differs.
  const mixed = rush()
  act(mixed, '急单先印', 0)
  assert.equal(clips(mixed).length, 13)
  for (const filtered of [false, true]) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, mixed)
    await p.reload()
    await enter()
    await p.evaluate(() => point(-2.7, 1.814, 0.56))
    if (filtered) {
      await key(2)
      assert.match(await receipt.innerText(), /找 #14 · 夹上 12 张/)
    }
    const turns = await p.evaluate(() => {
      for (let i = 0; i < 13; i++) {
        const text = document.querySelector('#tips').innerText
        if (/#14 .*茉莉纯茶 去冰/.test(text)) return i
        dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
        step(0.04)
      }
      return document.querySelector('#tips').innerText
    })
    console.log({ filtered, turns })
    assert.equal(turns, filtered ? 1 : 5)
    if (filtered) await p.screenshot({ path: 'find-148.jpg', quality: 94 })
    const strip = await p.evaluate(() => {
      click()
      return read().hands[0].strip
    })
    assert.deepEqual(
      strip.map((l) => [l.id, l.n, l.drink, l.ice]),
      [5, 6, 7, 8].map((n) => [14, n, 'jasmine', false]),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
