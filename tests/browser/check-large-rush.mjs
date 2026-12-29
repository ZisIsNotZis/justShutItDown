import { writeFile } from 'node:fs/promises'
import { packSave, unpackSave } from '../../src/saves.js'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { moveStation } from '../../src/layout.js'
import { act } from '../../src/shop.js'
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const exportStart = process.argv.includes('--export-start')
const browser = exportStart ? null : await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const qty = Number(process.argv[2] || 30)
  assert.ok([30, 100].includes(qty))
  const tailIce = process.argv.includes('--tail-ice')
  const stockIce = tailIce || process.argv.includes('--stock-ice')
  const joint = process.argv.includes('--joint')
  // Preserve the customer stream from the original packaged rehearsal.
  const s = joint ? jointMorning(3556296570) : career({ shifts: qty === 30 ? 4 : 5 }).s
  if (joint) {
    assert.equal(qty, 100)
    act(s, '接校庆', 0)
  }
  if (qty === 100)
    for (const id of ['备茶桶', '空桶自补', '定量阀']) {
      if (id === '定量阀' && process.argv.includes('--manual')) continue
      act(s, id, 0)
      assert.ok(s.reserve && (id !== '定量阀' || s.auto))
    }
  if (process.argv.includes('--lift')) {
    act(s, '备桶提篮器', 0)
    assert.ok(s.reserve?.autoLift)
  }
  const worker = process.argv.includes('--staff')
  if (worker) {
    act(s, '请店员', 0)
    assert.ok(s.staff?.active)
    const zone = Number(process.argv[process.argv.indexOf('--staff') + 1])
    assert.ok([0, 1, 2, 3].includes(zone))
    if (process.argv.includes('--bags')) act(s, '店员装袋', 0)
    for (let i = 0; i < zone; i++) act(s, '接杯区域', 0)
    act(s, '店员补冰', process.argv.includes('--three') ? 0 : 1)
  }
  if (process.argv.includes('--prep')) {
    act(s, '请备料员', 0)
    act(s, '店员备瓜', 1)
    assert.ok(s.prepper.receive)
  }
  if (process.argv.includes('--near')) {
    act(s, '阀旁接杯', 0)
    assert.ok(s.staff.nearTap)
  }
  const dispatch = process.argv.includes('--dispatch')
  if (dispatch) {
    for (const id of ['备桶提篮器', '店员管茶']) act(s, id, 1)
    assert.ok(s.prepper.teaReserve && s.prepper.teaSupply)
  }
  if (process.argv.includes('--peels')) {
    act(s, '店员清皮', 0)
    act(s, '店员清皮', 1)
  }
  if (process.argv.includes('--fund-band')) {
    assert.ok(process.argv.includes('--band'))
    s.money += 60
    s.ledger.opening += 6000
  }
  if (process.argv.includes('--band')) {
    for (const id of ['动线屏', '当班手环']) act(s, id, 0)
    assert.ok(s.bands)
  }
  const cups = process.argv.includes('--order-cups')
  if (cups) {
    if (process.argv.includes('--twin-cups')) {
      act(s, '双列杯架', 0)
      assert.ok(s.twinCups)
    }
    act(s, '店员补杯', 1)
    assert.ok(s.prepper?.cupOrders)
  }
  const restock = process.argv.includes('--restock')
  if (restock) {
    act(s, '撑袋架', 0)
    act(s, '撑袋架', 1)
    assert.ok(s.opener?.restock)
  }
  const rail = process.argv.includes('--rail')
  if (rail) {
    moveStation(s, '标签机')
    assert.ok(s.printerNear)
  }
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, qty)
  if (joint) assert.equal(s.printer.roll.length, 200)
  if (exportStart) {
    assert.ok(joint)
    const file = packSave(s)
    assert.equal(unpackSave(file).printer.roll.length, 200)
    await writeFile('双百杯开工.json', file, { flag: 'wx' })
    process.exit(0)
  }
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', (e) => console.error(e.message))
  p.on('requestfailed', (r) => console.error(r.url(), r.failure()))
  if (process.argv.includes('--unpaired'))
    await p.route('**/pair-guide.js*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'export function pairGuide() {}',
      }),
    )
  if (process.argv.includes('--paired-meter'))
    await p.route('**/pair-guide.js*', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      await route.fulfill({ response, body: body.replace(/s.auto\s*\|\|/, '') })
    })
  const direct = process.argv.includes('--direct')
  if (direct)
    await p.route('**/guide.js*', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      assert.ok(body.includes('if (shouldFetchIce(s, order))'))
      await route.fulfill({
        response,
        body: body.replace('if (shouldFetchIce(s, order))', 'if (false)'),
      })
    })
  if (process.argv.includes('--serial'))
    await p.route('**/relay-guide.js*', (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'export function relay() {}',
      }),
    )
  if (joint)
    await p.route('**/orders.js*', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      const mark = ';(o.handoffs ??= []).push(handoff)'
      assert.ok(body.includes(mark))
      await route.fulfill({
        response,
        body:
          "import {nextLabel as auditNext} from '/src/labels.js';\n" +
          body.replace(
            mark,
            mark +
              `
    const pending=auditNext(s), need=pending?.id===o.id && recipe(pending)
    ;(window.paidTrips??=[]).push({...handoff,id:o.id, left:o.left,
    shortBoth:!!need && need.pearls>s.kitchen.pot.left && s.tea<need.tea-need.tolerance,
    freshness:Math.min(...cups.map(c=>c.until))-s.time,tea:s.tea,pearls:s.kitchen.pot.left})`,
          ),
      })
    })
  const offset = process.argv.includes('--offset')
    ? Number(process.argv[process.argv.indexOf('--offset') + 1])
    : null
  if (offset != null) assert.ok(offset >= 0 && offset <= 0.1)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    let body = (await response.text()).replace(
      'r.render(scene, cam)',
      `scene.updateMatrixWorld(); cam.updateMatrixWorld()
window.metres=(window.metres||0)+Math.abs((window.lastX??cam.position.x)-cam.position.x)
window.yaw=cam.rotation.y;window.lastX=cam.position.x
window.paintRow=()=>r.render(scene,cam)
window.stationAtAim=()=>aim()
if(s.book.queue.length){
 const text=document.querySelector('#coach strong').textContent
 if(!window.lastWork||s.served!==window.lastWork.served){
  window.lastWork={at:s.time,served:s.served}
 }
 const elapsed=s.time-window.lastWork.at
 if(elapsed>45&&Math.floor(elapsed/15)!==window.lastWork.sample){
   window.lastWork.sample=Math.floor(elapsed/15)
   ;(window.stalls??=[]).push([s.served,Math.round(elapsed),text,s.prepper?.task,s.prepper?.target,cam.position.x.toFixed(2),cam.position.z.toFixed(2),aim(),s.tea,s.reserve?.tea,Math.round((s.reserve?.teaDate??0)-s.time),s.staff?.task,s.prepper?.hands[0]?.tool])
 }
}
if(s.prepper?.cupOrders){
 const w=s.prepper
 const log=(window.cupLog??=[])
 const key=[w.cupCases??0,w.cupLoads??0,s.cupDock?.packs??0,s.ledger.flows.杯材??0].join('/')
 if(key!==window.lastCupKey){
   log.push({at:+s.time.toFixed(1),served:s.served,key,task:w.task,stock:s.cupStock??0})
   window.lastCupKey=key
 }
 if(w.task==='借过一下！' && ['取杯','收杯','订杯'].includes(w.target))
    window.cupBlocked=(window.cupBlocked??0)+dt
}
const iceBucket = s.staff?.hands[0]
if(iceBucket?.tool==='冰桶' && iceBucket!==window.lastIceBucket){
  ;(window.staffLoads??=[]).push([s.staff.target,iceBucket.count])
  window.lastIceBucket=iceBucket
}
if(keys.KeyD && sweepingLabels() && String(msg).startsWith('过道有人') && until>now){
  (window.rowCrowding??=new Set()).add(s.hands.find(h=>h?.tool==='标签').strip[0]?.n)
}
if(window.drawFrame) r.render(scene,cam)`,
    )
    if (offset != null)
      body = body.replace(
        'function frame(now) {',
        'function frame(now) {if(!window.offsetApplied&&running){window.offsetApplied=true;last=now-' +
          offset * 1000 +
          '}',
      )
    const hook = body.match(/function use[(]h, id = aim[(][)][^{]*[{]/)?.[0]
    assert.ok(hook, '找不到交互入口，无法记录工位之间的步行距离')
    await route.fulfill({
      response,
      body: body.replace(
        hook,
        hook +
          `
      if(id==='制冰机' || id==='四份冰'){
        const key=s.hands[h]?'持杯':'空手'
        const visits=(window.rearIce??={空手:0,持杯:0})
        visits[key]++
        ;(window.iceLog??=[]).push({id,hand:s.hands[h]?.tool??s.hands[h]?.label?.n,bin:s.ice.bin,reserve:s.ice.reserve,task:s.staff?.task,roll:s.printer.roll.filter(l=>l.ice&&!l.void&&l.at<=s.time).length, pads:s.slots.filter(c=>c?.label?.ice&&!c.ice).length})
      }
      const route=(window.routes??={})
      const key=(window.station??'出生')+' → '+id
      route[key]=(route[key]||0)+(window.metres||0)-(window.prevMetres||0)
      window.prevMetres=window.metres
      window.station=id
    `,
      ),
    })
  })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.teaQuality = 'low'
  }, s)
  await p.reload()
  await enter()
  const look = process.argv.includes('--look')
  const wide = process.argv.includes('--wide')
  if (look)
    await p.evaluate(
      (threshold) => (window.lookTest = threshold),
      wide ? 20 : 0,
    )
  await p.keyboard.press('h')
  const stage = process.argv.includes('--stage')
  const left = process.argv.includes('--left-row')
  if (left) assert.ok(stage, '--left-row 需要 --stage')
  if (stage) {
    assert.ok(joint, '--stage 需要 --joint')
    await p.keyboard.press('n')
  }
  if (left) await p.keyboard.press('n')
  const carry = process.argv.includes('--carry')
  if (carry) {
    assert.ok(stage && restock)
    await p.exposeFunction('captureCarry', async () => {
      await p.screenshot({ path: 'school-pair.jpg', quality: 94 })
    })
  }
  if (stage && !restock)
    await p.exposeFunction('captureRow', async () => {
      await p.screenshot({
        path: left ? 'stage-left.jpg' : 'stage-right.jpg',
        quality: 93,
      })
    })
  if (process.argv.includes('--handoff'))
    await p.exposeFunction('captureHandoff', async () => {
      await p.evaluate(() => {
        window.drawFrame = true
        step(0.01)
      })
      await p.screenshot({ path: 'handoff-row.jpg', quality: 94 })
      await p.evaluate(() => {
        window.drawFrame = false
      })
    })
  if (process.argv.includes('--capture-pair'))
    await p.exposeFunction('capturePair', async () => {
      await p.evaluate(() => {
        window.drawFrame = true
        step(0.01)
      })
      const n = await p.evaluate(() => read().hands[1].label.n)
      assert.ok(
        (await p.locator('#coach small').innerText()).includes(n + '/' + qty),
      )
      await p.screenshot({ path: 'rush-pair.jpg', quality: 94 })
      await p.evaluate(() => {
        window.drawFrame = false
      })
    })
  if (process.argv.includes('--capture'))
    await p.exposeFunction('captureIce', async () => {
      await p.evaluate(() => {
        window.drawFrame = true
        step(0.01)
      })
      await p.screenshot({ path: 'rush-ice.jpg', quality: 94 })
      await p.evaluate(() => {
        window.drawFrame = false
      })
    })
  const trail = []
  if (process.argv.includes('--recover')) {
    assert.ok(joint)
    for (const threshold of [47, 147]) {
      await p.evaluate((n) => {
        window.reloadAfter = n
      }, threshold)
      trail.push(...(await followGuide(p, false, false, 40000)))
      const audit = await p.evaluate(() => ({
        metrics: Object.fromEntries(
          [
            'paidTrips',
            'metres',
            'routes',
            'station',
            'prevMetres',
            'stalls',
            'rows',
            'rowOrders',
            'rowTurns',
            'glances',
            'lookTest',
            'bagTrips',
            'rearIce',
            'iceLog',
            'staffLoads',
            'cupLog',
            'cupBlocked',
          ].map((key) => [key, window[key]]),
        ),
        served: window.lastWork.served,
      }))
      if (!(audit.served >= threshold && audit.served < threshold + 5))
        assert.fail(
          JSON.stringify([
            audit.served,
            trail.slice(-10),
            audit.metrics.stalls?.slice(-4),
          ]),
        )
      await p.reload()
      const pending = p.locator('#shiftOrders')
      await pending.waitFor({ state: 'visible' })
      const saved = await p.evaluate(() => JSON.parse(localStorage.tea1))
      assert.equal(saved.served, audit.served)
      assert.ok(
        (await pending.innerText()).includes(
          '待交 ' + (200 - saved.served) + ' 杯',
        ),
      )
      const status = p.locator('#status')
      assert.ok(
        (await pending.boundingBox()).y +
          (await pending.boundingBox()).height <=
          (await status.boundingBox()).y,
      )
      console.log('回店', saved.stance, await status.textContent())
      await p.screenshot({ path: 'resume-' + threshold + '.jpg', quality: 93 })
      await enter()
      const restored = await p.evaluate((metrics) => {
        // Restore only test instrumentation. Game state comes from pagehide.
        Object.assign(window, metrics)
        return read()
      }, audit.metrics)
      for (const key of [
        'money',
        'served',
        'hands',
        'slots',
        'printer',
        'bays',
      ])
        assert.deepEqual(restored[key], saved[key], key)
      if (look) {
        await p.keyboard.press('Home')
        const yaw = await p.evaluate(() => {
          step(0.45)
          return window.yaw
        })
        assert.ok(Math.abs(Math.cos(yaw) - 1) < 1e-8)
      }
      assert.equal(restored.served, audit.served)
      assert.equal(
        audit.metrics.paidTrips.flatMap((t) => t.numbers).length,
        restored.served,
      )
      console.log(
        '续班',
        restored.served,
        restored.time,
        restored.printer.roll.length,
        restored.hands.map((c) => c?.tool ?? c?.label?.n),
      )
    }
  }
  trail.push(
    ...(await followGuide(p, false, false, qty * (joint ? 520 : 270)).catch(
      async (err) => {
        console.log(
          await p.evaluate(() => {
            const s = read()
            return [
              s.time,
              s.book.queue.map((o) => [o.id, o.left]),
              s.hands,
              s.kitchen,
              s.served,
              s.staff,
              s.prepper,
              window.lastX,
              window.yaw,
            ]
          }),
        )
        throw err
      },
    )),
  )

  const end = await p.evaluate(() => read())
  console.log('长间隔', JSON.stringify(await p.evaluate(() => window.stalls)))
  if (cups) {
    const log = await p.evaluate(() => window.cupLog)
    const cases = end.prepper.cupCases
    const { loose, cents } = end.ledger.cupSupply
    assert.equal(cents, cases * 630 + loose * 30)
    console.log(
      '杯架',
      JSON.stringify({
        log,
        loose,
        blocked: await p.evaluate(() => window.cupBlocked ?? 0),
      }),
    )
    assert.ok(cases > 0)
    assert.equal(
      cases * 30 + loose,
      end.served +
        end.cupStock +
        end.cupDock.packs * 10 +
        end.prepper.hands.filter((c) => c?.tool === '整包杯').length * 10,
    )
  }
  if (stockIce)
    console.log(
      '取冰',
      JSON.stringify(await p.evaluate(() => window.iceLog ?? [])),
    )
  const rows = await p.evaluate(() => window.rows)
  if (stage) {
    const ids = await p.evaluate(() => window.rowOrders)
    const school = s.book.queue.find((o) => o.event === '校庆')
    const complete = rows.filter(
      (row, i) => row.every(Boolean) && ids[i].every((id) => id === school.id),
    )
    console.log(
      '漏垫',
      rows.filter((row) => row.includes(0)),
    )
    console.log(
      '连贴让路时手里的票号',
      await p.evaluate(() => Array.from(window.rowCrowding ?? [])),
    )
    if (process.argv.includes('--clean-rows')) {
      assert.equal(rows.length, 40)
      for (const o of s.book.queue) {
        const cups = rows
          .filter((r, i) => ids[i].every((id) => id === o.id))
          .flat()
        assert.deepEqual(
          cups,
          Array.from({ length: 100 }, (_, i) => i + 1),
        )
      }
    }
    assert.deepEqual(
      complete.flat(),
      Array.from({ length: 100 }, (_, i) => i + 1),
    )
  }
  const metres = await p.evaluate(() => window.metres)
  const routes = await p.evaluate(() =>
    Object.entries(window.routes).sort((a, b) => b[1] - a[1]),
  )
  console.log(routes.slice(0, 12))
  const lastAction = await p.evaluate(() => window.prevMetres)
  assert.ok(Math.abs(routes.reduce((n, [, d]) => n + d, 0) - lastAction) < 1e-5)
  if (process.argv.includes('--band')) {
    const sample = end.bands[0].current
    for (const name of [
      ...(worker ? [] : ['出餐 → 取杯']),
      '加瓜 → 暴锤',
      '取杯 → 标签机',
    ]) {
      const leg = sample.routes[name]
      console.log(name, leg)
      assert.ok(
        Math.abs(leg.metres - routes.find(([key]) => key === name)[1]) < 0.01,
      )
    }
    const { writeFile } = await import('node:fs/promises')
    await writeFile(
      process.argv[process.argv.indexOf('--band') + 1],
      JSON.stringify(sample),
    )
  }
  const trips = trail.filter((t) => t.includes('转身')).length
  const buckets = trail.filter((t) =>
    t.startsWith('左键空手提一桶冰，回前台补十二份'),
  ).length
  console.log({
    qty: joint ? 200 : qty,
    time: end.time,
    baskets: end.ledger.baskets,
    nearPickups: end.staff?.nearPickups,
    worker: end.staff?.served,
    packed: end.staff?.packed,
    reserveLitres: end.prepper?.reserveLitres,
    teaShelved: end.prepper?.teaShelved,
    prepWalk: end.prepper?.walked,
    received: end.prepper?.received,
    loaded: end.prepper?.fruitLoaded,
    walked: end.staff?.walked,
    refills: end.staff?.refills,
    iceMoved: end.staff?.iceMoved,
    rearIce: await p.evaluate(() => window.rearIce),
    metres,
    sleeves: end.staff?.sleeves,
    opener: end.opener,
    carried: trail.filter((t) => t.startsWith('左键装第一杯')).length,
    rows: rows?.length,
    rowTurns: await p.evaluate(() => window.rowTurns),
    glances: await p.evaluate(() => window.glances),
    trips,
    buckets,
    pairs: trail.filter((t) => t.startsWith('右键再取一杯')).length,
    last: trail.at(-1),
  })
  if (carry) {
    const trips = await p.evaluate(() => window.bagTrips ?? [])
    assert.ok(trips.length > 0)
    assert.equal(
      trips.length,
      trail.filter((t) => t.startsWith('左键装第一杯')).length,
    )
    for (const { numbers, after } of trips) assert.deepEqual(after, numbers)
    assert.equal(
      new Set(trips.flatMap((t) => t.numbers)).size,
      trips.length * 2,
    )
    console.log(
      '核实双杯入同袋',
      trips.length,
      trips.map((t) => t.numbers[0]),
    )
  }
  assert.ok(metres > 0)
  if (end.prepper) {
    assert.equal(end.prepper.received, qty / 10)
    assert.equal(end.prepper.fruitLoaded, qty / 5)
  }
  if (dispatch) {
    assert.ok(end.prepper.reserveLitres > 0)
    if (!joint) assert.equal(end.prepper.teaShelved, 30)
  }
  assert.equal(end.served, joint ? 200 : qty)
  assert.ok(end.time < s.book.queue[0].due)
  assert.deepEqual(
    [end.ledger.errors, end.ledger.spilled, end.ledger.missed],
    [0, 0, 0],
  )
  if (joint) {
    const payments = await p.evaluate(() => window.paidTrips)
    console.log(
      '非满袋交付',
      payments.filter((t) => t.via !== '手递杯' && t.numbers.length < 4),
    )
    assert.equal(end.ledger.flows.售茶, 146000)
    for (const order of s.book.queue) {
      const g = end.ledger.groups[order.id]
      assert.equal(g.paid, 100)
      const trips = payments.filter((t) => t.id === order.id)
      assert.deepEqual(
        trips.flatMap((t) => t.numbers).sort((a, b) => a - b),
        Array.from({ length: 100 }, (_, i) => i + 1),
      )
      const bags = trips.filter((t) => t.via !== '手递杯')
      assert.equal(g.bags, bags.length)
      if (order.event === '校庆') assert.equal(end.ledger.partyBags, g.bags)
      if (order.event === '校庆') {
        assert.ok(g.bags >= 25)
        for (const t of bags) {
          assert.ok(t.numbers.length > 0 && t.numbers.length <= 4)
          if (t.numbers.length === 4 || t.numbers.length === t.left) continue
          assert.equal(t.via, '手递袋')
          assert.ok(
            t.freshness > 0 && t.freshness <= (t.shortBoth ? 75 : 15),
            JSON.stringify(t),
          )
        }
      }
    }
    console.log(end.ledger.groups, end.ledger.festivalRun)
    const school = s.book.queue.find((o) => o.event === '校庆')
    const receipts = payments.filter((t) => t.id === school.id)
    for (const n of [25, 50, 75, 100])
      assert.equal(
        end.ledger.festivalRun.splits[n / 25 - 1],
        receipts.find((t) => 100 - t.left + t.numbers.length >= n).at,
      )
  } else if (worker)
    assert.equal(end.staff.served + (end.staff.packed ?? 0), qty)
  else assert.equal(buckets > 0, !direct)
  if (process.argv.includes('--close')) {
    await p.keyboard.press('c')
    await followGuide(p, true)
    const closed = await p.evaluate(() => read())
    assert.equal(closed.phase, 'closed')
    const d = closed.history[0]
    if (process.argv.includes('--clean-rows'))
      console.log(
        '双百回访',
        d.doubleQuote,
        d.century.reason,
        d.witness,
        d.reputation,
      )
    if (joint && offset != null)
      console.log(
        '计时结果',
        JSON.stringify({
          offset,
          seconds: end.time,
          metres,
          bags: d.partyBags,
          reviews: d.reputation,
        }),
      )
    if (stockIce) {
      assert.ok(joint && worker && end.staff.forecastIce)
      assert.equal(d.staffIce, end.staff.iceMoved)
      assert.ok(d.staffIce >= 150)
      assert.equal(await p.evaluate(() => window.rearIce?.空手 ?? 0), 0)
      console.log('日结补冰与弃冰', d.staffIce, d.wasteIce)
    }
    if (tailIce) {
      const loads = await p.evaluate(() => window.staffLoads)
      console.log('实提', JSON.stringify(loads))
      assert.deepEqual(await p.evaluate(() => window.iceLog ?? []), [])
      assert.ok(
        loads.filter(([id, n]) => id === '四份冰' && n === 4).length >= 2,
      )
      assert.equal(
        loads.reduce((n, load) => n + load[1], 0),
        d.staffIce,
      )
      assert.equal(d.wasteIce, 0)
    }
    if (restock) {
      assert.equal(d.staffSleeves, 3)
      const bags = d.partyBags
      assert.equal(d.flows.打包袋, -25 * bags)
      assert.equal(closed.opener.used, bags)
      assert.equal(closed.opener.left, d.staffSleeves * 10 - bags)
    }
    if (joint) {
      await p.evaluate(() => {
        window.drawFrame = true
        step(0.02)
      })
      await p.screenshot({
        path: tailIce
          ? 'tail-ice-shift.jpg'
          : stockIce
            ? 'stock-ice-shift.jpg'
            : carry
              ? 'carry-shift.jpg'
              : restock
                ? 'restock-shift.jpg'
                : left
                  ? 'left-shift.jpg'
                  : stage
                    ? 'stage-shift.jpg'
                    : look && wide
                      ? 'wide-shift.jpg'
                      : look
                        ? 'look-shift.jpg'
                        : rail
                          ? 'rail-shift.jpg'
                          : 'joint-shift.jpg',
        quality: 93,
      })
      assert.equal(d.won, true)
      const mark = p
        .locator('#balance')
        .getByText('校庆 · 久等线', { exact: false })
        .first()
      await mark.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await p.screenshot({ path: 'festival-splits.jpg', quality: 94 })
    }
    if (process.argv.includes('--near')) {
      assert.ok(d.nearPickups > 0)
      assert.equal(d.nearPickups, end.staff.nearPickups)
    }
    console.log('收尾完成', closed.time, {
      paid: d.flows.设备,
      closing: d.closing,
      net: d.net,
      waste: d.wasteTea,
    })
    if (process.argv.includes('--lift')) {
      assert.ok(d.baskets.reserve.automatic > 0)
      assert.equal(d.baskets.reserve.manual, 0)
    }
    if (cups) {
      assert.equal(d.cupSupply.loads, end.prepper.cupLoads)
      assert.equal(d.cupSupply.cases, end.prepper.cupCases)
      await p.evaluate(() => {
        const row = [...document.querySelectorAll('#balance *')].find((el) =>
          el.textContent.startsWith('空杯进货'),
        )
        row.scrollIntoView({ block: 'center' })
        window.drawFrame = true
        step(0.02)
      })
      await p.screenshot({ path: 'cup-close.jpg', quality: 94 })
    }
    if (process.argv.includes('--receipt')) {
      await p.evaluate(() => {
        const row = [...document.querySelectorAll('#balance *')].find((el) =>
          el.textContent.startsWith('备桶提篮 · 今日装机'),
        )
        if (!row) throw Error(document.querySelector('#balance').textContent)
        row.scrollIntoView({ block: 'center' })
        window.drawFrame = true
        step(0.02)
      })
      await p.screenshot({ path: 'lift-receipt.jpg', quality: 94 })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
}
