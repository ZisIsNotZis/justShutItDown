import { resetStations } from '../../src/simulate-prep.js'
import { act } from '../../src/shop.js'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import {
  warmMorning,
  warmHistory,
  openDozen,
  warmDozen,
  warmRun,
  nextRun,
  warmAccounts,
} from '../../tools/sim/simulate-warm.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const dozen = process.argv.includes('--dozen')
const basket = process.argv.includes('--basket')
const lemon = process.argv.includes('--lemon')
const boba = process.argv.includes('--boba')
const latte = boba || process.argv.includes('--latte')
const pearl = boba || process.argv.includes('--pearl')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
async function replay(shop, wings = false) {
  const prefix =
    (wings ? 'wings-' : '') +
    (shop.reserve ? 'reserve-' : '') +
    (shop.auto ? 'meter-' : '') +
    (shop.day === 6 ? 'run-' : shop.day === 8 ? 'accounts-' : '') +
    (shop.day === 11 ? 'third-' : '') +
    (basket ? 'basket-' : '') +
    (lemon
      ? 'infusion-'
      : boba
        ? 'boba-'
        : latte
          ? 'milk-'
          : pearl
            ? 'pearl-'
            : '')
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (e) => console.error(e.stack))
  if (process.argv.includes('--sample')) {
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      const js = await response.text()
      assert.ok(js.includes('r.render(scene, cam)'))
      await route.fulfill({
        response,
        body: js.replace(
          'r.render(scene, cam)',
          'if(window.skipFrame){scene.updateMatrixWorld();cam.updateMatrixWorld()}else r.render(scene,cam)',
        ),
      })
    })
  }
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, shop)
  await p.reload()
  await enter()
  if (wings) {
    const after = await p.evaluate(() => {
      point(0.69, 0.51, 0.625)
      click()
      step(0.05)
      return read()
    })
    assert.equal(after.wings, true)
    assert.equal(Math.round((shop.money - after.money) * 100), 3800)
  }
  await p.exposeFunction('takePhoto', async (rush) => {
    await p.screenshot({
      path:
        prefix +
        (rush ? 'warm-early.jpg' : dozen ? 'warm-reopen.jpg' : 'warm-bag.jpg'),
      quality: 94,
      timeout: 120000,
    })
  })
  const id = shop.book.queue.at(-1).id
  await p.evaluate(
    ({ dozen, id, wings }) => {
      window.handoffs = []
      window.skipFrame = true
      window.observeService = async (state) => {
        const group = state.book.queue.find((o) => o.id === id)
        if (group?.handoffs?.length) window.handoffs = group.handoffs
        if (window.captured) return
        if (wings) {
          const side = state.slots[0] || state.slots[2]
          if (side?.coolAt && state.slots[1]?.label && state.slots[1].tea > 0) {
            window.captured = true
            window.skipFrame = false
            step(0.01)
            await window.takePhoto(true)
            window.skipFrame = true
          }
          return
        }
        const cue = document.querySelector('#coach strong').textContent
        if (
          dozen
            ? !cue.includes('杯余温') &&
              (!cue.startsWith('按住 Shift +') || !cue.includes('揭盖回温'))
            : state.bays.甲位?.cups.length !== 4
        )
          return
        window.captured = true
        window.skipFrame = false
        step(0.01)
        await window.takePhoto(cue.includes('杯余温'))
        window.skipFrame = true
      }
    },
    { dozen, id, wings },
  )
  await p.keyboard.press('h')
  const count = shop.book.queue.reduce((n, o) => n + o.left, 0)
  const trail = await followGuide(
    p,
    false,
    true,
    dozen ? 4500 : 900,
    id,
    undefined,
    count,
  )
  const s = await p.evaluate(() => {
    window.skipFrame = false
    step(0.04)
    return read()
  })
  console.log(
    trail.filter(
      (x) => x.includes('先递') || x.includes('余温') || x.includes('别等'),
    ),
    trail.filter((x) => x.startsWith('按住 Shift +') && x.includes('回温')),
    {
      day: s.day,
      auto: s.auto,
      tea: s.tea,
      teaBags: s.leaves.packets,
      singles: s.leaves.singles,
      flows: s.ledger.flows,
    },
    trail.filter(
      (x) =>
        x.includes('备茶') ||
        x.includes('小袋') ||
        x.includes('备桶') ||
        x.includes('下放'),
    ),
    s.ledger.groups?.[id],
    s.book.reviews[0],
  )
  if (wings) {
    console.log(
      '侧热垫',
      trail.filter((x) => x.includes('侧热垫')),
    )
    assert.ok(await p.evaluate(() => window.captured))
  }
  assert.equal(s.book.reviews[0].id, id)
  assert.equal(s.book.reviews[0].kind, '好评')
  if (dozen) {
    const qty = shop.book.queue.at(-1).qty
    assert.equal(s.ledger.groups[id].paid, qty)
    const history = await p.evaluate(() => window.handoffs)
    const last = s.ledger.groups[id].last
    if (history.at(-1)?.at !== last.at) history.push(last)
    console.log('交接记录', history)
    assert.deepEqual(
      history.flatMap((x) => x.numbers).sort((a, b) => a - b),
      Array.from({ length: qty }, (_, i) => i + 1),
    )
    assert.equal(
      s.ledger.groups[id].bags,
      history.filter((x) => x.via !== '手递杯').length,
    )
    assert.equal(s.ledger.errors, 0)
    if (!latte || boba) {
      assert.equal(s.book.people.楼上会计.event, '对账日')
      assert.equal(s.book.people.楼上会计.back, shop.day + 3)
      assert.equal(s.book.people.楼上会计.rounds, (shop.day - 2) / 3)
    }
  }
  await p.screenshot({
    path: prefix + (dozen ? 'warm-dozen.jpg' : 'warm-party.jpg'),
    quality: 94,
    timeout: 120000,
  })
  if (pearl) {
    assert.equal(s.dry.count, 0)
    assert.equal(s.kitchen.pot.left, dozen ? 0 : 2)
    assert.equal(s.ledger.wastePearls ?? 0, 0)
  }
  if (lemon && dozen) {
    assert.equal(s.ledger.flows.柠檬片 ?? 0, basket ? 0 : -480)
    assert.equal(s.ledger.flows.整筐柠檬 ?? 0, basket ? -200 : 0)
    if (basket) assert.equal(s.citrusStock?.count ?? 0, 0)
  }
  assert.equal(s.served, count)
  assert.equal(
    s.ledger.flows.售茶,
    lemon
      ? dozen
        ? 10800
        : 2400
      : boba
        ? dozen
          ? 12400
          : 3200
        : latte
          ? shop.day === 6
            ? 12800
            : dozen
              ? 9100
              : 2800
          : (dozen ? 9600 : 1800) + (pearl ? (dozen ? 800 : 400) : 0),
  )
  if (!latte || !dozen)
    assert.equal(
      s.book.people[latte && !boba ? '跑团老秦' : '楼上会计'].party.length,
      3,
    )
  let result = s
  if (lemon && dozen) {
    await p.evaluate(() => {
      window.skipFrame = true
      onkeydown({ code: 'KeyC' })
      onkeyup({ code: 'KeyC' })
      step(0.1)
    })
    await followGuide(p, true)
    const end = await p.evaluate(() => {
      window.skipFrame = false
      step(0.05)
      return read()
    })
    assert.equal(end.phase, 'closed')
    const today = end.history[0]
    assert.equal(today.groups[id].paid, 12)
    assert.equal(today.flows.售茶, 10800)
    console.log('收班', {
      net: today.net,
      cups: today.cups,
      time: end.time,
      tea: today.closingTea,
      flows: today.flows,
    })
    await p.screenshot({ path: prefix + 'close.jpg', quality: 93 })
    result = end
  }
  assert.deepEqual(errors, [])
  await p.close()
  return result
}
try {
  const end = await replay(
    lemon
      ? dozen
        ? openDozen(warmHistory('warmLemon', false), false, basket)
        : warmHistory('warmLemon')
      : dozen
        ? latte && !boba
          ? warmRun()
          : warmDozen(pearl, boba)
        : warmMorning(true, pearl, latte),
  )
  if (lemon && dozen && basket) {
    const eighth = await replay(warmAccounts(end))
    const eleventh = await replay(warmAccounts(eighth))
    assert.equal(eleventh.day, 11)
    assert.equal(eighth.history[0].net, end.history[0].net)
    assert.equal(eleventh.history[0].flows.过期糖浆, -40)
    assert.equal(eleventh.history[0].net, eighth.history[0].net - 40)
    assert.equal(eleventh.book.people.楼上会计.back, 14)
  }
  if (dozen && latte && !boba) {
    const start = nextRun(end)
    const final = await replay(start)
    if (process.argv.includes('--wings')) {
      const parallel = await replay(start, true)
      const [a, b] = [final, parallel].map((s) => s.book.reviews[0])
      assert.equal(a.id, b.id)
      assert.equal(parallel.ledger.flows.设备, -3800)
      resetStations(parallel)
      const closed = act(parallel, '打烊', 0)
      assert.equal(parallel.phase, 'closed', closed)
      assert.equal(parallel.history[0].groups[b.id].paid, 16)
      assert.equal(parallel.history[0].flows.售茶, 12800)
      console.log(
        '单垫和三垫等待',
        a.wait,
        b.wait,
        '双热垫当日净额',
        parallel.history[0].net,
      )
    }
    const order = final.book.reviews[0].id
    resetStations(final)
    const result = act(final, '打烊', 0)
    assert.equal(final.phase, 'closed', result)
    const [today, yesterday] = final.history
    assert.equal(today.groups[order].paid, 16)
    assert.equal(today.flows.售茶, 12800)
    assert.equal(yesterday.flows.售茶, 9100)
    console.log(
      '两日结算',
      today.cups,
      today.groups[order].bags,
      today.net,
      yesterday.cups,
      yesterday.net,
    )
  }
  if (dozen && pearl) {
    const next = warmAccounts(end)
    const eighth = await replay(next)
    if (boba) {
      const repeat = warmAccounts(eighth)
      assert.equal(repeat.day, 11)
      act(repeat, '定量阀', 0)
      assert.ok(repeat.auto)
      const metered = await replay(repeat)
      const shifts = [metered]
      if (process.argv.includes('--wings'))
        shifts.push(await replay(repeat, true))
      for (const shift of shifts) {
        assert.ok(Math.abs(shift.tea - 640) < 1e-5)
        assert.equal(shift.kitchen.milk, 0)
        const account = shift.book.people.楼上会计
        assert.equal(account.back, 14)
        assert.equal(account.party[0].extraPearls, true)
        act(shift, '清锅', 0)
        resetStations(shift)
        const message = act(shift, '打烊', 0)
        assert.equal(shift.phase, 'closed', message)
        const today = shift.history[0]
        assert.equal(today.cups, 12)
        assert.equal(today.wasteMilk ?? 0, 0)
        assert.equal(today.closingTea, 640)
        console.log(
          '暖珠收班',
          shift.book.reviews[0].wait,
          today.net,
          today.closingTea,
        )
      }
    } else if (process.argv.includes('--meter')) {
      act(next, '定量阀', 0)
      assert.ok(next.auto)
      const metered = await replay(next)
      assert.ok(Math.abs(metered.tea - 960) < 1e-5)
      const repeat = warmAccounts(metered)
      await replay(repeat)
      const bought = act(repeat, '备茶桶', 0)
      assert.ok(repeat.reserve, bought)
      console.log('备茶桶', repeat.day, repeat.money)
      await replay(repeat)
    }
  }
} finally {
  await browser.close()
}
