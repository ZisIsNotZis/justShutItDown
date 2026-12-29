import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { serveBags, tableMorning } from '../../tools/sim/simulate-table.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(s) {
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
  }
  await load(tableMorning())
  await p.keyboard.down('b')
  await p.keyboard.press('ArrowUp')
  await p.evaluate(() => step(0.1))
  const balance = p.locator('#balance')
  assert.match(await balance.innerText(), /回头票[\s\S]*楼上会计.*#19.*#21/)
  await p.keyboard.up('b')
  const booked = await p.evaluate(() => {
    step(0.1)
    point(-1, 2.23, -0.36)
    step(0.1)
    click(0)
    return read()
  })
  assert.equal(booked.book.host.party.length, 8)
  await load(booked)
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.1))
  const receipt = p.locator('#receipt')
  assert.match(
    await receipt.innerText(),
    /街坊拼桌[\s\S]*楼上会计 · 第11、12天\s*1号 茉莉纯茶[\s\S]*跑团老秦 · 第11、12天\s*5号 茉莉鲜奶茶/,
  )
  await receipt.evaluate((el) => {
    const node = el.firstChild
    const i = node.textContent.indexOf('楼上会计 · 第11')
    const r = document.createRange()
    r.setStart(node, i)
    r.setEnd(node, i + 4)
    el.scrollTop +=
      r.getBoundingClientRect().top - el.getBoundingClientRect().top - 65
  })
  await p.screenshot({ path: 'regular-table.jpg', quality: 94 })
  await p.keyboard.up('Tab')
  let partial
  const closed = serveBags(booked, (s, n) => {
    if (n === 1) partial = structuredClone(s)
  })
  await load(partial)
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.1))
  assert.match(await receipt.innerText(), /跑团老秦 · 第11、12天\s*5号/)
  assert.match(await receipt.innerText(), /距久等 .* 秒 · 距撤单 .* 秒/)
  assert.doesNotMatch(await receipt.innerText(), /楼上会计 · 第11、12天\s*1号/)
  await p.keyboard.up('Tab')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  assert.match(
    await balance.innerText(),
    /街坊拼桌 · #23[\s\S]*4 \/ 8 杯[\s\S]*16\.00[\s\S]*0 杯 · ¥0\.00/,
  )
  await p.keyboard.up('b')
  await load(closed)
  await p.evaluate(() => step(0.1))
  assert.match(
    await balance.innerText(),
    /街坊拼桌 · #23[\s\S]*#19、#21[\s\S]*16\.00[\s\S]*#20、#22[\s\S]*36\.00/,
  )
  await p.keyboard.press('ArrowUp')
  await p.evaluate(() => step(0.1))
  assert.match(await balance.innerText(), /累计 1 桌/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
