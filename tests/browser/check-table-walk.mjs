import { week } from '../../tools/sim/simulate-velvet.mjs'
import { recipe } from '../../src/drinks.js'
import { openingSchedule } from '../../src/orders.js'
import { officeTake } from '../../src/office.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { tableMorning } from '../../tools/sim/simulate-table.mjs'
import { act } from '../../src/shop.js'

const server = await createServer({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
process.env.TEA_TEST_URL =
  'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    assert.ok(source.includes('r.render(scene, cam)'))
    await route.fulfill({
      response,
      body: source.replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld()',
      ),
    })
  })
  const fruit = process.argv.includes('--fruit')
  const s = fruit
    ? week('both', 540, true, 1, { plaque: { served: { day: 0 } } })
    : tableMorning()
  if (fruit) {
    act(s, '次日', 0)
    for (const id of process.argv
      .slice(3)
      .filter((arg) => !arg.startsWith('--')))
      console.log(id, act(s, id, 0))
  }
  // Larger scenarios reuse the same opening inventory. Inject only the
  // missing visits, never an order, completed item or extra money.
  const qty = Number(process.argv[2] ?? 8)
  assert.ok([8, 12, 16].includes(qty))
  if (!fruit && qty >= 12) {
    act(s, '上架foam', 0)
    s.history[0].regulars.一中小周 = {
      id: 120,
      good: true,
      line: { drink: 'foam', ice: true, sugar: 2 },
    }
  }
  if (!fruit && qty === 16)
    for (const [i, day] of s.history.slice(0, 2).entries()) {
      day.regulars.小区保安 = {
        id: 130 + i,
        good: true,
        line: { drink: i ? 'jasmine' : 'latte', ice: !i, sugar: i ? 0 : 1 },
      }
    }
  act(s, '街坊作证', 0)
  assert.equal(s.book.host.party.length, qty)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on-' + s.day
  }, s)
  await p.reload()
  await enter()
  const office = officeTake(s)
  const total =
    office + openingSchedule(s, office ? 1 : 0).reduce((n, o) => n + o.qty, 0)
  await p.evaluate(() => {
    window.actions = []
    window.dockStarts = new Set()
    window.slides = new Set()
    window.observeService = (state) => {
      for (const cup of state.hands) {
        const job = cup?.nextDose ?? cup?.dose
        if (job?.slide) slides.add(job.start)
      }
      const flow = state.blender?.flow
      if (flow?.dock) dockStarts.add(flow.start)
      const line = document.querySelector('#coach strong').textContent
      if (actions.at(-1)?.[3] !== line)
        actions.push([
          Math.round(state.time),
          state.served,
          Math.round(state.tea),
          line,
        ])
      if (state.ledger.missed || state.ledger.errors)
        throw Error('本班已失约或退杯')
    }
  })
  try {
    const trail = await followGuide(p, false, false, 2800, null, null, total)
    const sale = await p.evaluate(() => read())
    if (process.argv.includes('--trace'))
      console.log(await p.evaluate(() => actions.slice(0, 95)))
    console.log('连倒带挂次数', await p.evaluate(() => dockStarts.size))
    console.log('奶糖连移次数', await p.evaluate(() => slides.size))
    console.log('交付', sale.time, sale.ledger.table, trail.length)
    console.log(
      '营业',
      sale.ledger.opened,
      '交杯',
      sale.served,
      '最后评价',
      sale.book.reviews[0],
    )
    if (process.argv.includes('--compare'))
      assert.equal(sale.ledger.table?.paid, qty)
    else assert.equal(sale.ledger.table?.good, true)
    await p.keyboard.press('c')
    await followGuide(p, true)
    const result = await p.evaluate(() => read())
    assert.equal(result.phase, 'closed')
    assert.equal(
      result.history[0].table.guests.reduce((sum, g) => sum + g.cents, 0),
      s.book.host.party.reduce((sum, line) => sum + recipe(line).price, 0),
    )
    assert.equal(result.history[0].errors, 0)
    assert.equal(result.history[0].missed, 0)
    assert.equal(result.history[0].cups, total)
    assert.equal(
      result.history[0].table.good,
      result.history[0].table.margin >= 0,
    )
    assert.equal(!!result.calls.table, result.history[0].table.good)
    console.log(result.history[0].flows, result.time)
    assert.deepEqual(errors, [])
  } catch (e) {
    console.log(await p.evaluate(() => actions.slice(-45)))
    console.log(
      await p.evaluate(() => {
        const s = read()
        return [
          s.time,
          s.phase,
          s.served,
          s.hands.map((c) => c?.tool ?? c?.label),
          s.book.queue.map((o) => [o.guest, o.left, o.due]),
          s.book.reviews[0],
          s.ledger.table,
        ]
      }),
    )
    throw e
  }
} finally {
  await browser.close()
  await server.close()
}
