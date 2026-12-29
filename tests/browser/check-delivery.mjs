import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 100
  s.ledger.opening = 10000
  for (const id of ['装备料屏', '货架感应', '回订单', '订奶']) act(s, id, 0)
  tick(s, 6)
  act(s, '订瓜', 0)
  act(s, '订茶', 0)
  act(s, '订干珠', 0)
  act(s, '订杯', 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    const out = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (t) {
      out.push([this.frequency.value, t])
      return start.call(this, t)
    }
    point(-2.62, 0.99, 0)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(15)
    const before = document.querySelector('#tips').textContent
    step(2.1)
    return { before, after: document.querySelector('#tips').textContent, out }
  })
  console.log(result)
  await p.screenshot({ path: 'delivery-bell.jpg', quality: 94 })
  assert.doesNotMatch(result.before, /到货铃/)
  assert.match(
    result.after,
    /茶包到收茶台.*鲜奶到台下冷柜.*瓜箱到后门.*干珠到制冰机旁.*空杯到收茶台上层/,
  )
  assert.deepEqual(
    result.out.map((v) => v[0]),
    [659, 988, 880, 659, 880, 392, 262, 494, 494, 740, 784, 1047, 784],
  )
  await p.evaluate(() => step(4))
  assert.doesNotMatch(await p.locator('#tips').textContent(), /到货铃/)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.4))
  assert.doesNotMatch(await p.locator('#tips').textContent(), /到货铃/)
  const collected = await p.evaluate(() => {
    onmousemove({ movementX: read().stance.yaw / 0.002, movementY: 0 })
    step(0.02)
    point(-1.52, 0.817, 3.08 - 2.887)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    click()
    point(-1.52, 0.55, 3.08 - 2.767)
    click(2)
    return read()
  })
  assert.deepEqual(
    collected.hands.map((c) => c?.tool),
    ['茶盒', '奶盒'],
  )
  assert.equal(collected.dairy.dock.length, 1)
  assert.deepEqual(errors, [])
  // Produce the dashboard sample with the same Web Audio envelope as the shop.
  const samples = await p.evaluate(async () => {
    const { deliveries, deliveryChime } = await import('/src/delivery.js')
    const ctx = new OfflineAudioContext(1, 24000 * deliveries.length, 24000)
    deliveries.forEach(({ notes }, i) => deliveryChime(ctx, notes, i + 0.08))
    const buf = await ctx.startRendering()
    return Array.from(buf.getChannelData(0), (v) => Math.round(v * 32767))
  })
  for (let i = 0; i < samples.length / 24000; i++) {
    const second = samples.slice(i * 24000, (i + 1) * 24000)
    assert.ok(Math.max(...second) > 2000 && Math.max(...second) < 4000)
    assert.ok(second.slice(16000).every((n) => !n))
  }
  const wav = Buffer.alloc(44 + samples.length * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(24000, 24)
  wav.writeUInt32LE(48000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => wav.writeInt16LE(v, 44 + 2 * i))
  writeFileSync('delivery-bell.wav', wav)
} finally {
  await browser.close()
}
