import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { description } from '../../src/drinks.js'
import { deliveredShop, act } from '../../src/shop.js'
import { liveAccount } from '../../src/live-account.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser, { freeAim: process.argv.includes('--free-look') })
  const fast = process.argv.includes('--fast')
  const seed = process.argv.indexOf('--seed')
  if (seed >= 0) {
    const n = Number(process.argv[seed + 1])
    assert.ok(Number.isInteger(n))
    await p.evaluate((state) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, deliveredShop(n))
  }
  if (fast) {
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          'r.render(scene, cam)',
          'scene.updateMatrixWorld(); cam.updateMatrixWorld(); window.drawShop=()=>r.render(scene, cam)',
        ),
      })
    })
  }
  if (fast || seed >= 0) {
    await p.reload()
    await enter()
  }
  const coach = p.locator('#coach')
  const switchMenu = process.argv.includes('--switch-menu')
  let estimate
  const actions = []
  for (let i = 1; i <= 3; i++) {
    const trail = await followGuide(p, false, i !== 1)
    actions.push(...trail)
    const state = await p.evaluate(() => read())
    console.log(
      i,
      state.time,
      state.served,
      state.ledger.flows,
      trail.filter((l) => /洗|擦|等客|抹布/.test(l)),
    )
    assert.equal(state.served, i)
    assert.equal(state.book.accepting, false)
    assert.equal(state.ledger.errors, 0)
    if (i === 1) {
      await p.evaluate(() => step(8))
      assert.match(await coach.innerText(), /按住 B/)
      await p.reload()
      await enter()
      await p.evaluate(() => step(0.1))
      assert.match(await coach.innerText(), /点绿屏再接单/)
      await p.keyboard.down('b')
      const first = await p.evaluate(() => {
        step(0.05)
        window.drawShop?.()
        return read()
      })
      const example = liveAccount(first).example
      estimate = example?.after
      assert.equal(example?.cups, 2)
      assert.equal(example?.cost, 60)
      assert.match(
        await p.locator('#balance').innerText(),
        /假如再卖 2 杯西瓜茉莉/,
      )
      console.log('首杯后按原价估算', example)
      if (process.argv.includes('--estimate'))
        await p.screenshot({ path: 'melon-estimate.jpg', quality: 94 })
      await p.keyboard.up('b')
      await p.evaluate(() => step(0.05))
    }
    if (i === 2) {
      assert.match(await coach.innerText(), /还差 1 杯/)
      if (switchMenu) {
        act(state, '下架melon', 0)
        assert.ok(state.book.off.melon)
        assert.equal(liveAccount(state).example, undefined)
        await p.evaluate((state) => {
          window.onpagehide = null
          localStorage.tea1 = JSON.stringify(state)
        }, state)
        await p.reload()
        await enter()
      }
    }
    if (i === 3) {
      assert.ok(actions.some((l) => l.includes('送洗捣棒')))
      assert.ok(actions.some((l) => l.includes('擦净捣瓜台')))
      assert.equal(liveAccount(state).met, true)
      assert.match(await coach.innerText(), /首赌条件已够/)
      if (!process.argv.includes('--fast'))
        await p.screenshot({ path: 'first-bet-ready.jpg', quality: 94 })
    }
  }
  await p.keyboard.press('c')
  await followGuide(p, true)
  const closed = await p.evaluate(() => read())
  const d = closed.history[0]
  console.log('收工', d.cups, d.net, d.quote, d.flows)
  if (switchMenu) {
    assert.equal(d.sales['冰摇茉莉'].cups, 1)
    assert.equal(d.flows.糖浆, -10)
    assert.equal(d.flows.售茶, 2000)
    assert.equal(d.net, estimate - 110)
  } else assert.equal(d.net, estimate)
  assert.equal(d.won, true)
  assert.equal(d.flows.赌约奖金, 1200)
  assert.equal(closed.wins, 1)
  const panel = p.locator('#closingCall')
  const frame = async () => p.evaluate(() => step(0.1))
  await frame()
  assert.ok((await panel.innerText()).includes(d.quote))
  assert.match(await panel.innerText(), /到账 ¥12.00/)
  if (process.argv.includes('--call-photo')) {
    await p.evaluate(() => window.drawShop?.())
    await p.screenshot({
      path: 'close-call.jpg',
      quality: 95,
      animations: 'disabled',
    })
  }
  for (const [key, pattern] of [
    ['2', /算进卖茶/],
    ['3', /单日 10 杯/],
    ['1', /到账/],
  ]) {
    await p.keyboard.press(key)
    await frame()
    assert.match(await panel.innerText(), pattern)
  }
  await p.keyboard.press('ArrowUp')
  await frame()
  assert.equal(await panel.isVisible(), false)
  await p.keyboard.press('ArrowDown')
  await frame()
  assert.equal(await panel.isVisible(), true)
  if (!process.argv.includes('--fast'))
    await p.screenshot({ path: 'first-bet-win.jpg', quality: 94 })
  await p.keyboard.press('Enter')
  await p.evaluate(() => step(0.1))
  assert.equal(await coach.isVisible(), false)
  assert.equal(await panel.isVisible(), false)
  if (process.argv.includes('--second')) {
    let photographed = false
    const photos = process.argv.includes('--photos')
    if (photos)
      await p.exposeFunction('capturePearls', async () => {
        if (photographed) return
        const state = await p.evaluate(() => {
          window.drawShop?.()
          return read()
        })
        const ticket = state.hands.find((c) => c?.label?.extraPearls)?.label
        if (!ticket) return
        const title = await coach.locator('small').innerText()
        console.log('核签', title)
        assert.ok(title.includes('#' + ticket.id + ' · ' + description(ticket)))
        await p.screenshot({ path: 'second-pearls.jpg', quality: 94 })
        photographed = true
      })
    const chain = process.argv.includes('--chain')
    await p.keyboard.press(chain ? 'Shift+h' : 'h')
    await p.evaluate(() => step(0.1))
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.1))
    assert.equal(await coach.isVisible(), true)
    let committed = 0
    if (chain) {
      await followGuide(p, false, false, 3500, undefined, 10)
      const pending = await p.evaluate(() => read())
      committed =
        pending.served + pending.book.queue.reduce((n, o) => n + o.left, 0)
      console.log(
        '停单前',
        pending.time,
        pending.served,
        pending.book.queue.map((o) => [o.id, o.left]),
        await p.evaluate(() => window.peakQueue),
      )
      assert.ok(pending.book.accepting && pending.book.queue.length)
    } else {
      for (let n = 0; n < 10; n++) {
        const trail = await followGuide(p, false, n > 0, 550)
        const state = await p.evaluate(() => read())
        console.log(
          'day2',
          state.time,
          state.served,
          JSON.stringify(state.ledger.sales),
          state.ledger.errors,
          state.ledger.missed,
          trail.length,
        )
        assert.equal(state.ledger.errors, 0)
        assert.equal(state.ledger.missed, 0)
        if (state.served >= 10) break
        assert.ok(
          (await coach.innerText()).includes(
            '还差 ' + (10 - state.served) + ' 杯',
          ),
        )
      }
      assert.match(await coach.innerText(), /十杯赌约条件已够/)
    }
    await p.keyboard.press('c')
    await p.evaluate(() => step(0.06))
    if (chain) {
      assert.match(await coach.innerText(), /尾单/)
      if (process.argv.includes('--tail-photo')) {
        await p.evaluate(() => window.drawShop?.())
        await p.screenshot({ path: 'closing-order.jpg', quality: 94 })
      }
    }
    const tail = await followGuide(p, true, false, 3500)
    if (chain) assert.ok(tail.some((l) => l.includes('暂停新单')))
    const d = await p.evaluate(() => read().history[0])
    console.log('收工', d.cups, d.net, d.quote, d.flows)
    assert.equal(d.won, true)
    assert.ok(d.cups >= committed)
    assert.equal(d.flows.赌约奖金, 2000)
    if (photos) {
      assert.ok(photographed)
      await p.evaluate(() => {
        window.drawShop?.()
        const balance = document.querySelector('#balance')
        balance.scrollTop = balance.scrollHeight
      })
      await p.screenshot({ path: 'second-wager.jpg', quality: 94 })
    }
    await p.keyboard.press('Enter')
    await p.evaluate(() => step(0.1))
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.1))
    assert.equal(await coach.isVisible(), chain)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
