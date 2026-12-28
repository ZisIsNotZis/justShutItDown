import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors } = await openShop(browser)
  await p.evaluate(() => {
    window.delayValve = 0.75
    step(0.1)
  })
  await p.exposeFunction('captureRetry', async (state) => {
    console.log('收小', state)
    assert.ok(state.fine && state.tea >= 230 && state.tea < 300)
    await p.screenshot({ path: 'tap-retry.jpg', quality: 95, timeout: 120000 })
  })
  let visits = 0
  await p.exposeFunction('studyRecovery', async () => {
    if (visits++) return
    await p.keyboard.down('k')
    await p.waitForFunction(
      () =>
        !document.pointerLockElement && document.querySelector('#school').open,
      null,{ polling:50 },
    )
    await p.keyboard.down('k')
    await p.keyboard.up('k')
    assert.match(await p.locator('#lessonCue').innerText(), /已混料/)
    assert.equal(await p.locator('#desk input').inputValue(), '混料超量')
    assert.match(await p.locator('#desk').innerText(), /不能倒回/)
    await p.screenshot({ path: 'recover-lesson.jpg', quality: 94 })
    await p.locator('[data-return]').click()
    await p.waitForFunction(
      () =>
        !!document.pointerLockElement &&
        document.querySelector('#intro').style.display === 'none',
      null,{ polling:50 },
    )
  })
  const steps = await followGuide(p, false, false, 1200)
  const end = await p.evaluate(() => read())
  console.log(
    steps.filter((l) => /黄线|红阀|回收|混料/.test(l)),
    end.ledger.cupWaste,
  )
  assert.ok(visits > 0)
  assert.equal(end.served, 1)
  assert.equal(end.book.accepting, false)
  const receipt = await p.locator('#coach strong').innerText()
  assert.match(receipt, /卖出去了/)
  console.log('首杯', receipt, end.ledger.flows.售茶)
  assert.ok(end.ledger.lastHeavyTea.tea > 330)
  assert.equal(end.ledger.cupWaste.filled, 1)
  assert.equal(end.ledger.errors, 0)
  assert.equal(steps.filter((l) => l.includes('Shift + 点红阀收小')).length, 1)
  assert.ok(steps.some((l) => l.includes('已收小')))
  await p.keyboard.press('c')
  await p.evaluate(() => step(0.1))
  await followGuide(p, true)
  const closed = await p.evaluate(() => read())
  assert.equal(closed.history[0].cups, 1)
  await p.keyboard.press('Enter')
  await p.evaluate(() => step(0.1))
  const tomorrow = await p.evaluate(() => read())
  assert.equal(tomorrow.day, 2)
  assert.ok(!tomorrow.ledger.lastHeavyTea)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
