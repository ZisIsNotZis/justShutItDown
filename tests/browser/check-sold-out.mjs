import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { menuFaces } from '../../src/counter-controls.js'
import { fresh, act, tick } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'

const s = fresh()
for (const key of Object.keys(menu))
  if (key !== 'jasmine') act(s, '下架' + key, 0)
act(s, '接单开关', 0)
tick(s, 1)
s.book.remaining = { jasmine: 0 }
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(state => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.reload()
  await enter()
  const receipt = p.locator('#receipt')
  assert.match(await receipt.innerText(), /售罄.*\n.*Shift/)
  await p.evaluate(([x,y,z]) => {
    point(x,y,3.08-z)
    onmousemove({movementX: Math.PI / 0.002, movementY: 0})
    step(0.1)
  }, menuFaces.jasmine)
  await p.screenshot({path:'sold-out.jpg',quality:92})
  await p.keyboard.down('Shift')
  const book = await p.evaluate(() => {
    click()
    step(0.1)
    return read().book
  })
  await p.keyboard.up('Shift')
  assert.equal(book.remaining.jasmine, 1)
  assert.equal(book.off.jasmine, s.book.off.jasmine)
  assert.match(await receipt.innerText(), /接单中/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
