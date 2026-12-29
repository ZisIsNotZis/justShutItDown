import { openShop } from './browser-fixture.mjs'
import { returnMorning } from '../../tools/return-deal.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const morning = returnMorning()
  for (const mode of ['expired', 'renewed', 'original']) {
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, morning)
    await p.reload()
    await enter()
    const result = await p.evaluate((mode) => {
      if (mode !== 'expired') {
        point(-0.465, 1.663, -0.16)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.05)
        if (mode === 'renewed') {
          onkeydown({ code: 'ShiftLeft' })
          click(2)
          onkeyup({ code: 'ShiftLeft' })
        } else click()
        onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
        step(0.05)
      }
      point(2.34, 1.68, -0.29)
      click()
      step(27)
      onkeydown({ code: 'Tab', preventDefault() {} })
      step(0.1)
      const { book, ledger } = read()
      return {
        order: book.queue[0],
        note: ledger.declined?.text,
        display: document.body.innerText,
      }
    }, mode)
    console.log(mode, result.note ?? result.order?.note)
    if (mode === 'expired') {
      assert.equal(result.order, undefined)
      assert.match(result.note, /上回10块，今天要11块/)
      assert.ok(result.display.includes(result.note))
      assert.match(result.display, /上回改点西瓜鲜奶茶 ¥10/)
    } else {
      assert.equal(result.order.guest, '跑团老秦')
      assert.equal(result.order.drink, mode === 'renewed' ? 'pink' : 'latte')
      assert.equal(
        result.order.suggestion?.discount,
        mode === 'renewed' ? 100 : undefined,
      )
    }
    if (mode === 'expired')
      await p.screenshot({ path: 'return-deal.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
