import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { continuous } from '../../tools/sim/simulate-continuous.mjs'
let save
continuous(42, 2, true, (s, id) => {
  if (!save && id === '糖瓶架') save = structuredClone(s)
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, save)
  await p.reload()
  await enter()
  async function check(re, key) {
    if (key) await p.keyboard.press(key)
    const message = await p.evaluate(() => {
      step(0.02)
      return document.querySelector('#coach').innerText
    })
    assert.match(message, re)
  }
  await check(/暂停新单/, 'h')
  await check(/连单 #21[\s\S]*右键糖泵空了/, 'Shift+h')
  await p.evaluate(() => {
    point(-0.47, 0.756, 0.29)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.01)
    click(2)
  })
  await check(/右键把整瓶装上糖泵/)
  await p.reload()
  await enter()
  await check(/连单 #21[\s\S]*装上糖泵/)
  await p.evaluate(() => {
    point(0.21, 1.07, 0.216)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.01)
  })
  await p.screenshot({ path: 'continuous.jpg' })
  await p.evaluate(() => click(2))
  await check(/空瓶退回/)
  const end = await p.evaluate(() => {
    point(0.89, 0.756, 0.29)
    click(2)
    return read()
  })
  assert.equal(end.book.accepting, true)
  assert.equal(end.hands[0].label.id, 21)
  assert.deepEqual(end.syrup, { left: 20, full: 4, empty: 1 })
  await check(/暂停新单/, 'Shift+h')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
