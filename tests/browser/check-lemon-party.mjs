import { earnedRow, prepareInvestment } from '../../tools/sim/simulate-citrus-cash.mjs'
import { wage } from '../../src/staff.js'
import { writeFile } from 'node:fs/promises'
import { heatWater, clearOldMelons } from '../../src/simulate-prep.js'
import { act, tick } from '../../src/shop.js'
import { earnLemon } from '../../tools/sim/simulate-lemon.mjs'
import { followGuide } from './follow-guide.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const flow = process.argv.find((arg) => arg.startsWith('--flow='))
  const pace = Number(flow?.split('=')[1])
  const account = flow || process.argv.includes('--account')
  const earned = process.argv.includes('--earned')
  const team = process.argv.includes('--team')
  const drink =
    earned || process.argv.includes('--melon') ? 'melonLemon' : 'lemon'
  const manual = earned && process.argv.includes('--manual')
  const handCut = earned && (manual || process.argv.includes('--hand-cut'))
  const s = earned
    ? prepareInvestment(earnedRow(1, process.argv.includes('--full-pot')), {
        hire: team,
        machine: !manual,
        motor: !handCut,
      })
    : earnLemon(account ? 5 : 4, 1, drink)
  const cap = process.argv.includes('--cap-four')
  if (cap) {
    act(s, '待交限4', 0)
    assert.equal(s.book.limit, 4)
  }
  const mixed = process.argv.includes('--street')
  if (mixed) {
    assert.ok(earned && flow)
    for (const key of ['melon', 'jasmine', 'lemon']) {
      act(s, '上架' + key, 0)
      assert.equal(s.book.off[key], false)
    }
  }
  const booking = s.book.queue[0]
  if (account) {
    if (process.argv.includes('--prep')) {
      const use = (id) => act(s, id, 0)
      clearOldMelons(s)
      use('奶架')
      use('订奶')
      tick(s, 24)
      for (const box of [...s.dairy.dock]) {
        use('收奶')
        use('奶架')
      }
      heatWater(s)
      use('茶包')
      use('泡茶')
      tick(s, 8)
      use('泡茶')
      assert.equal(s.tea, 3000)
    }
    act(s, '接单开关', 0)
    if (!flow) act(s, '接单开关', 0)
  }
  const motor = (earned && !handCut) || process.argv.includes('--motor')
  const rim = (earned && !manual) || motor || process.argv.includes('--rim')
  if (rim && !earned) {
    s.money += 150
    if (motor) {
      act(s, '收柠檬', 0)
      tick(s, 24)
      act(s, '收柠檬', 0)
      act(s, '洗瓜', 0)
      tick(s, 2.5)
      act(s, '洗瓜', 0)
      act(s, '柠檬架', 0)
      act(s, '装电切', 0)
      assert.ok(s.sliceMotor)
    }
    act(s, '五杯锤', 0)
    act(s, '偏心锤头', 0)
  }
  if (team && !earned) {
    if (rim) s.money += wage
    const hired = act(s, '请店员', 0)
    assert.ok(s.staff, hired)
    act(s, '店员装袋', 0)
  }
  const order = earned ? booking : s.book.queue[0]
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'r.render(scene, cam)',
      `
 scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam)
 if(!window.rimShot && s.press?.edge && s.press.index===4){
 window.drawShop();window.rimShot=r.domElement.toDataURL("image/jpeg",.94)
 }
 if(!window.staged && s.slots.filter(c=>c?.label?.drink==='${drink}'&&c.ice&&c.sugar).length===3){
 window.staged=s.time
 }
 if(!window.shot && window.staged && s.time>window.staged+0.4){r.render(scene,cam);window.shot=r.domElement.toDataURL("image/jpeg",0.92)
 }
 `,
    )
    await route.fulfill({ response, body })
  })
  // Walk-ins can occupy the counter before the booking reaches the
  // front. Use the left-row preference saved before opening in this run.
  if (mixed && rim)
    await p.addInitScript(() => {
      localStorage.shortCups = 'left'
    })
  await reloadShop(p, s)
  await enter()
  if (pace) {
    const selected = await p.evaluate((n) => {
      point(2.065 + [2, 4, 8].indexOf(n) * 0.28, 1.273, 0.302)
      onkeydown({ code: 'ShiftLeft', preventDefault() {} })
      click()
      onkeyup({ code: 'ShiftLeft' })
      step(0.05)
      return read().book
    }, pace)
    assert.equal(selected.paced, true)
    assert.equal(selected.limit, pace)
    if (process.argv.includes('--capture')) {
      await p.evaluate(() => {
        step(0.1)
        window.drawShop()
      })
      await p.screenshot({ path: 'paced.jpg', quality: 94 })
    }
  }
  // A walk-in may jump ahead when intake reopens. N applies to the
  // current ticket, so finish the intervening singles before setting it.
  await p.keyboard.press(flow ? 'Shift+h' : 'h')
  if (rim && earned && flow && !mixed) {
    for (const o of s.book.queue) {
      if (o.id === order.id) break
      await followGuide(p, false, true, 2200, o.id)
    }
  }
  if (rim) {
    await p.exposeFunction('savePair', async () => {
      await p.screenshot({ path: 'guided-pair.jpg', quality: 94 })
    })
    await p.evaluate(() => {
      window.capturePair = async () => {
        window.drawShop()
        await window.savePair()
      }
    })
    if (!mixed) {
      await p.keyboard.press('n')
      await p.keyboard.press('n')
    }
    assert.equal(await p.evaluate(() => localStorage.shortCups), 'left')
  }
  const trail = await followGuide(p, false, true, 2200, order.id).catch(
    async (e) => {
      console.log(
        await p.evaluate(() => {
          const s = read()
          return [
            s.staff,
            s.hands,
            s.served,
            s.time,
            s.slots.map((c) => c?.label?.n),
          ]
        }),
      )
      throw e
    },
  )
  const result = await p.evaluate(() => {
    const s = read()
    return {
      accepting: s.book.accepting,
      diverted: s.ledger.diverted,
      missed: s.ledger.missed,
      reviews: read()
        .book.reviews.filter((r) => r.day === s.day)
        .map((r) => [r.guest, r.kind, r.wait]),
      accounts: s.ledger.accounts,
      packed: s.staff?.packed,
      staged: window.staged,
      time: s.time,
      served: s.served,
      errors: s.ledger.errors,
    }
  })
  if (rim && !(earned && flow)) {
    const stats = await p.evaluate(() => read().ledger)
    if (motor) {
      assert.equal(stats.motorLoads, 4)
      assert.equal(stats.flows.柠檬片, undefined)
      assert.equal(stats.flows.净柠檬, undefined)
    }
    console.log('自动落锤', stats.machineHits, '手捣', stats.handHits)
    assert.equal(stats.machineHits, drink === 'lemon' ? 16 : 32)
    assert.ok(!stats.handHits)
    const shot = await p.evaluate(() => window.rimShot)
    assert.ok(shot)
    await writeFile('guided-rim.jpg', Buffer.from(shot.split(',')[1], 'base64'))
  }
  const shakes = trail.filter(
    (line) => line.startsWith('按住 Q 摇出') || line.startsWith('按住 E 摇出'),
  ).length

  if (mixed && process.argv.includes('--trace'))
    console.log(
      trail
        .filter((x) => !x.startsWith('走近') && !x.startsWith('看这里'))
        .join('\n'),
    )
  console.log({ shakes, ...result })
  if (flow) {
    assert.equal(result.accepting, true)
    assert.deepEqual(errors, [])
    if (pace) {
      assert.ok(result.served > order.qty)
      assert.ok(result.diverted.orders > 0)
      assert.ok(result.accounts)
      if (team) assert.equal(result.packed, order.qty)
      assert.equal(result.missed, 0)
      assert.equal(result.errors, 0)
      if (team || process.argv.includes('--prep'))
        assert.equal(result.accounts.next, 8)
    }
  } else {
    if (account)
      assert.deepEqual(result.accounts, { id: order.id, count: 1, next: 8 })
    if (team) assert.equal(result.packed, order.qty)
    else {
      assert.ok(result.staged)
      assert.equal(shakes, 4)
    }
    assert.equal(result.served, order.qty)
    assert.equal(result.errors, 0)
    assert.deepEqual(errors, [])
  }
  if (earned && !flow) {
    await p.keyboard.press('c')
    await followGuide(p, true, false, 1600)
    const d = await p.evaluate(() => read().history[0])
    console.log('第九天', s.money, d.flows, d.closing, d.net)
    assert.equal(d.day, 9)
    const cost = manual ? 0 : handCut ? 12400 : 14800
    assert.equal(-(d.flows.设备 ?? 0) || 0, cost)
    assert.equal(d.flows.柠檬片, undefined)
    assert.equal(d.flows.净柠檬, undefined)
    assert.equal(d.handHits ?? 0, manual ? 32 : 0)
    assert.equal(d.flows.售茶, 4000)
    assert.equal(d.flows.工资 ?? 0, team ? -2400 : 0)
    assert.equal(d.net, team ? -493 : 1907)
    if (team) assert.match(d.quote, /阿满装了 4 杯.*贴了 4.93 块/)
    assert.equal(d.closing, (team ? 6233 : 8633) + 14800 - cost)
    await p.screenshot({
      path:
        'earned-' +
        (manual ? 'manual-' : handCut ? 'press-' : '') +
        (team ? 'team.jpg' : 'solo.jpg'),
      quality: 94,
    })
    await p.keyboard.press('Enter')
    await p.evaluate(() => step(0.2))
    await p.reload()
    await enter()
    const next = await p.evaluate(() => read())
    assert.equal(next.day, 10)
    assert.equal(Math.round(next.money * 100), d.closing)
    assert.equal(!!next.press?.rim, !manual)
    assert.equal(!!next.sliceMotor, !handCut)
    assert.ok(!next.citrus)
    assert.deepEqual(errors, [])
  }
  if (process.argv.includes('--shift')) {
    assert.ok(flow, '全天回放需指定 --flow=0/2/4/8')
    if (pace) {
      await p.keyboard.down('b')
      await p.keyboard.press('0')
      await p.evaluate(() => step(0.02))
      assert.match(await p.locator('#balance').innerText(), /团单交 .*散客售出/)
      await p.keyboard.up('b')
    }
    if (process.argv.includes('--tight')) {
      const n = await p.evaluate(() => {
        // The guide strafes and turns independently of fixture.point.
        const pose = read().stance
        const dx = 2.065 - pose.x
        onmousemove({
          movementX: pose.yaw / 0.002,
          movementY:
            (pose.pitch + Math.atan2(1.57 - 1.273, pose.z - 0.302)) / 0.002,
        })
        step(0.03)
        const code = dx > 0 ? 'KeyD' : 'KeyA'
        onkeydown({ code })
        step(Math.abs(dx) / 2.25)
        onkeyup({ code })
        step(0.03)
        click()
        step(0.05)
        return read().book.limit
      })
      assert.equal(n, 2)
    }
    try {
      await followGuide(p, false, false, 15000)
      await p.keyboard.press('c')
      await followGuide(p, true, false, 1600)
    } catch (err) {
      console.log(
        await p.evaluate(() => {
          const { time, served, hands, slots, book, phase } = read()
          return [
            phase,
            time,
            served,
            book.queue.map((o) => [o.id, o.left, o.drink]),
            hands,
            slots.map((c) => c?.label?.id),
          ]
        }),
      )
      throw err
    }
    const d = await p.evaluate(() => read().history[0])
    assert.equal(d.day, earned ? 9 : 5)
    if (mixed) {
      assert.equal(d.errors, 0)
      assert.equal(
        Object.values(d.sales).reduce((n, r) => n + r.cups, 0),
        d.cups,
      )
      assert.equal(
        Object.values(d.sales).reduce((n, r) => n + r.cents, 0),
        d.flows.售茶,
      )
      assert.equal(
        d.closing,
        d.opening + Object.values(d.flows).reduce((a, b) => a + b, 0),
      )
    }
    if (earned && !mixed && !pace) {
      assert.equal(d.errors, 0)
      assert.equal(d.missed, 0)
      assert.equal(d.cups, 8)
      assert.equal(d.flows.售茶, 8000)
      assert.equal(d.flows.柠檬片, -480)
      assert.equal(d.flows.净柠檬, undefined)
      assert.equal(d.net, team ? 1811 : 4211)
      if (motor) assert.equal(d.motorLoads, 4)
      if (team) assert.equal(d.staffPacked, 4)
    }
    if (pace) {
      const row = d.pacing[pace]
      assert.equal(row.sold + row.cancelled, row.admitted)
      assert.equal(row.sold, result.served - order.qty)
      const slip = await p.locator('#balance').innerText()
      assert.match(slip, /团单交 .*散客售出/)
      if (process.argv.includes('--capture')) {
        await p.evaluate(() => {
          window.drawShop()
          const root = document.querySelector('#balance')
          const target = [...root.querySelectorAll('section')].find((el) =>
            el.textContent.includes('散客售出'),
          )
          target.scrollIntoView({ block: 'center' })
        })
        await p.screenshot({ path: 'shift-intake.jpg', quality: 94 })
      }
    }
    console.log(
      JSON.stringify({
        cash: d.closing,
        sales: d.sales,
        unlisted: d.unlisted,
        packed: d.staffPacked,
        hits: [d.handHits, d.machineHits],
        pacing: d.pacing,
        cups: d.cups,
        net: d.net,
        accounts: d.accounts,
        flows: d.flows,
        wasteTea: d.wasteTea,
        wasteMilk: d.wasteMilk,
        wastePearls: d.wastePearls,
        missed: d.missed,
        errors: d.errors,
        diverted: d.diverted,
        closed: d.closed,
      }),
    )
    assert.deepEqual(errors, [])
  }
  if (!flow && !team && process.argv.includes('--capture')) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(
      drink === 'melonLemon'
        ? account
          ? 'melon-lemon-account.jpg'
          : 'melon-lemon-party.jpg'
        : account
          ? 'lemon-account.jpg'
          : 'lemon-party.jpg',
      Buffer.from(
        (await p.evaluate(() => window.shot)).split(',')[1],
        'base64',
      ),
    )
  }
} finally {
  await browser.close()
}
