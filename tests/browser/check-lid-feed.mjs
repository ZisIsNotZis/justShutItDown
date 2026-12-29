import { startLog } from '../../src/machine-log.js'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const film = process.argv.includes('--film')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  if (film) {
    s.counterInstalled = true
    s.ledger.machineLog = startLog(s)
  }
  s.money = film ? 220 : 160
  s.ledger.opening = s.money * 100

  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const bought = await p.evaluate(() => {
    point(0.69, 0.69, 0.615)
    click()
    point(1.86, 0.49, 0.616)
    click()
    return read()
  })
  assert.ok(bought.shaker.feed)
  assert.equal(bought.money, film ? 110 : 50)
  if (film) {
    const held = await p.evaluate(() => {
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
      click(2)
      return read()
    })
    assert.equal(held.hands[1]?.tool, '卷膜')
    assert.equal(held.money, 50)
    await p.screenshot({ path: 'film-held.jpg' })
  }
  const loaded = await p.evaluate((film) => {
    if (film) {
      point(1.72, 1.552, 0.558)
      click(2)
    }
    for (const x of film ? [2.04] : [1.72, 2.04]) {
      point(1.72, 1.105, 0.272)
      click()
      point(x, 1.552, 0.558)
      click()
    }
    return read()
  }, film)
  assert.deepEqual(loaded.hands, [null, null])
  assert.equal(loaded.shaker.feed[12], 5)
  assert.equal(loaded.shaker.feed[11], film ? 25 : 5)
  act(loaded, '接单开关', 0)
  act(loaded, '接单开关', 0)
  const o = loaded.book.queue[0]
  Object.assign(o, { drink: 'latte', qty: 2, left: 2, ice: false, sugar: 1 })
  loaded.printer.roll = []
  loaded.hands = [1, 2].map((n) => ({
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 1,
    until: 130,
    label: { id: o.id, n, drink: o.drink, qty: 2, ice: false, sugar: 1 },
  }))
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, loaded)
  await p.reload()
  await enter()
  const started = await p.evaluate(() => {
    point(1.72, 0.94, 0.42)
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    onmousemove({ movementX: 0.137 / 0.002, movementY: -0.226 / 0.002 })
    step(0.37)
    return read()
  })

  assert.ok(Math.abs(started.stance.yaw + 0.137) < 1e-6)
  assert.ok(started.shaker.jobs[11]?.press && started.shaker.jobs[12]?.press)
  await p.screenshot({
    path: film ? 'film-press.jpg' : 'cap-press.jpg',
    quality: 94,
  })
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    // Reload preserves the sideways glance at the press. Face the front
    // again before using the straight-on counter coordinates.
    const yaw = read().stance.yaw
    onmousemove({ movementX: yaw / 0.002, movementY: 0 })
    point(1.72, 1.2, 0.42)
    step(1.9)
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.2)
    return read()
  })
  assert.equal(result.shaker.finished, 2)
  if (film) {
    assert.equal(result.shaker.feed[11], 24)
    assert.equal(result.shaker.feed.film.used, 1)
    assert.ok(result.hands[0]?.film && !result.hands[1]?.film)
    await p.screenshot({ path: 'film-pair.jpg' })
  } else assert.deepEqual(result.shaker.feed, { 11: 4, 12: 4, finished: 2 })
  assert.ok(result.hands.every((c) => c?.lid && c.shakes === 4))
  const sold = await p.evaluate(() => {
    point(2.34, 1.105, 0.272)
    click()
    click(2)
    return read()
  })
  assert.equal(sold.served, 2)
  if (film) {
    const rows = sold.ledger.machineLog.rows
    assert.deepEqual(rows.封膜组件, { touched: 1, sold: 1 })
    assert.deepEqual(rows.双头压盖, { touched: 2, sold: 2 })
  }
  assert.equal(sold.ledger.errors, 0)
  if (film) {
    // Leave one sheet on an existing roll. This fixture starts before
    // service on the next pair, with the player clear of the worker lane.
    const crew = structuredClone(loaded)
    crew.stance = { x: 3.16, z: 1.52, yaw: 1.16, pitch: -0.27 }
    crew.book.queue[0].qty = crew.book.queue[0].left = 3
    for (const c of crew.hands) c.label.qty = 3
    crew.shaker.feed[11] = 1
    crew.shaker.feed.film.used = 24
    act(crew, 11, 0)
    act(crew, '压盖开关', 1) // right hand occupied, cannot buy
    act(crew, 12, 1)
    act(crew, '压盖开关', 1)
    act(crew, '压盖开关', 1)
    assert.ok(crew.shaker.feed.film.spare)
    act(crew, '请店员', 0)
    crew.staff.x = 1.86
    crew.staff.z = 1.15
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, crew)
    await p.reload()
    await enter()
    const carry = await p.evaluate(() => {
      step(3)
      for (let i = 0; i < 140; i++) {
        step(0.1)
        if (read().staff.hands[1]?.tool === '卷膜') break
      }
      return read()
    })
    assert.equal(
      carry.staff.hands[1]?.tool,
      '卷膜',
      JSON.stringify(carry.staff),
    )
    await p.evaluate(() => {
      for (let i = 0; i < 8; i++) {
        step(0.05)
        if (read().staff.task === '换卷膜' && read().staff.progress === 2) break
      }
      step(0.06)
    })
    await p.screenshot({ path: 'film-worker.jpg' })
    await p.reload()
    await enter()
    const done = await p.evaluate(() => {
      step(2)
      return read()
    })
    assert.equal(done.shaker.feed[11], 25, JSON.stringify(done.staff))
    assert.equal(done.staff.filmLoads, 1)
    assert.equal(done.ledger.filmRolls, 2)
    assert.equal(done.served, 2)
    assert.equal(done.book.queue[0].left, 1)
    assert.equal(done.ledger.errors, 0)
    // The upstream fixture supplies the third cup after the worker remounts.
    done.hands[0] = structuredClone(loaded.hands[0])
    Object.assign(done.hands[0].label, { qty: 3, n: 3 })
    act(done, 11, 0)
    assert.ok(done.shaker.jobs[11].film)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, done)
    await p.reload()
    await enter()
    const last = await p.evaluate(() => {
      step(8)
      return read()
    })
    assert.equal(last.served, 3, JSON.stringify(last.staff))
    assert.equal(last.ledger.errors, 0)
    assert.equal(last.shaker.feed[11], 24)
    assert.equal(last.ledger.machineLog.rows.封膜组件.sold, 2)
  }
  if (process.argv.includes('--record')) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, loaded)
    await p.reload()
    await enter()
    await p.evaluate(() => point(1.72, 0.94, 0.42))
    const dir = await mkdtemp(join(tmpdir(), 'press-'))
    try {
      for (let f = 0; f < 78; f++) {
        await p.evaluate((f) => {
          if (f === 12 || f === 60) {
            onkeydown({ code: 'Space' })
            onkeyup({ code: 'Space' })
          }
          if (f >= 12 && f < 20) onmousemove({ movementX: 8, movementY: -14 })
          if (f >= 52 && f < 60) onmousemove({ movementX: -8, movementY: 2 })
          step(1 / 24)
        }, f)
        await p.screenshot({ path: join(dir, f + '.jpg'), quality: 90 })
      }
      const end = await p.evaluate(() => read())
      assert.ok(end.hands.every((c) => c?.lid && c.shakes === 4))
      assert.equal(end.shaker.feed.finished, 2)
      execFileSync('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-framerate',
        '24',
        '-i',
        join(dir, '%d.jpg'),
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '19',
        '-movflags',
        '+faststart',
        'cap-press.mp4',
      ])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
