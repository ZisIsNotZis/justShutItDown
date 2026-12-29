import { openShop } from './browser-fixture.mjs'
import { regular, tomorrow } from '../../tools/red-regular.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const double of [false, true]) {
    const guest = double ? '楼上会计' : '跑团老秦'
    await p.evaluate(
      (s) => {
        onpagehide = null
        localStorage.tea1 = JSON.stringify(s)
        localStorage.coach = 'off'
      },
      tomorrow(regular({ double })),
    )
    await p.reload()
    await enter()
    const s = await p.evaluate(() => {
      point(3.33, 1.97, -0.21)
      click(2)
      step(0.22)
      return read()
    })
    assert.equal(s.book.people[guest].groupRed, true)
    await p.keyboard.down('Tab')
    await p.evaluate(() => step(0.1))
    const receipt = await p.locator('#receipt').innerText()
    assert.match(receipt, /九人接龙.*按款出签/)
    assert.match(receipt, /预订用热水 4 升/)
    assert.match(receipt, /恢复接龙预计 3 壶.*多用1 升水、滤包 ¥2/)
    if (double) {
      assert.match(receipt, /9号双珠半糖加冰/)
      assert.match(receipt, /红茶尾量共 45 ml/)
    }
    await p.screenshot({
      path: double ? 'red-double-route.jpg' : 'red-route.jpg',
      quality: 94,
    })
    assert.match(receipt, /红茶 2 壶/)
    await p.keyboard.up('Tab')
    await p.reload()
    await enter()
    const saved = await p.evaluate(() => read())
    assert.equal(saved.book.people[guest].groupRed, true)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
