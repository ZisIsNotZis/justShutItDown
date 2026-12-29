import { footprint, clearance } from '../../src/aisle.js'
import { merge } from '../../src/sync.js'
import { yieldPeak } from '../../src/motion-grid.js'
import { sportsMorning, startShift } from '../../tools/sim/simulate-sports.mjs'
import { overnight as scrapMorning } from '../../tools/scrap-fixture.mjs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../..', import.meta.url))
import { availableCups } from '../../src/cup-stock.js'
import { teaDemandMl } from '../../src/tea-plan.js'
import { latteMorning, makeLatte } from '../../tools/sim/simulate-regular.mjs'
import { ready as pearlVelvetOrder } from '../../tools/pearl-velvet.mjs'
import { traceShakePans } from '../../tools/shake-probe.mjs'
import { install } from '../../src/labels.js'
import { prepared as velvetOrder } from '../../tools/velvet-fixture.mjs'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { act, tick } from '../../src/shop.js'
import { earned, open as openOffice } from '../../tools/sim/simulate-office.mjs'
import { handover, pair as sugarPair } from '../../tools/mixed-sugar.mjs'
import { missedBags } from '../../tools/waste-fixture.mjs'
import { room, asSeat } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const portable = process.argv.includes('--portable')
const dir = await mkdtemp(join(tmpdir(), 'teatest-')),
  file = join(dir, portable ? '你还是关店吧-双人.json' : 'world.json')
const hostFile = portable ? join(dir, '复制出来的主机.mjs') : join(root, 'serve.mjs')
if (portable) await copyFile(join(root, 'dist', '双人开店.mjs'), hostFile)
let server, urls
const checkedSchool = new Set()
const wall = process.argv.includes('--wall-pass')
const meeting = wall || process.argv.includes('--meeting')
async function checkArms(page) {
  const arms = await page.evaluate(() => window.armSample)
  console.log(arms)
  assert.ok(arms.poses > 0 && arms.gap < 1e-6 && arms.shortest > 0.99 && arms.longest < (wall ? 1.11 : 1.001))
}
async function start() {
  const probe = meeting || process.argv.includes('--crossing')
  if (probe) await (await import('./crossing-probe.mjs')).buildProbe(dir)
  server = spawn(process.execPath, [hostFile], {
    cwd: probe || portable ? dir : root,
    env: { ...process.env, TEA_HOST: '127.0.0.1', PORT: '0',
      ...(portable ? { HOME: dir, USERPROFILE: dir, TEA_SAVE: '', NODE_PATH: '' } : { TEA_SAVE: file }) },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  let buffer = ''
  for await (const data of server.stdout) {
    buffer += data
    urls = buffer.match(/http:\/\/[^\s]+/g)
    if (urls?.length === 2) break
  }
  assert.equal(urls?.length, 2)
  if (portable) {
    assert.ok(buffer.includes(file))
    const base = new URL(urls[0]).origin
    for (const path of ['/index.js', '/双人开店.mjs', '/你还是关店吧-双人.json'])
      assert.equal((await fetch(base + path)).status, 404)
  }
}
async function stop() {
  if (server?.exitCode == null && server?.signalCode == null && server) {
    const end = once(server, 'exit')
    server.kill()
    await end
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
let wireRelay
const links = new Map()
const slowLink = process.argv.includes('--jitter')
async function page(seat) {
  const p = await browser.newPage({ viewport: { width: 1000, height: 660 } })
  if (slowLink) {
    const { delayShopLink } = await import('./shop-link-probe.mjs')
    links.set(p, await delayShopLink(p, seat))
  }
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript({ content: `window.mergeFrame = ${merge.toString()}` })
  await p.addInitScript(() => {
    window.requestAnimationFrame = (f) => (window.advance = f)
    window.WebSocket = class extends WebSocket {
      send(packet) {
        const { id, h, teaRack, revision, melonStep } = JSON.parse(packet)
        if (id != null) {
          const recent = (window.recentActions ??= [])
          recent.push({ id, h, teaRack, revision, melonStep })
          if (recent.length > 4) recent.shift()
        }
        super.send(packet)
      }
      constructor(...args) {
        super(...args)
        window.wire = this
        this.addEventListener('message', (e) => {
          if (this.dropWorld) {
            e.stopImmediatePropagation()
            return
          }
          const data = JSON.parse(e.data)
          if (window.path && (data.s?.positions || data.patch?.positions))
            window.path.push(data.s?.positions ?? data.patch.positions)
          if (data.peerMove) (window.peerMoves ??= []).push(data.peerMove)
          if (data.peerDrop) (window.falls ??= []).push(data.peerDrop)
          if (data.transfer) (window.moves ??= []).push(data.transfer)
          if (data.reentry) window.reentry = data.reentry
          if (data.msg) window.lastReply = data.msg
          if (data.s) {
            window.snap = data
            window.snapshotWire = this
          }
          if (data.removed?.includes('valveRemaining')) window.valveCleared = true
          if (data.edits?.printer) window.rollEdits = (window.rollEdits ?? 0) + 1
          if (data.patch) {
            window.mergeFrame(snap.s, data)
            snap.peer = data.peer
            window.patches = (window.patches || 0) + 1
          }
        })
      }
    }
    localStorage.tea1 = 'solo untouched'
  })
  if (seat === 0 && process.argv.includes('--wire-cut')) {
    const { wireProbe } = await import('./shop-wire-probe.mjs')
    wireRelay = await wireProbe(urls[seat])
  }
  await p.goto(seat === 0 && wireRelay ? wireRelay.address : urls[seat])
  await p.waitForFunction(() => window.snap && window.advance && !document.querySelector('#start').disabled, null, {
    polling: 50,
    timeout: 6000,
  })
  if (!checkedSchool.has(seat) && (process.argv.length === 2 || portable)) {
    checkedSchool.add(seat)
    const before = await p.evaluate(() => snap.s.time)
    const response = !portable && p.waitForResponse((r) => r.url().includes('.webm'), {
      timeout: 12000,
    })
    await p.evaluate(() => document.querySelector('#study').click())
    if (response) assert.equal((await response).headers()['content-type'], 'video/webm')
    await p.waitForFunction(
      () => document.querySelector('#school video').currentTime > 0.3,
      null,
      { polling: 50, timeout: 12000 },
    )
    if (seat === 1) {
      await p.waitForFunction(
        (t) => snap.peer === '上工' && snap.s.time > t,
        before,
        { polling: 50, timeout: 6000 },
      )
    } else assert.equal(await p.evaluate(() => snap.s.time), before)
    assert.deepEqual(
      await p.evaluate(() => [
        !!document.pointerLockElement,
        localStorage.tea1,
      ]),
      [false, 'solo untouched'],
    )
    await p.evaluate(() =>
      document.querySelector('#school [data-return]').click(),
    )
  }
  await p.evaluate(() => {
    Object.defineProperty(document, 'pointerLockElement', {
      get: () => (window.resting ? null : document.querySelector('canvas')),
    })
    document.querySelector('canvas').requestPointerLock = () => {}
    onmousedown({ button: 0 })
    document.onpointerlockchange()
    let time = performance.now(),
      x = snap.s.positions[snap.seat].x,
      pitch = -(snap.s.positions[snap.seat].pitch ?? -0.43)
    window.step = (d = 0.02) => {
      while (d > 1e-7) {
        const t = Math.min(0.095, d)
        advance((time += 1000 * t))
        d -= t
      }
    }
    step()
    let lane = 1.54
    window.front = () => {
      step()
      onkeydown({ code: 'KeyW' })
      step(0.6 / 2.25)
      onkeyup({ code: 'KeyW' })
      lane -= 0.6
    }
    window.backLane = () => {
      onkeydown({ code: 'KeyS' })
      step(0.6 / 2.25)
      onkeyup({ code: 'KeyS' })
      lane += 0.6
    }
    window.point = (where, y, z = 0.27) => {
      const code = where > x ? 'KeyD' : 'KeyA'
      onkeydown({ code })
      step(Math.abs(where - x) / 2.25)
      onkeyup({ code })
      x = where
      const a = Math.atan2(1.57 - y, lane - z)
      onmousemove({ movementX: 0, movementY: (a - pitch) / 0.002 })
      pitch = a
      step()
    }
    window.click = (button = 0) => {
      onmousedown({ button })
      onmouseup({ button })
      step()
    }
  })
  return p
}
async function wait(p, fn, timeout = 4500) {
  await p
    .waitForFunction(fn, null, { polling: 50, timeout })
    .catch(async (e) => {
      console.log(
        await p.evaluate(() => [
          { connection: wire.readyState, current: window.snapshotWire === wire,
            link: document.querySelector('#link')?.innerText,
            ack: snap.s.poseAck, stock: snap.s.cupStock },
          snap.s.positions,
          window.recentActions,
          [snap.s.staff, snap.s.prepper].map(w => w && ({
            task: w.task, target: w.target, x: w.x, z: w.z, yieldSeat: w.yieldSeat,
          })),
          [snap.s.time, snap.s.open, snap.s.slots[1]?.tea, snap.s.tea, snap.peer],
          window.lastReply,
          document.querySelector('#tips').innerText,
        ]),
      )
      throw e
    })
}
async function listenForStrikes(a, b) {
  for (const p of [a, b])
    await p.evaluate(() => {
      window.bass = []
      window.pressNotes = []
      window.rimNotes = 0
      const set = AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime = function (value, t) {
        if ([190, 178, 166, 154].includes(value)) pressNotes.push(value)
        if (value === 1780) window.rimNotes++
        if ([163, 151, 139, 127].includes(value)) bass.push(value)
        return set.call(this, value, t)
      }
    })
}
async function reach(a, b) {
  await b.evaluate(() => wire.send(JSON.stringify({ id: '取杯', h: 0 })))
  await wait(b, () => window.lastReply?.includes('工位太远'))
  assert.equal(await b.evaluate(() => snap.s.partner.hands[0]), null)
  await a.evaluate(() => {
    point(-1.78, 1.285)
    const send = wire.send.bind(wire)
    wire.send = (packet) => {
      if (JSON.parse(packet).id === '取杯') window.delayedCup = packet
      else send(packet)
    }
    click()
    wire.send = send
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(b, () => snap.s.moving === '取杯')
  await a.evaluate(() =>
    wire.send(JSON.stringify({ id: '后台', move: true, h: 0 })),
  )
  await wait(a, () => window.lastReply?.includes('落点太远'))
  await a.evaluate(() => {
    step()
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
  })
  await wait(b, () => snap.s.slide?.cm === 4)
  await a.evaluate(() => {
    step()
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(b, () => snap.s.offsets?.取杯 === 4 && !snap.s.moving)
  await wait(a, () => snap.s.offsets?.取杯 === 4 && !snap.s.moving)
  assert.equal(await a.evaluate(() => JSON.parse(delayedCup).station), '左二')
  await a.evaluate(() => wire.send(delayedCup))
  await wait(a, () => window.lastReply?.includes('工位挪过了'))
  assert.equal(await a.evaluate(() => snap.s.hands[0]), null)
  await a.evaluate(() => step())
  await a.screenshot({ path: 'moved-rack.jpg', quality: 94 })
  await a.evaluate(() => {
    step()
    point(-2.82, 1.285)
  })
  await wait(b, () => snap.s.positions[0].x < -2.7)
  await b.evaluate(() => {
    point(-1.74, 1.285)
    click()
  })
  await wait(a, () => !!snap.s.partner.hands[0])
  assert.deepEqual(errors, [])
  console.log(
    '远取、远放均拒绝，横移后近取同步',
    await a.evaluate(() => snap.s.positions),
  )
}
async function melonDrag(a, b) {
  const keepCutting = process.argv.includes('--keep-cutting')
  // Withhold both actions until after crossing. No pickup snapshot can
  // have reached the client while it crossed the destination.
  for (const [h, source, target] of [
    [1, '取瓜', '洗瓜'],
    [0, '洗瓜', '切瓜'],
  ]) {
    const packets = await a.evaluate(
      ([h, keep]) => {
        const send = wire.send.bind(wire)
        const held = []
        wire.send = (packet) =>
          JSON.parse(packet).id != null ? held.push(packet) : send(packet)
        if (h) point(-4.03, 1.06, 0.37)
        else point(-3.53, 1.044, 0.32)
        onmousedown({ button: 2 * h })
        if (h) point(-3.53, 1.044, 0.32)
        else point(-3, 1.1)
        if (h || !keep) onmouseup({ button: 2 * h })
        wire.send = send
        held.forEach(send)
        return held.map((packet) => JSON.parse(packet).id)
      },
      [h, keepCutting],
    )
    console.log(packets)
    assert.deepEqual(packets, [source, target])
    if (h) {
      for (const p of [a, b])
        await wait(p, () => snap.s.prep.sink?.remaining === 0)
    } else {
      for (const p of [a, b]) await wait(p, () => snap.s.prep.board?.cuts === 0)
    }
  }
  if (keepCutting) {
    for (let cuts = 1; cuts <= 7; cuts++) {
      await wait(a, () => snap.s.time - snap.s.prep.lastCut >= 0.22)
      await a.evaluate(() => step(0.26))
      // Both clients must see this stroke before advancing the next
      // synthetic frame. Their snapshots can arrive in either order.
      for (const p of [a, b])
        await p.waitForFunction(
          (n) => (n === 7 ? snap.s.melon === 5 : snap.s.prep.board?.cuts === n),
          cuts,
          { polling: 50, timeout: 4000 },
        )
    }
    await a.evaluate(() => onmouseup())
    for (const p of [a, b])
      await wait(
        p,
        () =>
          snap.s.melon === 5 &&
          snap.s.prep.rinds === 1 &&
          snap.s.supply.stock === 1,
      )
    assert.deepEqual(errors, [])
    return
  }
  await a.evaluate(() => {
    onmousedown({ button: 0 })
    step(0.1)
  })
  await wait(b, () => snap.s.prep.board?.cuts === 1)
  await a.evaluate(() => onmouseup())
  assert.deepEqual(errors, [])
}

async function doubleRack(a, b) {
  const queue = async (p, x = -1.72) =>
    p.evaluate((pad) => {
      window.buffered = []
      const send = wire.send.bind(wire)
      wire.send = (packet) => {
        if (JSON.parse(packet).id != null) buffered.push(JSON.parse(packet))
        else send(packet)
      }
      const space = () => {
        onkeydown({ code: 'Space' })
        onkeyup({ code: 'Space' })
      }
      point(-1.78, 1.18, 0.14)
      space()
      space()
      point(pad, 0.94, 0.42)
      space()
      wire.send = send
      return buffered
    }, x)
  const flush = async (p) =>
    p.evaluate(() =>
      buffered.forEach((packet) => wire.send(JSON.stringify(packet))),
    )
  const packets = await queue(a)
  assert.deepEqual(
    packets.map((p) => p.id),
    ['双抽杯', '双放4'],
  )
  assert.equal(packets[0].drawSequence, packets[1].afterDraw)
  assert.equal(packets[0].station, '左二')
  await a.evaluate(() => {
    point(-1.78, 1.285)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(b, () => snap.s.moving === '取杯')
  await wait(a, () => snap.s.moving === '取杯')
  await a.evaluate(() => {
    step()
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
  })
  await wait(a, () => snap.s.slide?.cm === 4)
  await a.evaluate(() => {
    step()
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(a, () => snap.s.offsets?.取杯 === 4 && !snap.s.moving)
  await flush(a)
  await wait(a, () => window.lastReply?.includes('双抽未接上'))
  assert.equal(await a.evaluate(() => snap.s.ledger.flows.杯材), undefined)
  await a.evaluate(() => {
    step()
    point(-2.82, 1.285)
  })
  await wait(b, () => snap.s.positions[0].x < -2.7)
  const next = await queue(b)
  assert.equal(next[0].station, '左二+4')
  assert.equal(next[1].afterDraw, next[0].drawSequence)
  await flush(b)
  for (const p of [a, b]) {
    await wait(p, () => snap.s.slots[4] && snap.s.slots[5])
    assert.deepEqual(
      await p.evaluate(() => [
        snap.s.ledger.flows.杯材,
        ...snap.s.hands,
        ...snap.s.partner.hands,
      ]),
      [-60, null, null, null, null],
    )
  }
  await wait(b, () => window.moves?.length === 2)
  await b.evaluate(() => step(0.4))
  await b.screenshot({ path: 'coop-draw.jpg', quality: 92 })
  assert.deepEqual(errors, [])
  const race = await queue(b, -1.08)
  assert.equal(race[1].id, '双放6')
  await a.evaluate(() => {
    const send = (id, revision) =>
      wire.send(JSON.stringify({ id, h: 0, revision }))
    send('取杯')
    send(6, snap.s.revisions[6])
  })
  await wait(b, () => !!snap.s.slots[6])
  await flush(b)
  await wait(b, () => window.lastReply?.includes('杯位变了'))
  for (const p of [a, b]) {
    await wait(p, () => snap.s.ledger.flows.杯材 === -150)
    assert.deepEqual(
      await p.evaluate(() => [
        snap.s.slots.filter(Boolean).length,
        snap.s.slots[7],
      ]),
      [3, null],
    )
    assert.equal(
      await p.evaluate(
        () => [...snap.s.hands, ...snap.s.partner.hands].filter(Boolean).length,
      ),
      2,
    )
  }
  assert.ok(await b.evaluate(() => snap.s.hands.every(Boolean)))
  assert.deepEqual(errors, [])
  console.log('搭档占一垫，双放作废，两杯留手')
  console.log('旧杯架双抽与跟放作废，换席双抽跟放同步，扣六角')
}
async function sealedRelay(a, b) {
  // Aim from separate standing positions. Only the host advances the shift.
  await a.evaluate(() => {
    let yaw = 0
    window.aim = (x, y, z) => {
      const dx = x - 2.17,
        dz = 1.54 - z
      point(2.17, y, 1.54 - Math.hypot(dx, dz))
      const angle = Math.atan2(dx, dz)
      onmousemove({ movementX: (angle - yaw) / 0.002, movementY: 0 })
      yaw = angle
      step(0.05)
    }
    aim(3.47, 0.622, 0.65)
    click()
  })
  await wait(b, () => snap.s.bays.甲位?.straws === 1)
  await b.evaluate(() => {
    point(3.47, 0.622, 0.65)
    click(2)
  })
  await wait(a, () => snap.s.bays.甲位.straws === 2)
  const delayed = await a.evaluate(() => {
    aim(3.356, 1.2725, -0.037)
    const send = wire.send.bind(wire)
    let held
    wire.send = (packet) => {
      if (JSON.parse(packet).id === '抽甲位0') held = packet
      else send(packet)
    }
    onkeydown({ code: 'KeyQ' })
    onkeyup({ code: 'KeyQ' })
    wire.send = send
    window.releaseCup = () => send(held)
    return held && JSON.parse(held).id
  })
  assert.equal(delayed, '抽甲位0')
  await b.evaluate(() => {
    point(3.47, 1.109, 0.347)
    click()
  })
  await wait(a, () => snap.s.bays.甲位?.sealed)
  await a.evaluate(() => releaseCup())
  await wait(a, () => window.lastReply?.includes('袋内杯子变了'))
  await wait(b, () => snap.s.bays.甲位?.sealed)
  await b.evaluate(() => {
    point(3.356, 1.2725, -0.037)
    onkeydown({ code: 'KeyQ' })
    onkeyup({ code: 'KeyQ' })
  })
  await wait(
    a,
    () => snap.s.bays.甲位?.torn && snap.s.partner.hands[0]?.label.n === 1,
  )
  // The partner's view can update before the actor sees the extracted cup.
  await wait(b, () => snap.s.bays.甲位?.torn && snap.s.hands[0]?.label.n === 1)
  await b.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
  })
  await wait(b, () => snap.s.bays.甲位.cups.length === 2)
  await b.evaluate(() => {
    point(3.47, 1.109, 0.347)
    click(2)
  })
  await wait(
    a,
    () => snap.s.bays.甲位?.sealed && snap.s.ledger.flows.补封签 === -5,
  )
  await wait(b, () => snap.s.bays.甲位?.sealed)
  await b.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
  })
  await wait(a, () => !snap.s.bays.甲位 && snap.s.partner.hands[0]?.sealed)
  await a.evaluate(() => aim(3.47, 1.235, 1.54))
  await b.evaluate(() => {
    point(3.47, 1.31, 0.27)
    onmousemove({ movementX: -Math.PI / 0.004, movementY: 0 })
    step(0.1)
  })
  await wait(
    a,
    () => snap.s.positions[1].yaw > 1.5 && snap.s.positions[0].yaw < -1.5,
  )
  await b.keyboard.press('y')
  await wait(
    a,
    () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > 0.23,
  )
  await a.evaluate(() => step(0.1))
  assert.match(
    await a.locator('#tips').innerText(),
    /2 杯 · 已封袋 · 吸管 2 支/,
  )
  await a.screenshot({ path: 'relay-sealed.jpg', quality: 94 })
  await a.keyboard.press('u')
  await wait(b, () => snap.s.partner.hands[1]?.sealed && !snap.s.hands[0])
  await wait(a, () => snap.s.hands[1]?.sealed)
  const bag = await a.evaluate(() => {
    aim(3.47, 1.002, 0.367)
    return snap.s.hands[1]
  })
  assert.deepEqual(
    bag.cups.map((c) => c.label.n),
    [2, 1],
  )
  assert.deepEqual(bag.pockets, [1, 0])
  await a.screenshot({ path: 'relay-received.jpg', quality: 94 })
  await a.evaluate(() => click(2))
  await Promise.all([a, b].map((p) => wait(p, () => snap.s.bays.甲位?.sealed)))
  await Promise.all(
    [a, b].map((p) => wait(p, () => snap.s.served === 2, 48000)),
  )
  for (const p of [a, b]) {
    const end = await p.evaluate(() => snap.s)
    assert.equal(end.ledger.flows.补封签, -5)
    assert.equal(end.ledger.flows.售茶, 800)
    assert.equal(end.bays.甲位, null)
    assert.ok([...end.hands, ...end.partner.hands].every((c) => !c))
    assert.equal(end.book.departures.at(-1).sealed, true)
  }
  assert.deepEqual(errors, [])
  console.log('两席各配一支，拦下旧抽杯，撕签重封后当面交袋，骑手取走两杯')
}

async function passMilk(a, b) {
  // Hold a real click until the buyer has left the counter.
  await a.evaluate(() => {
    window.rotate = (angle) => {
      onmousemove({ movementX: angle / 0.002, movementY: 0 })
      step()
    }
    point(0.205, 0.54, 0.31)
    rotate(Math.PI)
    const send = wire.send.bind(wire)
    wire.send = (data) => {
      if (JSON.parse(data).id === '订小奶') window.late = data
      else send(data)
    }
    click()
    wire.send = send
    if (!window.late) throw Error('没点中小盒牌')
    rotate(-Math.PI)
    point(-3.6, 0.54, 0.31)
  })
  await wait(b, () => snap.s.positions[0].x < -3.2, 12000)
  await a.evaluate(() => wire.send(late))
  await wait(a, () => window.lastReply?.includes('工位太远'))
  assert.equal(await b.evaluate(() => snap.s.money), 30)
  await a.evaluate(() => {
    point(0.205, 0.54, 0.31)
    rotate(Math.PI)
    click()
  })
  await wait(b, () => snap.s.dairy.small === true)
  assert.equal(await b.evaluate(() => snap.s.money), 24)
  await a.evaluate(() => {
    rotate(-Math.PI)
    point(-1.52, 0.41, 3.08 - 2.836)
    rotate(Math.PI)
  })
  await wait(a, () => snap.s.dairy.dock.length === 2, 40000)
  await a.evaluate(() => {
    step()
    click()
  })
  await wait(b, () => snap.s.partner.hands[0]?.small)
  await a.evaluate(() => {
    rotate(-Math.PI)
    point(-0.4, 1.57)
    rotate(Math.PI / 2)
  })
  await b.evaluate(() => {
    point(0.86, 1.57)
    onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: 0 })
    step()
  })
  await wait(
    a,
    () => snap.s.positions[0].yaw < -1 && snap.s.positions[1].yaw > 1,
  )
  const exposure = await a.evaluate(() => {
    step()
    onkeydown({ code: 'KeyY' })
    return snap.s.hands[0].exposed
  })
  await wait(b, () => snap.s.offer && !snap.s.offer.mine)
  assert.match(
    await b.evaluate(() => snap.s.offer.name),
    /390 ml · 至第3天 · 离柜余/,
  )
  await b.evaluate(() => {
    step()
    onkeydown({ code: 'KeyU' })
  })
  await wait(a, () => !snap.s.hands[0] && snap.s.partner.hands[1]?.small)
  await b.evaluate(() => {
    onmousemove({ movementX: Math.PI / 2 / 0.002, movementY: 0 })
    point(0.86, 0.69, 0.31)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step()
    click(2)
  })
  await wait(a, () => snap.s.dairy.shelf.length === 1)
  const pack = await a.evaluate(() => snap.s.dairy.shelf[0])
  assert.ok(pack.small && pack.exposed >= exposure && pack.through === 3)
  assert.equal(await b.evaluate(() => snap.s.dairy.dock.length), 1)
  assert.deepEqual(errors, [])
  await b.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(0.701, 0.455, 3.08 - 2.655)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step()
    const send = wire.send.bind(wire)
    wire.send = (data) => {
      if (JSON.parse(data).id === '夹奶0') window.selection = data
      send(data)
    }
    click()
    wire.send = send
  })
  await wait(a, () => snap.s.dairy.shelf[0]?.clip)
  await b.evaluate(() => wire.send(selection))
  await wait(b, () => window.lastReply?.includes('奶架变了'))
  await b.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(0.86, 1.07, 3.08 - 2.864)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step()
    click()
  })
  // Arrival order of the two independent WebSocket updates isn't guaranteed.
  await Promise.all(
    [a, b].map((p) => wait(p, () => snap.s.kitchen.milk === 390)),
  )
  for (const p of [a, b])
    assert.equal(await p.evaluate(() => snap.s.ledger.milkLots.chosen), 1)
  assert.deepEqual(errors, [])
  console.log('双人小盒交接', exposure, pack)
}
async function passing(a, b) {
  await a.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(1)
    onkeyup({ code: 'KeyD' })
  })
  await wait(b, () => snap.s.positions[0].x > 0.15)
  const gap = await b.evaluate(
    () => snap.s.positions[1].x - snap.s.positions[0].x,
  )
  assert.ok(Math.abs(gap - 0.49) < 1e-6)
  await a.evaluate(() => front())
  await wait(b, () => snap.s.positions[0].z < 0.95)
  await a.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(0.6)
    onkeyup({ code: 'KeyD' })
  })
  await wait(b, () => snap.s.positions[0].x > 1.5)
  console.log(
    '迎面停步后从前排绕过',
    gap,
    await b.evaluate(() => snap.s.positions),
  )
  assert.deepEqual(errors, [])
}
async function carry(a, b) {
  await b.evaluate(() => point(3.22, 1.31))
  await wait(a, () => snap.s.positions[1].x > 3.2)
  await a.evaluate(() => {
    point(1.1, 1.386)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(b, () => snap.s.moving === '加冰' && snap.s.mover === 0)
  await wait(a, () => snap.s.moving === '加冰' && snap.s.mover === 0)
  await a.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.004, movementY: 0 })
    onkeydown({ code: 'KeyW' })
    step(0.28)
    onkeyup({ code: 'KeyW' })
  })
  await wait(b, () => snap.s.positions[0].x > 1.48)
  await b.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.004, movementY: 0 })
    step()
  })
  assert.match(await b.locator('#tips').textContent(), /搭档正在搬加冰台/)
  await b.screenshot({ path: 'partner-carry.jpg', quality: 94 })
  // Walk up to the tray, then try pushing through from the carrier's side.
  const forward = () => {
    onkeydown({ code: 'KeyW' })
    step(0.7)
    onkeyup({ code: 'KeyW' })
  }
  await b.evaluate(forward)
  await wait(a, () => snap.s.positions[1].x < 2.5)
  await a.evaluate(forward)
  await a.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(0.1)
    onkeyup({ code: 'KeyD' })
  })
  await wait(b, () => snap.s.positions[0].z > 1.65)
  const gap = await b.evaluate(
    () => snap.s.positions[1].x - snap.s.positions[0].x,
  )
  assert.ok(Math.abs(gap - 0.928) < 0.001, '托盘安全间距 ' + gap)
  console.log('迎面停步间距', gap)
  await a.evaluate((loss) => {
    window.resting = true
    if (!loss) return document.onpointerlockchange()
    window.graphics = document
      .querySelector('canvas')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context')
    graphics.loseContext()
  }, process.argv.includes('--graphics'))
  await wait(
    b,
    () => snap.peer === '休息' && !snap.s.moving && snap.s.mover === null,
  )
  if (process.argv.includes('--graphics')) {
    assert.match(await a.locator('#entryError').innerText(), /你已休息/)
    const before = await b.evaluate(() => snap.s.time)
    await b.waitForFunction((t) => snap.s.time > t + 0.2, before, {
      polling: 50,
      timeout: 4000,
    })
    await a.evaluate(
      () =>
        new Promise((resolve) => {
          document.querySelector('canvas').addEventListener(
            'webglcontextrestored',
            () => {
              step()
              resolve()
            },
            { once: true },
          )
          graphics.restoreContext()
        }),
    )
    assert.match(await a.locator('#entryError').innerText(), /画面已恢复/)
    assert.equal(await b.evaluate(() => snap.peer), '休息')
  }
  await b.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.004, movementY: 0 })
    step()
    onkeydown({ code: 'KeyD' })
    step((3.22 - snap.s.positions[1].x) / 2.25)
    onkeyup({ code: 'KeyD' })
    point(1.1, 1.386)
    onkeydown({ code: 'KeyF' })
    onkeyup({ code: 'KeyF' })
  })
  await wait(b, () => snap.s.moving === '加冰' && snap.s.mover === 1)
  await a.evaluate(() => {
    window.resting = false
    document.onpointerlockchange()
    step()
  })
  await wait(a, () => snap.s.mover === 1)
  await a.evaluate(() => step())
  assert.match(await a.locator('#tips').textContent(), /搭档正在搬加冰台/)
  await b.close()
  await wait(a, () => snap.peer === '离线' && !snap.s.moving)
  assert.equal(await a.evaluate(() => snap.s.layout.加冰), '右一')
  assert.deepEqual(errors, [])
  console.log('双向搬台、转向移动、休息归位、断开归位通过')
}
async function frontLane(a, b) {
  await b.evaluate(() => front())
  await wait(a, () => Math.abs(snap.s.positions[1].z - 0.94) < 0.001)
}
async function regression(a, b) {
  await frontLane(a, b)
  await a.evaluate(() => {
    point(-1.78, 1.1)
    click()
  })
  await wait(b, () => snap.s.partner.hands[0])
  await a.evaluate(() => {
    point(-0.36, 0.94)
    click()
  })
  await wait(b, () => snap.s.slots[0])
  await b.evaluate(() => {
    point(-0.36, 1.08)
    click(2)
  })
  await wait(a, () => snap.s.partner.hands[1] && !snap.s.slots[0])
  await b.evaluate(() => {
    point(0.36, 0.94)
    click(2)
  })
  await wait(a, () => snap.s.slots[2])
  await Promise.all([a, b].map((p) => p.evaluate(() => point(0.36, 1.08))))
  await Promise.all([a, b].map((p) => p.evaluate(() => click())))
  await Promise.all([a, b].map((p) => wait(p, () => !snap.s.slots[2])))
  const state = await a.evaluate(() => snap.s)
  const winner = state.hands[0] ? a : b
  await wait(winner, () => window.moves?.some((m) => m.id === 2 && m.taking))
  const receipts = await Promise.all(
    [a, b].map((p) => p.evaluate(() => window.moves)),
  )
  assert.equal(receipts.flat().filter((m) => m.id === 2 && m.taking).length, 1)
  assert.deepEqual(receipts[0].slice(0, 2), [
    { id: '取杯', h: 0, taking: true, loose: true },
    { id: 0, h: 0, taking: false },
  ])
  assert.deepEqual(receipts[1].slice(0, 2), [
    { id: 0, h: 1, taking: true },
    { id: 2, h: 1, taking: false },
  ])
  assert.equal(
    [...state.hands, ...state.partner.hands].filter(Boolean).length,
    1,
  )
  assert.equal(state.ledger.flows.杯材, -30)
  for (const p of [a, b]) {
    assert.ok(await p.evaluate(() => window.patches > 0))
    await p.evaluate(() => step())
    assert.match(await p.locator('#info').textContent(), /29\.70/)
  }
  assert.equal(await a.evaluate(() => localStorage.tea1), 'solo untouched')
  await b.evaluate(() => {
    point(1.42, 1.1)
    onkeydown({ code: 'KeyS' })
    step(0.46)
    onkeyup({ code: 'KeyS' })
  })
  await a.evaluate(() => {
    point(0.9, 1.32)
    onkeydown({ code: 'KeyW' })
    step(0.21)
    onkeyup({ code: 'KeyW' })
    step(0.05)
  })
  await wait(
    b,
    () => snap.s.positions[0].x > 0.86 && snap.s.positions[0].z < 1.2,
  )
  await b.evaluate(() => step())
  await b.screenshot({ path: 'coop.jpg' })
  await a.close()
  await wait(b, () => snap.peer === '离线')
  const c = await page(0)
  await wait(b, () => snap.peer === '上工')
  assert.deepEqual(await c.evaluate(() => snap.s.hands), state.hands)
  await c.close()
  await b.close()
  await stop()
  const saved = JSON.parse(await readFile(file))
  assert.equal(saved.money, 29.7)
  assert.ok(saved.positions.every(pos => Number.isFinite(pos.pitch)))
  await start()
  const back = await page(1)
  assert.deepEqual(await back.evaluate(() => snap.s.hands), state.partner.hands)
  await back.close()
  await stop()
  const pourState = room()
  pourState.hands[0] = { ...cup(), tea: 300, until: 300 }
  pourState.slots[0] = cup()
  await writeFile(file, JSON.stringify(pourState))
  await start()
  const pourer = await page(0),
    helper = await page(1)
  await wait(pourer, () => snap.peer === '上工')
  await frontLane(pourer, helper)
  const sideView = process.argv.includes('--poster')
  await helper.evaluate((sideView) => {
    if (sideView) {
      point(0.86, 1.26)
      onmousemove({ movementX: -672, movementY: -102 })
      step()
    } else point(0.08, 1.16)
    // Record the first transfer before the 210 ms visual signal expires.
    wire.addEventListener('message', () => {
      if (snap.s.slots[0]?.tea > 0 && !window.firstTransfer)
        window.firstTransfer = { pad: snap.s.peerPour?.[0] }
    })
  }, sideView)
  await pourer.evaluate((sideView) => {
    if (sideView) front()
    point(-0.36, 1.06)
    onkeydown({ code: 'KeyQ' })
    step(0.1)
  }, sideView)
  await wait(helper, () => snap.s.slots[0]?.tea > 0)
  await helper.evaluate(() => {
    if (window.firstTransfer?.pad !== 0) throw Error('左手分茶落点丢失')
    step()
  })
  await helper.screenshot({ path: 'partner-pour.jpg' })
  if (sideView) {
    await pourer.evaluate(() => backLane())
    await wait(helper, () => snap.s.positions[0].z > 1.49)
    await helper.evaluate(() => onmousemove({ movementX: 672, movementY: 102 }))
  }
  await helper.evaluate(() => {
    point(-0.36, 1.06)
    click(2)
  })
  await wait(pourer, () => !snap.s.slots[0] && snap.s.partner.hands[1]?.tea > 0)
  await wait(helper, () => !snap.s.slots[0] && snap.s.peerPour[0] === null)
  const before = await pourer.evaluate(() => snap.s.hands[0].tea)
  await pourer.evaluate(() => {
    step(0.5)
    onkeyup({ code: 'KeyQ' })
    point(-0.36, 0.94)
    click()
  })
  await wait(helper, () => snap.s.slots[0]?.tea > 0 && snap.s.hands[1]?.tea > 0)
  const pair = await helper.evaluate(() => [
    snap.s.slots[0].tea,
    snap.s.hands[1].tea,
  ])
  assert.equal(pair[0], before)
  assert.equal(pair[0] + pair[1], 300)
  console.log('分茶时搭档取杯后停止扣茶', pair)
  await pourer.close()
  await helper.close()
  await stop()
  const watches = room()
  watches.money = 100
  await writeFile(file, JSON.stringify(watches))
  await start()
  const first = await page(0),
    second = await page(1)
  await wait(first, () => snap.peer === '上工')
  await first.evaluate(() => {
    point(-1.57, 2.12, -0.12)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step()
    click()
  })
  await wait(first, () => snap.s.monitor)
  await first.evaluate(() => {
    onkeydown({ code: 'KeyW' })
    step(0.6 / 2.25)
    onkeyup({ code: 'KeyW' })
    point(-1.57, 2.89, 0.78)
    click()
  })
  await wait(second, () => snap.s.bands?.length === 2)
  await wait(second, () => snap.s.positions[0].z > 2.1)
  await second.evaluate(() => {
    point(-1.78, 1.1)
    click(2)
  })
  await wait(first, () => snap.s.partner.hands[1])
  // The observing tab can receive its patch before the player holding the cup.
  await wait(second, () => snap.s.hands[1])
  await second.evaluate(() => {
    point(-0.36, 0.94)
    click(2)
  })
  await wait(first, () => snap.s.slots[0])
  const measured = await first.evaluate(() =>
    snap.s.bands.map((b) => b.current),
  )
  assert.equal(measured[0].routes, undefined)
  const leg = measured[1].routes['取杯 → 阀左垫']
  assert.equal(leg.count, 1)
  assert.ok(Math.abs(leg.metres - 1.42) < 1e-6)
  assert.equal(measured[0].metres, 0)
  assert.ok(Math.abs(measured[1].distances[2] - 1.42) < 1e-6)
  assert.ok(Math.abs(measured[1].metres - 3.85) < 1e-6)
  await second.close()
  await wait(first, () => snap.peer === '离线')
  const inactive = await first.evaluate(() => snap.s.bands[1].current.seconds)
  await wait(
    first,
    () =>
      snap.s.bands[0].current.seconds > snap.s.bands[1].current.seconds + 0.25,
  )
  assert.equal(
    await first.evaluate(() => snap.s.bands[1].current.seconds),
    inactive,
  )
  const rejoin = await page(1)
  await wait(first, () => snap.peer === '上工')
  await wait(rejoin, () => snap.s.bands[1].current.seconds > 0)
  assert.equal(
    await rejoin.evaluate(() => snap.s.bands[1].current.metres),
    measured[1].metres,
  )
  assert.deepEqual(
    await rejoin.evaluate(() => snap.s.bands[1].current.routes),
    measured[1].routes,
  )
  // Walk into the first player's vacant spot, then resume the first seat.
  const beforeBreak = await first.evaluate(() => {
    window.resting = true
    document.onpointerlockchange()
    return snap.s.bands[0].current.metres
  })
  await wait(rejoin, () => snap.peer === '休息')
  await rejoin.evaluate(() => {
    const [a, b] = snap.s.positions
    onkeydown({ code: 'KeyA' })
    step((b.x - a.x) / 2.25)
    onkeyup({ code: 'KeyA' })
    onkeydown({ code: 'KeyS' })
    step((a.z - b.z) / 2.25)
    onkeyup({ code: 'KeyS' })
    step()
  })
  await wait(first, () => {
    const [a, b] = snap.s.positions
    return Math.hypot(a.x - b.x, a.z - b.z) < 0.01
  })
  await first.evaluate(() => {
    window.resting = false
    document.onpointerlockchange()
    // Still holding left from before the new position reaches us.
    onkeydown({code: 'KeyA'})
  })
  await wait(rejoin, () => snap.peer === '上工')
  await wait(first, () => {
    const [a, b] = snap.s.positions
    return Math.hypot(a.x - b.x, a.z - b.z) >= 0.49
  })
  const resumed = await first.evaluate(() => {
    onkeydown({code: 'KeyA', repeat: true})
    step(0.1)
    onkeyup({code: 'KeyA'})
    return snap.s
  })
  assert.equal(resumed.gripEpoch, 1)
  assert.equal(resumed.bands[0].current.metres, beforeBreak)
  const [aPos, bPos] = resumed.positions
  assert.ok(Math.hypot(aPos.x - bPos.x, aPos.z - bPos.z) <= 0.55)
  assert.ok(Math.abs(bPos.x + 1.57) < 0.01 && Math.abs(bPos.z - 2.14) < 0.01)
  assert.equal(await first.evaluate(() => window.reentry), '原位有人，已在旁边上工')
  // Either side of the partner is valid. Walk outwards from the actual
  // landing point, with the first seat still facing the rear counter.
  await first.evaluate((code) => {
    onkeydown({ code })
    step(0.1)
    onkeyup({ code })
  }, aPos.x >= bPos.x ? 'KeyA' : 'KeyD')
  await wait(rejoin, () => snap.s.bands[0].current.metres > 0.22)
  const after = await rejoin.evaluate(() => snap.s.bands[0].current.metres)
  assert.ok(Math.abs(after - beforeBreak - 0.225) < 1e-6)
  console.log('同位复工避让且手环不计步', resumed.positions)
  await rejoin.close()
  await first.close()
  console.log('手环分席、下线停计、重连续记通过')
  assert.deepEqual(errors, [])
  console.log('双浏览器交接、争抢、断线恢复、主机重启、单机隔离通过')
}
async function milkSweep(a, b) {
  await frontLane(a, b)
  await b.evaluate(() => point(1.4, 1.06, 0.42))
  await a.evaluate(() => {
    point(1.08, 1.06, 0.42)
    onmousedown({ button: 0 })
    point(1.72, 1.06, 0.42)
    onmouseup()
  })
  await wait(b, () => snap.s.partner.hands[0]?.shots?.length === 3)
  await b.evaluate(() => {
    step()
    click(2)
  })
  await wait(a, () => snap.s.partner.hands[1]?.milk === 130)
  const snapshot = await a.evaluate(() => {
    step()
    return snap.s
  })
  assert.equal(snapshot.slots[10], null)
  assert.equal(snapshot.slots[9].milk, 130)
  assert.equal(snapshot.slots[11].milk, 130)
  assert.equal(snapshot.hands[0].count, 0)
  assert.equal(snapshot.partner.hands[1].meterDose, undefined)
  assert.deepEqual(errors, [])
  console.log('双席三杯连压，搭档取走中杯，390 ml 核对通过')
}
async function mixedIce(a, b) {
  const until = (fn) =>
    a.waitForFunction(fn, null, { polling: 50, timeout: 16000 })
  await until(
    () => snap.s.staff.served === 1 && snap.s.staff.task === '借过一下！',
  )
  const first = await a.evaluate(() => {
    step()
    return snap.s
  })
  assert.equal(first.staff.hands[1].label.n, 3)
  assert.equal(first.ice.reserve, 24)
  assert.equal(first.ice.bin, 12)
  assert.match(await a.locator('#tips').textContent(), /给我让一头/)
  await b.evaluate(() => {
    onkeydown({ code: 'KeyA' })
    step(0.4)
    onkeyup({ code: 'KeyA' })
  })
  await until(() => snap.s.ice.reserve === 23)
  await until(() => snap.s.staff.served === 2)
  const result = await a.evaluate(() => snap.s)
  assert.equal(result.ice.bin, 12)
  assert.equal(result.ledger.flows.售茶, 1900)
  assert.equal(result.syrup.left, 17)
  assert.equal(result.kitchen.milk, 520)
  assert.deepEqual(errors, [])
  console.log(
    '两人占位先交去冰杯，后门让路后交齐，实收',
    result.ledger.flows.售茶 / 100,
  )
}
function lastBag() {
  const world = room(earned())
  openOffice(world)
  for (let i = 0; i < 100; i++) {
    if (i % 4 === 0) {
      act(world, '打包袋', 0)
      act(world, '甲位', 0)
    }
    if (!availableCups(world)) tick(world, world.looseCups.eta)
    act(world, '取杯', 0)
    Object.assign(world.hands[0], {
      tea: 300,
      fruit: true,
      hits: 4,
      lid: true,
      ice: true,
      until: world.time + 150,
    })
    act(world, '标签机', 0)
    act(world, i === 99 ? 8 : '甲位', 0)
    if (i % 4 === 3 && i < 99) tick(world, 3)
  }
  assert.equal(world.served, 96)
  assert.equal(world.bays.甲位.cups.length, 3)
  world.positions[1].x = 3.47
  act(world, '请店员', 0)
  act(world, '店员装袋', 0)
  return world
}
async function sharedBag(a, b) {
  // Both aim at a two-cup bag before either click reaches the host.
  const intents = await Promise.all(
    [a, b].map((p) =>
      p.evaluate(() => {
        const dx = 3.47 - snap.s.positions[snap.seat].x,
          dz = 1.54 - 0.367
        point(3.47 - dx, 1.002, 1.54 - Math.hypot(dx, dz))
        onmousemove({ movementX: Math.atan2(dx, dz) / 0.002, movementY: 0 })
        step()
        const send = wire.send.bind(wire)
        let packet
        wire.send = (raw) => {
          if (JSON.parse(raw).id === '甲位') packet = raw
          else send(raw)
        }
        click()
        wire.send = send
        window.packNow = () => send(packet)
        return [
          snap.s.bays.甲位.cups.length,
          packet && JSON.parse(packet).bagIntent,
        ]
      }),
    ),
  )
  console.log(intents)
  assert.deepEqual(intents, [
    [2, '装杯/6/99'],
    [2, '装杯/6/100'],
  ])
  links.get(a)?.hold('甲位')
  await a.evaluate(() => packNow())
  await wait(b, () => snap.s.bays.甲位.cups.length === 3)
  await b.evaluate(() => {
    packNow()
    packNow()
  })
  await wait(b, () => window.lastReply?.includes('袋内变了'))
  for (const p of [a, b]) {
    await wait(p, () => snap.s.served === 100, 7000)
    assert.deepEqual(
      await p.evaluate(() => [
        snap.s.ledger.flows.售茶,
        snap.s.ledger.flows.打包袋,
        snap.s.hands[0],
        snap.s.bays.甲位,
      ]),
      [70000, -625, null, null],
    )
  }
  assert.deepEqual(errors, [])
  console.log('两人同袋装入99、100，重复包未提袋，收齐700元')
}
async function delayedBagLift(a, b, rush) {
  const before = await b.evaluate(() => {
    point(3.47, 1.002, 0.367)
    const send = wire.send.bind(wire)
    let held
    wire.send = (msg) => {
      if (JSON.parse(msg).id === '甲位') held = msg
      else send(msg)
    }
    click(2)
    wire.send = send
    window.releaseLift = () => send(held)
    return [snap.s.bays.甲位?.cups.length, JSON.parse(held)]
  })
  console.log('提袋请求', before)
  assert.equal(before[0], 3)
  if (rush) {
    await a.evaluate(() => {
      point(1.4, 0.3, 0.622)
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      point(0.65, 1.15)
    })
    await wait(b, () => snap.s.staff?.hands[1]?.cups?.length === 3, 9000)
    await b.evaluate(() => {
      step()
      click()
    })
    await wait(a, () => snap.s.bays.甲位?.cups.length === 0)
    await b.evaluate(() => {
      window.lastReply = ''
      releaseLift()
    })
    await wait(b, () => !!window.lastReply)
    assert.match(await b.evaluate(() => lastReply), /取餐位变了/)
    for (const p of [a, b]) {
      await wait(p, () => snap.s.served === 91, 8000)
      assert.deepEqual(
        await p.evaluate(() => [
          snap.s.bays.甲位?.cups.length,
          snap.s.ledger.rushCups,
          snap.s.book.queue[0].handoffs.at(-1).numbers,
          snap.s.hands[1],
        ]),
        [0, 3, [89, 90, 91], null],
      )
    }
    console.log(
      '旧点击未提走新空袋，阿满交齐三杯',
      await b.evaluate(() => lastReply),
    )
    assert.deepEqual(errors, [])
    return
  }
  await b.waitForFunction(() => snap.s.bays.甲位?.cups.length === 4, null, {
    polling: 25,
    timeout: 14000,
  })
  await b.evaluate(() => {
    window.lastReply = ''
    releaseLift()
  })
  await wait(b, () => !!window.lastReply)
  console.log(
    '迟到操作',
    await b.evaluate(() => [lastReply, snap.s.hands[1]?.cups.length]),
  )
  assert.match(await b.evaluate(() => lastReply), /袋内变了/)
  await b.evaluate(() => step(0.1))
  console.log(await b.locator('#tips').innerText())
  assert.equal(await b.evaluate(() => snap.s.hands[1]), null)
  await b.screenshot({ path: 'bag-delay.jpg', quality: 94 })
  for (const p of [a, b]) {
    await p.waitForFunction(() => snap.s.served === 100, null, {
      polling: 50,
      timeout: 8000,
    })
    assert.deepEqual(
      await p.evaluate(() => [
        snap.s.ledger.flows.售茶,
        snap.s.staff.packed,
        snap.s.bays.甲位,
      ]),
      [70000, 1, null],
    )
  }
  assert.deepEqual(errors, [])
}
async function relayBag(a, b) {
  await b.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click(2)
  })
  await wait(a, () => snap.s.partner.hands[1]?.cups?.length === 3)
  await a.waitForFunction(() => snap.s.staff.task.includes('那袋放回'), null, {
    polling: 50,
    timeout: 12000,
  })
  await b.evaluate(() => step())
  assert.match(await b.locator('#tips').textContent(), /那袋放回/)
  await b.screenshot({ path: 'bag-relay.jpg', quality: 93 })
  await b.evaluate(() => {
    point(4.04, 1.002, 0.367)
    click(2)
  })
  await wait(a, () => snap.s.bays.乙位?.cups.length === 3)
  await a.waitForFunction(() => snap.s.served === 100, null, {
    polling: 50,
    timeout: 15000,
  })
  const s = await a.evaluate(() => snap.s)
  assert.equal(s.ledger.flows.打包袋, -625)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(s.staff.packed, 1)
  assert.deepEqual(errors, [])
  console.log('搭档提走三杯，换位放袋，阿满装最后一杯，百杯只用25袋')
}
async function delayedPour(a, b) {
  await frontLane(a, b)
  await a.evaluate(() => {
    point(-0.36, 1.06)
    const send = wire.send.bind(wire),
      pending = []
    wire.send = (frame) => pending.push(frame)
    window.releasePackets = () => {
      wire.send = send
      for (const frame of pending) send(frame)
      return pending.filter((x) => JSON.parse(x).id === '分茶0').length
    }
    onkeydown({ code: 'KeyQ' })
    step(0.2)
  })
  await b.evaluate(() => {
    point(-0.36, 1.06)
    click(2)
  })
  await wait(b, () => snap.s.hands[1] && !snap.s.slots[0])
  await b.evaluate(() => click())
  await wait(
    a,
    () =>
      snap.s.slots[0] && snap.s.partner.hands[1] && !snap.s.partner.hands[0],
  )
  // Clear the line first so body obstruction cannot mask a stale packet.
  await b.evaluate(() => point(0.36, 1.06))
  await wait(a, () => snap.s.positions[1].x > 0.34)
  const count = await a.evaluate(() => releasePackets())
  assert.ok(count >= 2)
  await wait(a, () => window.lastReply?.includes('杯位变了'))
  await a.evaluate(() => step(0.45))
  assert.match(await a.locator('#tips').textContent(), /松开再按 Q/)
  await a.screenshot({ path: 'changed-cup.jpg', quality: 92 })
  await b.evaluate(() => point(-0.36, 1.06))
  await wait(a, () => snap.s.positions[1].x < -0.34)
  await a.evaluate(() => {
    onkeyup({ code: 'KeyQ' })
    onkeydown({ code: 'KeyQ' })
    step(0.25)
    onkeyup({ code: 'KeyQ' })
  })
  assert.match(await a.locator('#tips').textContent(), /搭档挡着杯口/)
  await b.evaluate(() => point(0.36, 1.06))
  await wait(a, () => snap.s.positions[1].x > 0.34)
  await a.evaluate(() => step(0.03))
  const state = await b.evaluate(() => snap.s)
  assert.equal(state.slots[0].tea, 0)
  assert.equal(state.hands[1].tea, 0)
  assert.equal(state.partner.hands[0].tea, 300)
  await a.evaluate(() => {
    onkeyup({ code: 'KeyQ' })
    onkeydown({ code: 'KeyQ' })
    step(0.09)
    onkeyup({ code: 'KeyQ' })
  })
  await wait(b, () => snap.s.slots[0]?.tea > 0)
  const after = await b.evaluate(() => snap.s)
  assert.equal(after.slots[0].tea + after.partner.hands[0].tea, 300)
  assert.equal(after.hands[1].tea, 0)
  console.log(
    '换杯后拦下旧分茶指令',
    count,
    '松键重按后新杯收到',
    after.slots[0].tea,
  )
  assert.deepEqual(errors, [])
}
try {
  const dockLeave = process.argv.includes('--dock-leave')
  if (dockLeave) {
    const world = room()
    act(world,"订瓜",0)
    tick(world,19)
    assert.equal(world.supply.eta,0)
    world.positions[0] = { x:-3.82, z:1.54, yaw:0 }
    world.positions[1] = { x:-3.82, z:2.13, yaw:0 }
    await writeFile(file,JSON.stringify(world))
  }
  const stand = process.argv.includes('--stand')
  const pearlVelvet = stand || process.argv.includes('--pearl-velvet')
  const velvet = pearlVelvet || process.argv.includes('--velvet')
  if (velvet) {
    const world = room(pearlVelvet ? pearlVelvetOrder() : velvetOrder())
    if (stand) act(world, '接杯架', 1)
    act(world, '取杯', 1)
    world.hands[1].label = world.hands[0].label
    delete world.hands[0].label
    world.partner.hands[0] = world.hands[0]
    world.hands[0] = null
    world.positions = [
      { x: 1.5, z: 1.54, yaw: 0 },
      { x: 2.85, z: 1.54, yaw: 0 },
    ]
    await writeFile(file, JSON.stringify(world))
  }
  const crew = process.argv.includes('--crew')
  if (crew) {
    const world = room()
    world.money = 80
    world.prep.rinds = 3
    world.book.visits = 3
    for (const id of ['接单开关', '接单开关']) act(world, id, 0)
    tick(world, 1)
    world.hands[0] = { ...cup(), tea: 300, fruit: true, hits: 4, until: 150 }
    act(world, '标签机', 0)
    act(world, 8, 0)
    await writeFile(file, JSON.stringify(world))
  }
  const runner = process.argv.includes('--fruit-runner')
  if (runner) {
    const world = room()
    world.layout.加瓜 = '后台'
    prepareFive(world)
    act(world, '请店员', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const mixing = process.argv.includes('--mixing')
  if (mixing) {
    const world = room()
    world.positions[0] = { x: 0, z: 1.21, yaw: Math.PI }
    world.positions[1] = { x: 0, z: 2.55, yaw: 0 }
    world.hands = [0, 1].map(() => ({
      ...cup(),
      tea: 220,
      milk: 130,
      sugar: 2,
      ice: true,
      iceAt: [0],
      lid: true,
      topTea: 220,
      until: 180,
    }))
    await writeFile(file, JSON.stringify(world))
  }
  const handLabel = process.argv.includes('--hand-label')
  if (handLabel) {
    const world = room()
    prepareFive(world)
    act(world, '瓜盆', 1)
    world.partner.hands[1] = world.hands[1]
    world.hands[1] = null
    world.book.visits = 3
    act(world, '接单开关', 0)
    act(world, '接单开关', 0)
    tick(world, 17)
    act(world, '标签机', 0)
    act(world, '取杯', 1)
    world.positions[0].x = -1.72
    world.positions[1] = { x: -2.72, z: 1.86, yaw: 0 }
    await writeFile(file, JSON.stringify(world))
  }
  const shiftStrip = process.argv.includes('--shift-strip')
  const strip = shiftStrip || process.argv.includes('--strip')
  const handFruit = process.argv.includes('--hand-fruit')
  const basin = handFruit || strip || process.argv.includes('--basin')
  if (basin) {
    const world = room()
    if (strip) {
      world.book.visits = 3
      act(world, '接单开关', 0)
      act(world, '接单开关', 0)
      tick(world, 17)
    } else prepareFive(world)
    act(world, handFruit ? '取杯' : '五连杯', 0)
    act(world, strip ? '标签机' : '瓜盆', 1)
    world.positions = [
      { x: -2.04, z: 1.54, yaw: 0 },
      { x: -0.7, z: 2.13, yaw: 1.02 },
    ]
    await writeFile(file, JSON.stringify(world))
  }
  const delay = process.argv.includes('--delay')
  if (delay) {
    const world = room()
    world.hands[0] = { ...cup(), tea: 300, until: 300 }
    world.partner.hands[0] = cup()
    world.slots[0] = cup()
    await writeFile(file, JSON.stringify(world))
  }
  const exchange = process.argv.includes('--held-exchange')
  const binDelay = process.argv.includes('--bin-delay')
  if (exchange || binDelay) {
    const world = lastBag()
    act(world, '请店员', 0)
    act(world, '甲位', 0)
    world.positions[0].x = 1.85
    if (binDelay) world.positions[1].x = -3.97
    world.partner.hands[1] = world.hands[0]
    world.hands[0] = null
    world.partner.hands[0] = world.slots[8]
    world.slots[8] = null
    await writeFile(file, JSON.stringify(world))
  }
  const shared = process.argv.includes('--shared-bag')
  if (shared) {
    const world = lastBag()
    act(world, '请店员', 0)
    act(world, '抽甲位2', 0)
    world.positions[0].x = 2.55
    world.partner.hands[0] = world.slots[8]
    world.slots[8] = null
    await writeFile(file, JSON.stringify(world))
  }
  const relay = process.argv.includes('--bag-relay')
  const rushRelay = process.argv.includes('--rush-relay')
  if (rushRelay) {
    const { runFestival, festivalMorning } =
      await import('../../tools/sim/simulate-festival.mjs')
    let world
    runFestival(festivalMorning(), true, 0, false, 'manual', {
      hand: true,
      drain: true,
      observe(s) {
        world = room(structuredClone(s))
      },
    })
    act(world, '请店员', 0)
    act(world, '打包袋', 0)
    world.partner.hands[0] = world.hands[0]
    world.hands[0] = null
    world.positions[1].x = 3.47
    await writeFile(file, JSON.stringify(world))
  }
  const staleLift = process.argv.includes('--delay-lift')
  if (relay || staleLift) await writeFile(file, JSON.stringify(lastBag()))
  const iceRoute = process.argv.includes('--liner-route')
  if (iceRoute) {
    const { doubleMorning } = await import('../../tools/sim/simulate-pearl-batch.mjs')
    const world = room(doubleMorning())
    for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关'])
      act(world, id, 1)
    world.positions = [
      { x: 2.39, z: 1.12, yaw: 0 },
      { x: -2.64, z: 2.24, yaw: Math.PI },
    ]
    await writeFile(file, JSON.stringify(world))
  }
  const mixed = process.argv.includes('--mixed-ice')
  if (mixed) {
    const world = room(handover())
    for (let i = 0; i < 3; i++) act(world, '接杯区域', 0)
    act(world, '店员奶糖', 0)
    tick(world, 4.5)
    world.positions = [
      { x: 1.1, z: 1.12, yaw: 0 },
      { x: -2.64, z: 2.24, yaw: 0 },
    ]
    await writeFile(file, JSON.stringify(world))
  }
  const paired = process.argv.includes('--pair')
  if (paired) {
    const world = room()
    for (let i = 3; i <= 4; i++)
      world.slots[i] = { ...cup(), tea: 300 + i, until: 200 }
    await writeFile(file, JSON.stringify(world))
  }
  const shortPour = process.argv.includes('--short-pour')
  const handPour = shortPour || process.argv.includes('--hand-pour')
  if (handPour) {
    const world = room()
    world.hands = [{ ...cup(), tea: 400, until: 180 }, cup()]
    await writeFile(file, JSON.stringify(world))
  }
  const reserveTest = process.argv.includes('--crew-reserve')
  const potQueueTest = reserveTest || process.argv.includes('--crew-pot')
  const supply = potQueueTest || process.argv.includes('--crew-supply')
  if (supply) {
    const { supplyQueue, potQueue, reserveQueue } = await import('../../tools/sim/simulate-crew.mjs')
    const s = reserveTest ? reserveQueue() : potQueueTest ? potQueue() : supplyQueue()
    s.positions = [{x:-1.1,z:1.35,yaw:0},{x:reserveTest ? 1.98 : potQueueTest ? 1.62 : .205,z:2.2,yaw:Math.PI}]
    await writeFile(file, JSON.stringify(s))
  }
  const booking = process.argv.includes('--mixed-opening')
  if (booking) {
    const { reservations } = await import('../../tools/mixed-opening.mjs')
    const s = reservations()
    s.positions[1] = {x:-1.52,z:2.2,yaw:Math.PI}
    await writeFile(file,JSON.stringify(s))
  }
  const reopen = process.argv.includes('--crew-reopen')
  if (reopen) {
    const { serviceDay } = await import('../../tools/sim/simulate-crew-group.mjs')
    const { cleanDown } = await import('../../tools/sim/simulate-crew-close.mjs')
    const { s } = cleanDown(serviceDay({auto:true}).s,{restore:true})
    s.positions = [{x:-3.4,z:1.35,yaw:0},{x:-.55,z:1.46,yaw:0}]
    await writeFile(file, JSON.stringify(s))
  }
  const crewClose = process.argv.includes('--crew-close')
  if (crewClose) {
    const { serviceDay } = await import('../../tools/sim/simulate-crew-group.mjs')
    const { s } = serviceDay({auto:true})
    s.positions = [{x:-.65,z:1.54,yaw:0},{x:1.62,z:2.2,yaw:Math.PI}]
    await writeFile(file, JSON.stringify(s))
  }
  const interrupted = process.argv.includes('--crew-interrupted')
  const crewGroup = interrupted || process.argv.includes('--crew-group')
  if (crewGroup) {
    const { runGroup, interrupted: overlap } = await import('../../tools/sim/simulate-crew-group.mjs')
    let snapshot
    if (interrupted) overlap({auto:true, observe(s) {
      if (!snapshot && s.slots[1]?.label?.id === 6 && !s.open &&
          s.slots[1].tea === 300 && s.hands[0]?.label?.id === 7)
        snapshot = structuredClone(s)
    }})
    else runGroup(5, {auto:true, observe(s) {
      if (!snapshot && s.slots[1]?.label?.n === 99 && !s.open &&
          !s.partner.hands.some(Boolean) && s.hands[0]?.label?.n === 100)
        snapshot = structuredClone(s)
    }})
    snapshot.positions = [{x:-.65,z:1.54,yaw:0},{x:.65,z:1.54,yaw:0}]
    await writeFile(file, JSON.stringify(snapshot))
  }
  const crewRush = process.argv.includes('--crew-rush')
  if (crewRush) {
    const { rush } = await import('../../tools/sim/simulate-crew.mjs')
    let snapshot
    rush({observe(s) {
      if (!snapshot && s.slots[1]?.label?.id === 2)
        snapshot = structuredClone(s)
    }})
    await writeFile(file, JSON.stringify(snapshot))
  }
  const firstPass = process.argv.includes('--opening-pass')
  if (firstPass) {
    const { firstShift } = await import('../../tools/sim/simulate-pair-opening.mjs')
    const { s: world } = firstShift(true)
    await writeFile(file, JSON.stringify(world))
  }
  const relief = process.argv.includes('--relief')
  if (relief) {
    const world = room()
    act(world, '接单开关', 0)
    tick(world, 1)
    act(world, '接单开关', 0)
    asSeat(world, 1, () => {
      act(world, '取杯', 0)
      act(world, '标签机', 0)
      Object.assign(world.hands[0], {
        tea: 300, fruit: true, hits: 4, ice: true, lid: true, until: 16,
      })
      world.clean.hands[1] = true
    })
    world.positions[0].x = 0.7
    world.positions[1].x = 2.34
    await writeFile(file, JSON.stringify(world))
  }
  const pairedLabels = process.argv.includes('--paired-labels')
  if (pairedLabels) {
    const world = room()
    world.book.visits = 3
    act(world, '接单开关', 0)
    tick(world, 17)
    world.positions[1].x = -2.7
    world.partner.hands = [cup(), cup()]
    await writeFile(file, JSON.stringify(world))
  }
  const pairedDose = process.argv.includes('--paired-dose')
  if (pairedDose) {
    const world = room(sugarPair())
    world.kitchen.milk = 780
    world.kitchen.milkUntil = 160
    world.positions[1].x = 0.86
    world.partner.hands = world.hands
    world.hands = [null,null]
    await writeFile(file, JSON.stringify(world))
  }
  const counterDose = process.argv.includes('--counter-dose')
  if (counterDose) {
    const world = room()
    act(world, '鲜奶', 0)
    world.positions[0].x = -0.32
    world.positions[1].x = 0.86
    world.positions[1].z = 1.95
    world.partner.hands = [cup(), cup()]
    await writeFile(file, JSON.stringify(world))
  }
  const meter = process.argv.includes('--meter')
  if (meter) {
    const world = room()
    act(world, '鲜奶', 0)
    act(world, '定量奶壶', 0)
    for (let i = 9; i <= 11; i++) {
      act(world, '鲜奶', 0)
      world.slots[i] = { ...cup(), tea: 220, until: 180 }
    }
    await writeFile(file, JSON.stringify(world))
  }
  const signedPearls = process.argv.includes('--signed-pearls')
  const layerRace = signedPearls && process.argv.includes('--layer-race')
  const pearls = signedPearls || process.argv.includes('--pearls')
  if (pearls) {
    const world = room()
    world.positions[0].x = 0.76
    world.positions[1].x = -0.32
    world.partner.hands[1] = cup()
    world.kitchen.tray = { stage: 'ready', left: 3, end: 0 }
    act(world, '端珠盒', 0)
    for (let i = 8; i <= 10; i++) world.slots[i] = cup()
    if (signedPearls) {
      for (const [i, drink] of ['jasmine', 'pearlSnow', 'boba'].entries())
        world.slots[i + 8].label = {
          id: i + 1,
          n: 1,
          qty: 1,
          drink,
          ice: true,
          sugar: i ? 2 : 0,
          extraPearls: i === 1,
        }
      Object.assign(world.slots[9], {
        milk: 130,
        ice: true,
        sugar: 2,
        until: 180,
      })
      // A replacement with the same remaining dose must still fail identity.
      world.partner.hands[1] = {
        ...structuredClone(world.slots[9]),
        pearls: 1,
      }
      world.partner.hands[1].label.id = 4
      world.book.queue = [
        ...world.slots.slice(8, 11),
        world.partner.hands[1],
      ].map(({ label }) => ({
        ...label,
        start: 0,
        due: 180,
        left: 1,
        guest: '拼单客',
      }))
      if (
        layerRace ||
        !(
          process.argv.includes('--late-swap') ||
          process.argv.includes('--swap')
        )
      )
        world.partner.hands[1] = null
      if (layerRace) world.partner.hands[0] = { ...cup(), tea: 50, until: 180 }
    }
    await writeFile(file, JSON.stringify(world))
  }
  const sealed = process.argv.includes('--sealed')
  const redPocket = process.argv.includes('--red-pocket')
  const pockets = sealed || redPocket || process.argv.includes('--pockets')
  if (pockets) {
    const world = room()
    world.positions[0].x = sealed ? 2.17 : 2.55
    world.positions[1].x = 3.356
    world.book.locals = 10
    act(world, '下架melon', 0)
    act(world, '接单开关', 0)
    tick(world, 27)
    act(world, '接单开关', 0)
    act(world, '打包袋', 0)
    act(world, '甲位', 0)
    for (let i = 0; i < 2; i++) {
      act(world, '取杯', 0)
      act(world, '标签机', 0)
      Object.assign(world.hands[0], { tea: 380, lid: true, until: 210 })
      act(world, '甲位', 0)
    }
    if (redPocket) world.bays.甲位.cups[0].until = world.time
    if (sealed) tick(world, 17)
    await writeFile(file, JSON.stringify(world))
  }
  const chop = process.argv.includes('--chop')
  if (chop) {
    const world = room()
    world.positions[1].x = -3
    world.prep.board = { cuts: 0 }
    await writeFile(file, JSON.stringify(world))
  }
  const sensorFeed = process.argv.includes('--sensor-feed')
  if (sensorFeed) {
    const world = room()
    world.money = 200
    world.tea = 100
    world.teaDate = 120
    world.positions[0].x = 0
    world.positions[1].x = 0.8
    for (const key of ['定量阀', '杯签感应', '备茶桶', '空桶自补'])
      act(world, key, 0)
    heatWater(world)
    act(world, '茶包', 0)
    act(world, '备茶桶', 0)
    tick(world, 8)
    act(world, '备茶桶', 0)
    act(world, '接单开关', 0)
    act(world, '接单开关', 0)
    tick(world, 1)
    world.hands[0] = { ...cup(), fruit: true, hits: 4, until: 200 }
    act(world, '标签机', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const iceLimit = process.argv.includes('--ice-limit')
  if (iceLimit) {
    const world = room()
    world.money = 110
    world.ice.bin = 0
    act(world, '台上制冰', 0)
    act(world, '台上制冰', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const milkAndIce = process.argv.includes('--milk-pass')
  const icePass = milkAndIce || process.argv.includes('--ice-pass')
  const iceSweep = icePass || process.argv.includes('--ice-lids')
  const iceHand = Number(process.argv.includes('--right-ice'))
  const portions = process.argv.includes('--short-ice') ? 2 : 4
  const lids = iceSweep || process.argv.includes('--bag-lids')
  if (lids) {
    const world = room()
    world.positions[1].x = 1.72
    act(world, '接单开关', 0)
    act(world, '接单开关', 0)
    const o = world.book.queue[0]
    Object.assign(o, { qty: 4, left: 4, drink: 'melon', ice: true })
    world.printer.roll = []
    for (let i = 0; i < 4; i++)
      world.slots[9 + i] = {
        ...cup(),
        tea: 300,
        fruit: true,
        hits: 4,
        ice: !iceSweep,
        until: 150,
        label: { id: o.id, n: i + 1, qty: 4, drink: 'melon', ice: true },
      }
    if (icePass) {
      o.items = Array.from({ length: 4 }, (_, i) => ({
        drink: 'melon',
        ice: i !== 1,
        sugar: 0,
      }))
      world.slots[10].label.ice = false
    }
    if (iceSweep) {
      act(world, '冰斗', iceHand)
      for (let i = 0; i < portions; i++) act(world, '单格加冰', iceHand)
      if (milkAndIce) {
        world.money = 100
        act(world, '鲜奶', 1 - iceHand)
        act(world, '定量奶壶', 1 - iceHand)
        for (let n = 0; n < 3; n++) act(world, '鲜奶', 1 - iceHand)
        for (const i of [1, 2, 3]) {
          o.items[i].drink = 'latte'
          world.slots[9 + i] = {
            ...cup(),
            tea: 220,
            until: 150,
            label: { id: o.id, n: i + 1, qty: 4, ...o.items[i] },
          }
        }
        assert.equal(world.hands[1 - iceHand].count, 3)
      } else act(world, '封杯', 1 - iceHand)
      assert.equal(world.hands[iceHand].count, portions)
      ;[world.partner.hands, world.hands] = [world.hands, world.partner.hands]
    }
    await writeFile(file, JSON.stringify(world))
  }
  const latency = process.argv.includes('--pound-latency')
  const lemonRow = process.argv.includes('--lemon-row')
  const row = lemonRow || latency || process.argv.includes('--pound-pass')
  if (row) {
    const world = room()
    world.positions[0].x = -0.36
    world.positions[1].x = 1.12
    act(world, '接单开关', 0)
    const order = world.book.queue[0]
    order.left = order.qty = 3
    if (lemonRow) Object.assign(order, { drink: 'lemon', sugar: 1, ice: true })
    install(world)
    tick(world, 1)
    world.tea = 1500
    world.teaDate = 200
    for (let i = 0; i < 3; i++)
      world.slots[i] = { ...cup(), fruit: true, until: 180 }
    if (lemonRow) {
      for (let i = 0; i < 3; i++)
        world.slots[i] = { ...cup(), lemon: true, ice: true, until: 180 }
    }
    world.partner.hands[1] = { ...cup(), fruit: true, until: 150 }
    act(world, '捣棒', 0)
    act(world, '标签机', 1)
    await writeFile(file, JSON.stringify(world))
  }
  const pressSound = process.argv.includes('--press-sound')
  if (pressSound) {
    const world = room()
    world.positions[0].x = -1.4
    world.money = 100
    act(world, '五杯锤', 0)
    world.slots[3] = { ...cup(), fruit: true, until: 180 }
    await writeFile(file, JSON.stringify(world))
  }
  const pounding = process.argv.includes('--pound')
  if (pounding) {
    const world = room()
    world.positions[0].x = 0
    world.positions[1].x = 1.1
    world.slots[1] = { ...cup(), fruit: true, until: 180 }
    act(world, '捣棒', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const halfTea = process.argv.includes('--half-tea')
  if (halfTea) {
    const world = room()
    world.positions[0].x = -0.35
    await writeFile(file, JSON.stringify(world))
  }
  const teaRunner = process.argv.includes('--tea-runner')
  if (teaRunner) {
    const world = room()
    world.leaves.packets = 1
    world.leaves.eta = 0
    act(world, '请备料员', 0)
    act(world, '店员备瓜', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const loader = process.argv.includes('--loader')
  if (loader) {
    const world = room()
    world.money = 100
    act(world, '自动提篮', 0)
    act(world, '装预投仓', 0)
    act(world, '茶包', 0)
    act(world, '预投茶包', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const twin = process.argv.includes('--twin')
  if (twin) {
    const world = room()
    world.positions = [
      { x: 0.76, z: 1.54, yaw: 0 },
      { x: 1.65, z: 1.54, yaw: 0 },
    ]
    world.partner.hands[1] = cup()
    world.hands = [220, 220].map((tea) => ({ ...cup(), tea, until: 180 }))
    world.slots[8] = cup()
    world.slots[9] = cup()
    await writeFile(file, JSON.stringify(world))
  }
  const handoff = process.argv.includes('--handoff')
  if (handoff) {
    const world = room()
    world.positions = [
      { x: -0.58, z: 1.54, yaw: -Math.PI / 2 },
      { x: 0.58, z: 1.54, yaw: Math.PI / 2 },
    ]
    latteMorning(world)
    world.book.locals = 3
    act(world, '接单开关', 0)
    tick(world, 27)
    act(world, '接单开关', 0)
    makeLatte(world)
    world.partner.hands[0] = world.hands[0]
    world.leaves.packets = 2
    world.hands[0] = { tool: '茶盒', litres: 9, count: 3 }
    await writeFile(file, JSON.stringify(world))
  }
  const citrus = process.argv.includes('--citrus')
  if (citrus) {
    const world = room()
    act(world, '上架lemon', 0)
    act(world, '收柠檬', 0)
    tick(world, 25)
    world.positions[0].x = -3.72
    world.positions[1].x = -2.63
    await writeFile(file, JSON.stringify(world))
  }
  const jugRace = process.argv.includes('--jug-race')
  const tapRace = jugRace || process.argv.includes('--tap-race')
  if (tapRace) {
    const world = room()
    world.tea = 3000
    world.teaDate = 200
    if (jugRace) act(world, '大口阀', 0)
    else world.slots[1] = cup()
    await writeFile(file, JSON.stringify(world))
  }
  const twoScraps = process.argv.includes('--two-scraps')
  if (twoScraps) {
    const world = room()
    world.hands = [{ ...cup(), stale: true, tea: 240 }, { ...cup(), tainted: true, milk: 130, lid: true }]
    world.positions[0].x = -3.97
    world.positions[1].x = -3.1
    await writeFile(file, JSON.stringify(world))
  }
  const wasteRun = process.argv.includes('--waste-run')
  if (wasteRun) {
    const world = room(missedBags())
    act(world, '甲位', 0)
    act(world, '乙位', 1)
    world.positions[0].x = -3.97
    world.positions[1].x = -3.1
    await writeFile(file, JSON.stringify(world))
  }
  const crossing = process.argv.includes('--crossing')
  if (meeting) {
    const world = room()
    world.positions = [
      { x: -0.405, z: 1.54, yaw: -Math.PI / 2 + 0.28 },
      { x: 0.405, z: 1.54, yaw: Math.PI / 2 - 0.35 },
    ]
    if (wall)
      world.positions = [
        { x: 4.1, z: 1.98, yaw: 0.15 },
        { x: 4.1, z: 1.17, yaw: Math.PI - 0.18 },
      ]
    world.hands = [175, 220].map((tea) => ({ ...cup(), tea, until: 180 }))
    world.partner.hands[0] = { ...cup(), tea: 310, until: 180 }
    await writeFile(file, JSON.stringify(world))
  }
  if (crossing) {
    const world = room()
    for (const actor of [world, world.partner])
      actor.hands = [175, 220].map((tea) => ({ ...cup(), tea, until: 180 }))
    await writeFile(file, JSON.stringify(world))
  }
  const passIce = process.argv.includes('--pass-ice')
  if (passIce) {
    const world = room()
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    world.ice.bin = 3
    world.ice.reserveAges = [45, 20]
    act(world, '制冰机', 0)
    act(world, '取杯', 1)

    asSeat(world, 1, () => act(world, '冰斗', 1))
    await writeFile(file, JSON.stringify(world))
  }
  const passWash = process.argv.includes('--pass-wash')
  if (passWash) {
    const world = room()
    prepareFive(world)
    world.positions = [
      { x: 1.64, z: 1.54, yaw: -Math.PI / 2 },
      { x: 2.94, z: 1.54, yaw: Math.PI / 2 },
    ]
    act(world, '取杯', 0)
    act(world, '加瓜', 0)
    act(world, '暴锤', 0)
    act(world, 2, 0)
    act(world, '加瓜', 0)
    act(world, '捣棒', 1)
    await writeFile(file, JSON.stringify(world))
  }
  const gripRod = process.argv.includes('--grip-rod')
  if (gripRod) {
    const world = room()
    prepareFive(world)
    act(world, '取杯', 0)
    act(world, '加瓜', 0)
    act(world, '捣棒', 1)
    await writeFile(file, JSON.stringify(world))
  }
  const passFruit = process.argv.includes('--pass-fruit')
  if (passFruit) {
    const world = room()
    prepareFive(world)
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    act(world, '瓜盆', 0)
    act(world, '捣棒', 1)
    world.partner.hands[1] = cup()
    await writeFile(file, JSON.stringify(world))
  }
  const scoop = process.argv.includes('--fruit-scoop')
  if (scoop) {
    const world = room()
    prepareFive(world)
    tick(world, 0.4)
    world.partner.hands[0] = cup()
    world.positions = [
      { x: -1.38, z: 0.9, yaw: 0 },
      { x: -2.4, z: 1.24, yaw: 0 },
    ]
    await writeFile(file, JSON.stringify(world))
  }
  const drag = process.argv.includes('--melon-drag')
  if (drag) {
    const world = room()
    world.positions[0].x = -4.03
    await writeFile(file, JSON.stringify(world))
  }
  const smallMilk = process.argv.includes('--small-milk')
  if (smallMilk) {
    const world = room()
    world.dairy.shelf = []
    world.positions[0].x = 0.205
    world.positions[1].x = 0.86
    await writeFile(file, JSON.stringify(world))
  }
  const potDuty = process.argv.includes('--pot-duty')
  if (potDuty) {
    const world = room(sportsMorning())
    for(const id of ['请备料员','店员备瓜','烧水机']) act(world,id,0)
    startShift(world)
    world.positions[0].x = 1.62
    world.positions[1].x = -1.5
    await writeFile(file,JSON.stringify(world))
  }
  const bottlePass = process.argv.includes('--bottle-pass')
  if (bottlePass) {
    const world = room()
    world.positions[0].x = -0.47
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    Object.assign(world.syrup, { left: 0, empty: 4, full: 1 })
    act(world, '加急换糖', 0)
    tick(world, 30)
    await writeFile(file, JSON.stringify(world))
  }
  const rowRelay = process.argv.includes('--row-relay')
  if (rowRelay) {
    const fixture = await import('../../tools/row-relay.mjs')
    await writeFile(file, JSON.stringify(fixture.rowRelay(true)))
  }
  const jugRelay = process.argv.includes('--jug-relay')
  if (jugRelay) {
    const { relayShop } = await import('../../tools/jug-relay.mjs')
    await writeFile(file, JSON.stringify(relayShop()))
  }
  const rollPass = process.argv.includes('--roll-pass')
  if (rollPass) {
    const world = room()
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    world.money = 220
    for (const id of ['摇茶机', '装压盖', '改装封膜']) act(world, id, 0)
    act(world, '压盖开关', 1)
    await writeFile(file, JSON.stringify(world))
  }
  const clothLag = process.argv.includes('--cloth-lag')
  if (clothLag) {
    const world = room()
    world.money = 88
    for (const id of ['定量阀', '杯签感应']) act(world, id, 0)
    world.clean.sensorSmear = 2
    await writeFile(file, JSON.stringify(world))
  }
  const parcels = process.argv.includes('--parcels')
  if (parcels) {
    const world = room()
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    world.money = 100
    for (const id of ['撑袋架', '订袋', '订杯']) act(world, id, 0)
    tick(world, 30)
    act(world, '收袋', 0)
    act(world, '收杯', 1)
    assert.equal(world.hands[0]?.paid, true)
    assert.equal(world.hands[1]?.tool, '整包杯')
    await writeFile(file, JSON.stringify(world))
  }
  const dryPass = process.argv.includes('--dry-pass')
  if (dryPass) {
    const world = room()
    world.positions[0].yaw = -Math.PI / 2
    world.positions[1].yaw = Math.PI / 2
    world.dry = { count: 4, consigned: 4, eta: 0, dock: 4 }
    act(world, '收干珠', 0)
    act(world, '干珠架', 0)
    await writeFile(file, JSON.stringify(world))
  }
  const paced = process.argv.includes('--paced')
  const uplink = paced || process.argv.includes('--uplink')
  const baskets = process.argv.includes('--baskets')
  if (baskets) {
    const world = room()
    world.money = 200
    act(world, '备茶桶', 0)
    Object.assign(world.reserve, { tea: 3000, teaDate: 240 })
    world.reserve.leaves.spent = world.leaves.spent = true
    await writeFile(file, JSON.stringify(world))
  }
  const drainRace = process.argv.includes('--drain-race')
  if (drainRace) {
    const world = room()
    world.money = 200
    world.tea = 50
    world.teaDate = 240
    act(world, '备茶桶', 0)
    world.autoFeed = true
    Object.assign(world.reserve, { tea: 1000, teaDate: 240 })
    await writeFile(file, JSON.stringify(world))
  }
  if (uplink) {
    const world = room()
    world.cupStock = 10
    world.tea = 3000
    world.teaDate = 200
    world.slots[1] = cup()
    await writeFile(file, JSON.stringify(world))
  }
  const scraps = process.argv.includes('--staff-scrap')
  if (scraps) {
    const world = room(scrapMorning())
    act(world, '动线屏', 0)
    world.positions[0].x = -3.97
    world.positions[1].x = -2.04
    await writeFile(file, JSON.stringify(world))
  }
  const cooling = process.argv.includes('--staff-cooling')
  if (cooling) {
    const world = room()
    prepareFive(world)
    act(world, '请店员', 0)
    world.positions[0].x = 1.4
    world.positions[1].x = -1.1
    await writeFile(file, JSON.stringify(world))
  }
  const pickRoster = process.argv.includes('--roster')
  if (pickRoster) {
    const { twoRosters } = await import('../../tools/roster-fixture.mjs')
    await writeFile(file, JSON.stringify(room(twoRosters())))
  }
  await start()
  const a = await page(0),
    b = await page(1)
  await wait(a, () => snap.peer === '上工')
  if (booking || supply || reopen || crewClose || crewRush || crewGroup || firstPass || process.argv.includes('--opening-lanes')) {
    async function card(p, toggle = false) {
      return p.evaluate(([toggle, shiftKey]) => {
        if (toggle) {
          onkeydown({ code: 'KeyH', shiftKey })
          onkeyup({ code: 'KeyH' })
        }
        step()
        return document.querySelector('#coach').innerText
      }, [toggle, booking || supply || reopen || crewRush || crewGroup])
    }
    if (potQueueTest) {
      assert.match(await card(a,true), /拿杯/)
      assert.match(await card(b,true), reserveTest ? /分装锅底/ : /撕封条/)
      async function touch(done) {
        console.log(await card(b))
        await b.evaluate(()=>{
          onkeydown({code:'KeyT'})
          onkeyup({code:'KeyT'})
          step(.55)
          click()
        })
        for (const p of [a,b]) await wait(p,done)
      }
      if (reserveTest) {
        const end = await b.evaluate(()=>snap.s.kitchen.pot.end)
        await touch(()=>snap.s.kitchen.tray?.left===1)
        for (const p of [a,b]) assert.equal(await p.evaluate(()=>snap.s.kitchen.tray.end), end)
        assert.match(await card(b), /洗空锅/)
        await b.screenshot({path:'crew-reserve.jpg'})
        await b.evaluate(()=>{
          const send = wire.send.bind(wire)
          wire.send = packet => {
            if (JSON.parse(packet).id === '清锅') window.cleanPacket = packet
            send(packet)
          }
        })
        await touch(()=>snap.s.kitchen.pot.stage==='empty')
      } else {
        await touch(()=>snap.s.cartons.珍珠锅===1)
        await touch(()=>!snap.s.cartons.珍珠锅)
      }
      await touch(()=>snap.s.halfPot)
      await touch(()=>snap.s.kitchen.pot.stage==='boiling')
      if (!reserveTest) await b.screenshot({path:'crew-pot.jpg'})
      await touch(()=>snap.s.kitchen.pot.stirs>=1)
      await wait(b,()=>snap.s.time-snap.s.kitchen.pot.last>=.25)
      await touch(()=>snap.s.kitchen.pot.stirs>=2)
      await wait(b,()=>snap.s.time-snap.s.kitchen.pot.last>=.25)
      await touch(()=>snap.s.kitchen.pot.stirs===3)
      assert.equal(await a.evaluate(()=>snap.s.dry.count),2)
      if (reserveTest) {
        await b.evaluate(()=>wire.send(cleanPacket))
        await wait(b,()=>window.lastReply?.includes('核对后再点'))
        for (const p of [a,b]) assert.equal(await p.evaluate(()=>snap.s.kitchen.pot.left),3)
      }
    } else if (supply) {
      const left = await card(a,true), right = await card(b,true)
      console.log(left,right)
      assert.match(left,/拿杯/)
      assert.match(right,/提前订两小盒奶/)
      const toggle = () => b.evaluate(()=>{
        onkeydown({code:'KeyJ'})
        onkeyup({code:'KeyJ'})
        step()
      })
      await toggle()
      assert.match(await card(b),/搭档在做.*J 恢复/)
      await toggle()
      assert.match(await card(b),/提前订两小盒奶/)
      await b.screenshot({path:'crew-supply.jpg'})
      await b.evaluate(()=>{
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(.55)
        click()
      })
      for (const p of [a,b]) await wait(p,()=>snap.s.dairy.eta>0)
      assert.match(await card(b),/提前订干珠/)
    } else if (booking) {
      assert.match(await card(a,true), /等纸签印好/)
      assert.match(await card(b,true), /先收奶/)
      await b.screenshot({path:'mixed-opening.jpg',quality:94})
      await b.evaluate(()=>{
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(.55)
        click()
      })
      await wait(a,()=>snap.s.partner.hands[0]?.tool==='奶盒')
      await wait(b,()=>snap.s.hands[0]?.tool==='奶盒')
      assert.match(await card(b),/蓝牌入柜/)
      assert.deepEqual(errors,[])
    } else if (reopen) {
      const left = await card(a,true), right = await card(b,true)
      console.log(left,right)
      assert.match(left,/备瓜[\s\S]*25 份瓜/)
      assert.match(right,/泡茶[\s\S]*开烧水机/)
      const defer = () => a.evaluate(()=>{
        onkeydown({code:'KeyJ'})
        onkeyup({code:'KeyJ'})
        step()
      })
      await defer()
      assert.doesNotMatch(await card(a),/先订三箱/)
      await defer()
      assert.match(await card(a),/先订三箱/)
      await a.screenshot({path:'crew-reopen.jpg'})
      links.get(a)?.hold('订三箱')
      for (const p of [a,b]) await p.evaluate(()=>{
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(.55)
        click()
      })
      if (slowLink) {
        await wait(a, () => {
          step()
          return document.querySelector('#tips').innerText.includes('订三箱瓜还没回音') &&
            document.querySelector('#coach').innerText.includes('先别重复点')
        })
        await a.screenshot({path:'crew-link.jpg',quality:94})
      }
      for (const p of [a,b]) {
        await wait(p,()=>snap.s.supply.crates===3&&snap.s.boiler.on)
        assert.equal(await p.evaluate(() => snap.s.ledger.flows.订瓜), -2400)
      }
      if (slowLink) assert.doesNotMatch(await a.evaluate(() => {
        step()
        return document.querySelector('#tips').innerText
      }), /订三箱瓜还没回音/)
      assert.match(await card(a),/洗瓜池/)
      assert.match(await card(b),/茶包|整组/)
    } else if (crewClose) {
      for (const p of [a,b]) await p.evaluate(()=>{
        onkeydown({code:'KeyJ',shiftKey:true})
        onkeyup({code:'KeyJ'})
        onkeydown({code:'KeyC'})
        onkeyup({code:'KeyC'})
      })
      assert.equal(await a.evaluate(()=>localStorage.crewCleanup),'on')
      assert.equal(await b.evaluate(()=>localStorage.crewCleanup),undefined)
      const left = await card(a), right = await card(b)
      console.log(left,right)
      assert.match(left,/清台结账[\s\S]*关闭烧水机/)
      assert.match(right,/洗设备[\s\S]*清锅/)
      await b.evaluate(()=>{
        window.resting=true
        document.onpointerlockchange()
      })
      await wait(a,()=>snap.peer==='休息')
      assert.match(await card(a),/清锅/)
      await b.evaluate(()=>{
        window.resting=false
        document.onpointerlockchange()
      })
      await wait(a,()=>snap.peer==='上工')
      assert.match(await card(a),/关闭烧水机/)
      await a.screenshot({path:'crew-close.jpg'})
      await a.evaluate(()=>{
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(.55)
        click()
      })
      await wait(b,()=>!snap.s.boiler.on)
      await wait(a,()=>!snap.s.boiler.on)
      assert.match(await card(a),/湿茶包/)
      assert.match(await card(b),/清锅/)
    } else if (crewGroup) {
      const left = await card(a,true)
      const right = await card(b,true)
      console.log(left,right)
      assert.match(left,interrupted ? /#7.*正常冰/ : /100\/100/)
      assert.match(right,interrupted ? /#6.*7\/100/ : /99\/100/)
      await b.screenshot({path:interrupted ? 'crew-interrupted.jpg' : 'crew-group.jpg'})
      const tap = p => p.evaluate(() => {
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(.55)
        click()
      })
      if (!interrupted) await tap(b)
      await wait(b,()=>Math.abs(snap.s.slots[1]?.tea - 300) < 1e-6 && !snap.s.open,8000)
      if (!interrupted) for (const page of [a,b])
        await wait(page,()=>window.valveCleared && !('valveRemaining' in snap.s) && !snap.s.open)
      console.log(await card(b))
      await tap(b)
      if (interrupted) await wait(a,()=>!snap.s.slots[1]&&snap.s.partner.hands[0]?.label?.n===7)
      else await wait(a,()=>!snap.s.slots[1]&&snap.s.partner.hands[0]?.label?.n===99)
      console.log(await card(a))
      await tap(a)
      if (interrupted) {
        await wait(b,()=>snap.s.slots[1]?.label?.id===7)
        assert.equal(await b.evaluate(()=>snap.s.hands[0].label.id),6)
      } else {
        await wait(b,()=>snap.s.slots[1]?.label?.n===100)
        assert.equal(await b.evaluate(()=>snap.s.served),96)
      }
    } else if (crewRush) {
      const left = await card(a,true)
      const right = await card(b,true)
      console.log(left,right)
      assert.match(left, /#3.*去冰[\s\S]*拿杯/)
      assert.match(right, /#2.*正常冰[\s\S]*红阀加茶/)
      assert.match(await a.locator('#receipt').innerText(), /队首 #2/)
      await a.screenshot({path:'crew-next.jpg'})
      await b.screenshot({path:'crew-tap.jpg'})
      await b.evaluate(() => {
        window.resting = true
        document.onpointerlockchange()
      })
      await wait(a, () => snap.peer === '休息')
      assert.match(await card(a), /#2[\s\S]*红阀加茶/)
      await b.evaluate(() => {
        window.resting = false
        document.onpointerlockchange()
      })
      await wait(a, () => snap.peer === '上工')
      assert.match(await card(a), /#3.*去冰[\s\S]*拿杯/)
      for (const action of ['取杯', '贴签']) {
        await a.evaluate(() => {
          for (let i = 0; i < 8; i++) {
            const key = document.querySelector('#coach').innerText.match(/走近 · 按 ([WASD])/)
            if (!key) break
            const code = 'Key' + key[1]
            onkeydown({code})
            step(.1)
            onkeyup({code})
            step()
          }
          onkeydown({code:'KeyT'})
          onkeyup({code:'KeyT'})
          step(0.55)
          click()
        })
        if (action === '取杯') await wait(a, () => !!snap.s.hands[0])
        else await wait(a, () => snap.s.hands[0]?.label?.id === 3)
        console.log(await card(a))
      }
      await wait(b, () => snap.s.partner.hands[0]?.label?.id === 3)
      assert.equal(await b.evaluate(() => snap.s.partner.hands[0].label.ice), false)
      assert.equal(await b.evaluate(() => snap.s.slots[1].label.id), 2)
    } else if (firstPass) {
      assert.match(await card(a, true), /让出茶阀/)
      assert.match(await card(b, true), /红阀加茶/)
      await b.screenshot({path: 'opening-pass.jpg'})
      await b.evaluate(() => {
        window.resting = true
        document.onpointerlockchange()
      })
      await wait(a, () => snap.peer === '休息')
      assert.match(await card(a), /红阀加茶/)
      // Use the visible marker and ordinary mouse action, not a direct command.
      await a.evaluate(() => {
        onkeydown({code:'KeyT'})
        onkeyup({code:'KeyT'})
        step(0.55)
        click()
      })
      await wait(a, () => snap.s.open && snap.s.slots[1].tea > 0)
      await a.evaluate(() => click())
      await wait(a, () => !snap.s.open)
      await b.evaluate(() => {
        window.resting = false
        document.onpointerlockchange()
      })
      await wait(b, () => snap.peer === '上工' && !snap.s.open && snap.s.slots[1].tea > 0)
      assert.equal(await a.evaluate(() => snap.s.slots[1].tea),
        await b.evaluate(() => snap.s.slots[1].tea))
    } else {
      assert.match(await card(a, true), /双人开早 · 泡茶[\s\S]*封条/)
      assert.match(await card(b, true), /双人开早 · 备瓜[\s\S]*收货/)
      await a.screenshot({ path: 'opening-tea-seat.jpg' })
      await b.screenshot({ path: 'opening-fruit-seat.jpg' })
      await a.evaluate(() => {
        window.resting = true
        document.onpointerlockchange()
      })
      await wait(b, () => snap.peer === '休息')
      assert.match(await card(b), /烧水机.*封条/)
      await a.evaluate(() => {
        window.resting = false
        document.onpointerlockchange()
      })
      await wait(b, () => snap.peer === '上工')
      assert.match(await card(b), /备瓜[\s\S]*收货/)
    }
    assert.deepEqual(errors, [])
  } else if (relief) {
    const shift = () => a.evaluate(() => {
      step()
      onkeydown(new KeyboardEvent('keydown', {code:'KeyY', shiftKey:true}))
      onkeyup({code:'KeyY'})
    })
    await b.evaluate(() => {
      window.resting = true
      document.onpointerlockchange()
    })
    await wait(a, () => snap.peer === '休息')
    await shift()
    await wait(a, () => window.lastReply?.includes('仍在线'))
    await b.close()
    await wait(a, () => snap.peer === '离线')
    await a.evaluate(() => {
      onmousemove({movementX:Math.PI/.004,movementY:-.31/.002})
      step(.2)
    })
    await wait(a, () => snap.s.positions[0].yaw < -1.5)
    await a.evaluate(() => step())
    assert.doesNotMatch(await a.locator('#tips').innerText(), /仍在线/)
    assert.match(await a.locator('#tips').innerText(),/左手 #1.*秒后杯料到期/)
    await a.screenshot({path:'relief.jpg'})
    await shift()
    await wait(a, () => window.lastReply?.includes('走近'))
    await a.evaluate(() => {
      onmousemove({movementX:-Math.PI/.004,movementY:.31/.002})
      point(1.74,1.1)
    })
    await wait(a, () => snap.s.positions[0].x > 1.7)
    await a.evaluate(() => step())
    assert.match(await a.locator('#tips').innerText(), /Shift\+Y/)
    links.get(a)?.hold('离线接班', 850)
    // Press Esc in the same event turn. The host already has the new
    // hands when the break arrives, but this page has not seen them yet.
    await a.evaluate(() => {
      onkeydown(new KeyboardEvent('keydown', { code:'KeyY', shiftKey:true }))
      onkeyup({ code:'KeyY' })
      window.resting = true
      document.onpointerlockchange()
    })
    await wait(a, () => snap.s.gripEpoch === 1)
    await a.waitForTimeout(200)
    const paused = await a.evaluate(() => snap.s.time)
    await a.waitForTimeout(450)
    assert.equal(await a.evaluate(() => snap.s.time), paused, '接班同帧休息应停表')
    const desk = await a.locator('#shiftDesk').innerText()
    assert.match(desk,/已停表.*已交 0 杯/)
    assert.match(desk,/1 单待交 1 杯/)
    assert.match(desk,/左手拿着 #1 的 1 号杯.*右手待洗/)
    assert.match(desk,/你接手时/)
    assert.equal(await a.evaluate(() => snap.s.positions[0].x), 2.34)
    assert.match(await a.locator('#link').innerText(),/左手 #1.*秒后杯料到期/)
    // Loading Chromium under contention must not spend the cup's shelf
    // life. Both seats are on break until the returning page has loaded.
    const back = await page(1)
    await back.evaluate(() => {
      window.resting = true
      document.onpointerlockchange()
    })
    await wait(a, () => snap.peer === '休息')
    await a.evaluate(() => {
      window.resting = false
      document.onpointerlockchange()
      wire.send(JSON.stringify({id:'出餐',h:0, gripEpoch:0}))
      wire.send(JSON.stringify({id:'出餐',h:0, gripEpoch:1, poseSequence:1}))
      step()
    })
    await wait(back, () => snap.peer === '上工')
    const returned = await back.locator('#shiftDesk').innerText()
    assert.match(returned,/店里还在走表/)
    assert.match(returned,/现在 · 双手空着/)
    assert.match(returned,/搭档接手时，左手拿着 #1 的 1 号杯/)
    await back.screenshot({path:'relief-return.jpg',quality:93})
    assert.deepEqual(await back.evaluate(() => snap.s.hands),[null,null])
    assert.deepEqual(await a.evaluate(() => snap.s.clean.hands),[false,true])
    assert.equal(await a.evaluate(() => snap.s.hands[0]?.until),16)
    await a.evaluate(() => {
      point(1.74,1.1)
      click()
    })
    await wait(back, () => snap.s.served === 1)
    const after = await back.locator('#shiftDesk').innerText()
    assert.match(after,/已交 1 杯/)
    assert.doesNotMatch(after,/待交/)
    assert.equal(await back.evaluate(() => snap.s.ledger.reliefs),1)
    assert.equal(await back.evaluate(() => snap.s.ledger.flows.售茶),700)
    console.log('掉线后接班、重连、交杯，收款 7 元')
    assert.deepEqual(errors, [])
  } else if (potDuty) {
    await a.evaluate(() => {
      point(1.62, .792, 3.08-2.79)
      onmousemove({movementX:Math.PI/.002,movementY:0})
      step(.05)
      onkeydown(new KeyboardEvent('keydown',{code:'ShiftLeft'}))
      click()
      onkeyup({code:'ShiftLeft'})
      onmousemove({movementX:-Math.PI/.002,movementY:0})
      point(.25,1.26,.1)
      onmousemove({movementX:2.33/.002,movementY:0})
    })
    await wait(b, () => snap.s.prepper.potDuty)
    await wait(b, () => snap.s.kitchen.pot.stirs === 3, 12000)
    await wait(a, () => snap.s.kitchen.pot.stage === 'ready', 30000)
    await wait(b, () => snap.s.kitchen.pot.stage === 'ready')
    for (const p of [a,b]) {
      assert.deepEqual(await p.evaluate(()=>{
        step()
        const s=snap.s, pot=s.kitchen.pot
        return [s.prepper.pots,pot.stroke.seat,pot.stirs,pot.folds,pot.left,s.dry.count,s.ledger.water]
      }),[1,'prepper',3,2,6,2,2])
    }
    assert.deepEqual(errors,[])
    console.log('双席共享小禾手煮，三搅两拌，两袋两升只扣一次')
  } else if (bottlePass) {
    const look = async (angle, pitch) => a.evaluate(([angle,pitch])=>{
      onmousemove({movementX:(angle-(window.bAngle??Math.PI/2))/.002, movementY:(pitch-(window.bPitch??.43))/.002})
      window.bAngle=angle
      window.bPitch=pitch
      step(.1)
    },[angle,pitch])
    const rack = () => look(Math.PI, Math.atan2(1.08,1.22))
    await rack()
    await a.keyboard.press('Space')
    await wait(a,()=>snap.s.hands.every(c=>c?.exchange))
    await a.evaluate(()=>step(.3))
    await look(Math.PI-Math.atan2(.806,1.22),Math.atan2(1.11,Math.hypot(.806,1.22)))
    await a.keyboard.press('Space')
    await wait(b,()=>snap.s.partner.hands.every(c=>c?.count===20))
    await a.evaluate(()=>step(.1))
    await wait(a,()=>snap.s.hands.every(c=>c?.count===20))
    await a.evaluate(()=>step(.3))
    await a.screenshot({path:'bottle-pair.jpg',quality:94})
    await look(Math.PI/2,.15)
    await wait(b,()=>Math.abs(snap.s.positions[0].yaw+Math.PI/2)<.1)
    await a.keyboard.press('y')
    await wait(b,()=>snap.s.offer?.mine===false && snap.s.time-snap.s.offer.at>.22)
    await b.evaluate(()=>step(.2))
    assert.match(await b.locator('#tips').innerText(),/整瓶糖浆 20 泵/)
    await b.screenshot({path:'bottle-pass.jpg',quality:94})
    await b.keyboard.press('u')
    await wait(b,()=>snap.s.hands[1]?.count===20)
    await b.keyboard.press('u')
    await wait(a,()=>snap.s.offer?.mine===false)
    await a.keyboard.press('y')
    await wait(a,()=>snap.s.hands.every(c=>c?.count===20))
    await rack()
    await a.keyboard.press('Space')
    await wait(b,()=>snap.s.syrup.full===3)
    for (const page of [a,b]) {
      await wait(page,()=>snap.s.hands.every(c=>!c)&&snap.s.partner.hands.every(c=>!c))
      assert.deepEqual(await page.evaluate(()=>[snap.s.syrup.empty,snap.s.syrup.delivery.left,snap.s.ledger.flows.糖浆加急运费]),[2,2,-100])
    }
    assert.deepEqual(errors,[])
  } else if (rowRelay) {
    const locate = async (p, expected, select = false) => {
      await p.keyboard.down('Tab')
      await p.evaluate(() => step(.04))
      if (select) await p.keyboard.press('1')
      await p.evaluate(() => step(.04))
      assert.match(await p.locator('#receipt').innerText(), expected)
      await p.keyboard.up('Tab')
      await p.evaluate(() => step(.04))
    }
    for (const p of [a,b]) await locate(p, /1号位左手签 1、3、5、7、9/, true)
    for (const [give, take, title, h] of [
      ['y', 'u', /杯签 1、3、5、7、9/, 1],
      ['u', 'y', /空杯 5 只 · 预付 3 只/, 0],
    ]) {
      await a.keyboard.press(give)
      await wait(b, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > .22)
      await Promise.all([a,b].map(p => p.evaluate(() => step(.2))))
      assert.match(await b.locator('#tips').innerText(), title)
      await b.screenshot({path:h ? 'strip-relay.jpg' : 'stack-relay.jpg', quality:93})
      await b.keyboard.press(take)
      await wait(b, () => !snap.s.offer && snap.s.hands.some(Boolean))
      await wait(a, () => !snap.s.offer)
    }
    await wait(b, () => snap.s.hands.every(Boolean))
    for (const p of [a,b]) await locate(p, /2号位右手签 1、3、5、7、9/)
    await b.evaluate(() => {
      onmousemove({movementX: Math.PI / 2 / .002, movementY:0})
      step(.1)
      point(.76, .94, .42)
      onkeydown({code:'ShiftLeft'})
      step(.05)
    })
    await wait(a, () => snap.s.slots[8]?.label?.n === 1)
    for (const x of [1.08, 1.4, 1.72, 2.04]) {
      await b.evaluate(x => { point(x,.94,.42); step(.12) },x)
    }
    await b.evaluate(() => {onkeyup({code:'ShiftLeft'});step(.1)})
    for (const page of [a,b]) {
      await wait(page, () => !!snap.s.slots[12]?.label)
      const data = await page.evaluate(() => {
        const s=snap.s
        return [s.slots.slice(8,13).map(c=>c?.label?.n),
          s.printer.roll.length, [...s.hands,...s.partner.hands].filter(Boolean).length]
      })
      assert.deepEqual(data, [[1,3,5,7,9],95,0])
      await locate(page, /右秤 1、3、5、7、9 号/)
    }
    await b.evaluate(() => { point(1.4, 1.10, .42); step(.25) })
    await b.screenshot({path:'row-relay.jpg',quality:93})
    await b.evaluate(() => { point(1.72, 1.36, -.125); click() })
    await wait(b, () => snap.s.hands[0]?.tool === '杯盖')
    await b.evaluate(() => {
      point(.65, 1.36, -.125)
      onmousemove({movementX: -Math.PI / 2 / .002, movementY:0})
      step(.15)
    })
    await wait(a, () => Math.abs(snap.s.positions[1].yaw - Math.PI/2) < .1 &&
      Math.abs(snap.s.positions[1].x - .65) < .06)
    await b.keyboard.press('y')
    await wait(a, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > .22)
    await a.evaluate(() => step(.2))
    assert.match(await a.locator('#tips').innerText(), /杯盖 5 只/)
    await a.screenshot({path:'lid-relay.jpg', quality:93})
    await a.keyboard.press('u')
    await wait(a, () => snap.s.hands[1]?.tool === '杯盖' && snap.s.hands[1].count === 5)
    await wait(b, () => !snap.s.hands[0] && snap.s.partner.hands[1]?.count === 5)
    assert.deepEqual(errors, [])
  } else if (jugRelay) {
    for (const [give, take, title, h] of [
      ['y', 'u', /分茶壶 1476 ml.*本份余 276 ml/, 1],
      ['u', 'y', /定量奶壶 2 份/, 0],
    ]) {
      await a.keyboard.press(give)
      await wait(b, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > .22)
      await Promise.all([a,b].map(p => p.evaluate(() => step(.2))))
      assert.match(await b.locator('#tips').innerText(), title)
      await b.screenshot({path:h ? 'tea-relay.jpg' : 'meter-relay.jpg', quality:93})
      await b.keyboard.press(take)
      await wait(b, () => !snap.s.offer && snap.s.hands.some(Boolean))
      await wait(a, () => !snap.s.offer)
    }
    await wait(b, () => snap.s.hands.every(Boolean))
    await b.evaluate(() => {
      onmousemove({movementX: Math.PI / 2 / .002, movementY:0})
      step(.1)
      point(1.4,1.09,.42)
      click()
    })
    for (const page of [a,b]) {
      await wait(page, () => snap.s.slots[10]?.milk === 130)
      assert.deepEqual(await page.evaluate(() => {
        const s = snap.s
        const hands = [...s.hands,...s.partner.hands].filter(Boolean)
        return [hands.length, hands[0].count, hands[1].doseLeft,
          hands[0].until === s.slots[9].until, s.slots[8].tea]
      }),[2,1,276,true,24])
    }
    await b.evaluate(async () => {
      point(.76, 1.09, .42)
      onkeydown({code:'KeyE'})
      // The host caps each contact at 100 ms of real elapsed time.
      for (let i = 0; i < 20 && snap.s.hands[1]?.doseLeft; i++) {
        step(.09)
        await new Promise(resolve => setTimeout(resolve,100))
      }
      onkeyup({code:'KeyE'})
      step(.05)
    })
    for (const page of [a,b]) {
      await wait(page, () => snap.s.jug.clicks === 1)
      const [tea, remaining, dose] = await page.evaluate(() => {
        const s = snap.s
        const jug = (s.hands[1] || s.partner.hands[1])
        return [s.slots[8].tea, jug.tea, jug.doseLeft]
      })
      assert.ok(Math.abs(tea - 300) < 1e-7)
      assert.ok(Math.abs(remaining - 1200) < 1e-7)
      assert.equal(dose,0)
    }
    assert.deepEqual(errors, [])
  } else if (rollPass) {
    await a.keyboard.press('u')
    await wait(b, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > .22)
    await Promise.all([a,b].map(p => p.evaluate(() => step(.2))))
    assert.match(await b.locator('#tips').innerText(), /封口膜 25 杯份/)
    await b.screenshot({path:'roll-pass.jpg', quality:93})
    await b.keyboard.press('y')
    await wait(b, () => snap.s.hands[0]?.tool === '卷膜')
    await b.evaluate(() => {
      onmousemove({movementX:Math.PI / 2 / .002, movementY:0})
      step(.1)
      point(1.72,1.53,.42)
      click()
    })
    for (const page of [a,b]) {
      await wait(page, () => snap.s.shaker.feed[11] === 25)
      assert.deepEqual(await page.evaluate(() => [snap.s.money,snap.s.ledger.filmRolls]),[50,1])
    }
    assert.deepEqual(errors,[])
    console.log('右递左接，左盖仓装二十五份，整卷只扣两元')
  } else if (clothLag) {
    await (await import('./check-cloth-lag.mjs')).clothLag(a, b, wait)
    assert.deepEqual(errors, [])
  } else if (parcels) {
    const balance = await a.evaluate(() => snap.s.money)
    for (const [give, take, h, tool, title, shot] of [
      ['y', 'u', 1, '袋摞', /蓝带预付袋 10 只/, 'sleeve'],
      ['u', 'y', 0, '整包杯', /预付空杯 10 只/, 'pack'],
    ]) {
      await a.keyboard.press(give)
      await wait(b, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > .22)
      await Promise.all([a,b].map(p => p.evaluate(() => step(.2))))
      assert.match(await b.locator('#tips').innerText(), title)
      await b.screenshot({path:shot + '-pass.jpg', quality:93})
      await b.keyboard.press(take)
      await b.waitForFunction(([h,tool]) => snap.s.hands[h]?.tool === tool, [h,tool], {polling:50,timeout:4500})
      await wait(a, () => !snap.s.offer)
    }
    await b.evaluate(() => step(.2))
    await b.screenshot({path:'parcels-held.jpg', quality:93})
    for (const p of [a,b]) {
      const s = await p.evaluate(() => snap.s)
      const [to,from] = s.partner.hands[0] ? [s.partner,s] : [s,s.partner]
      assert.deepEqual(from.hands,[null,null])
      assert.equal(to.hands[1].paid,true)
      assert.equal(to.hands[0].count,10)
      assert.equal(s.cupDock.packs,2)
      assert.equal(s.bagDock.left,10)
      assert.equal(s.money,balance)
    }
    await b.evaluate(() => {
      onmousemove({ movementX: Math.PI / 2 / .002, movementY: 0 })
      step()
      point(3.745, .194, .639)
      click(2)
    })
    await wait(a, () => snap.s.opener.paid === 10 && !snap.s.partner.hands[1])
    // Sender steps back to the delivery aisle to let the receiver pass.
    await a.evaluate(() => {
      onkeydown({code:'KeyD'})
      step(.43)
      onkeyup({code:'KeyD'})
    })
    await wait(b, () => snap.s.positions[0].z > 2.25)
    await b.evaluate(() => {
      point(-1.78, 1.285)
      click()
    })
    for (const page of [a,b]) {
      await wait(page, () => snap.s.cupStock === 10 && snap.s.opener.paid === 10)
      assert.equal(await page.evaluate(() => snap.s.money), balance)
    }
    assert.deepEqual(errors,[])
    console.log('两席让路装架，蓝带袋和整包杯各十只，余货与账款一致')
  } else if (dryPass) {
    await a.keyboard.press('y')
    await wait(b, () => snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > 0.22)
    await b.evaluate(() => step(0.2))
    assert.match(await b.locator('#tips').innerText(), /干珠盒 2 袋/)
    await b.screenshot({path:'dry-pass.jpg',quality:94})
    await b.keyboard.press('u')
    await wait(a, () => !snap.s.hands[0] && snap.s.partner.hands[1]?.count === 2)
    await wait(b, () => snap.s.hands[1]?.tool === '干珠盒')
    await b.evaluate(() => step(0.2))
    await b.screenshot({path:'dry-held.jpg',quality:94})
    await b.keyboard.press('u')
    await wait(a, () => snap.s.offer?.mine === false)
    await a.keyboard.press('y')
    await wait(b, () => !snap.s.hands[1] && snap.s.partner.hands[0]?.count === 2)
    assert.deepEqual(await a.evaluate(() => [snap.s.dry.count, snap.s.dry.dock]), [6, 0])
    assert.deepEqual(errors, [])
    console.log('干珠架六袋，余盒两袋双向交接，收货架无重复')
  } else if (scraps) {
    await a.evaluate(() => {
      point(-3.97, 0.51, 0.558)
      onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
      click()
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(b, () => snap.s.staff.clearCups)
    await b.evaluate(() => {
      point(-2.04, 0.94, 0.42)
      click()
    })
    await wait(a, () => snap.s.partner.hands[0]?.stale)
    await wait(a, () => snap.s.staff.yieldSeat === 0, 10000)
    await wait(b, () => snap.s.staff.yieldSeat === 0)
    for (const p of [a, b]) {
      const hint = await p.evaluate(() => {
        step()
        return document.querySelector('#tips').innerText
      })
      assert.match(hint, p === a ? /你这边按 D 让一步.*回收口/ : /1 号位让一步.*回收口/)
      assert.match(yieldPeak(await p.evaluate(() => snap.s.ledger.motion)).label, /1号位/)
      if (process.env.TEA_CAPTURE_YIELD)
        await p.screenshot({path:join(process.env.TEA_CAPTURE_YIELD, p === a ? 'yield-owner.jpg' : 'yield-peer.jpg'),quality:92})
    }
    await a.evaluate(() => point(-2.72, 1))
    for (const p of [a, b]) {
      await wait(p, () => snap.s.ledger.staffDiscarded === 3 && snap.s.ledger.handRinses === 2, 32000)
      assert.deepEqual(await p.evaluate(() => [snap.s.ledger.wasteTea, snap.s.slots.filter(Boolean).length]), [600, 1])
    }
    assert.deepEqual(errors, [])
    console.log('搭档留一杯，阿满收三杯，双席余茶账一致')
  } else if (cooling) {
    await a.evaluate(() => {
      point(1.4, 0.115, 0.622)
      onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
      click()
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(b, () => snap.s.staff.coolOnce)
    await wait(b, () => snap.s.staff.hands[0]?.forFruit, 14000)
    await wait(a, () => snap.s.ledger.staffFruitIce === 4)
    await wait(b, () => snap.s.ledger.staffFruitIce === 4)
    const views = await Promise.all([a,b].map(p => p.evaluate(() => {
      step()
      const s=snap.s
      return [s.prep.coldUntil,s.ice.bin,s.ice.reserve,s.ledger.fruitIce,s.staff.hands[0],s.melon]
    })))
    assert.ok(views[0][0]>100)
    assert.deepEqual(views[0],views[1])
    assert.deepEqual(views[0].slice(1),[12,20,4,null,5])
    assert.deepEqual(errors,[])
    console.log('双席瓜台派工',views)
  } else if (baskets) {
    await a.evaluate(() => point(0, 1.992, .02))
    await b.evaluate(() => {
      point(.68, 1.851, .079)
      click()
      point(.68, 2.325, .053)
    })
    await wait(a, () => snap.s.reserve.flow > 0)
    await Promise.all([a.evaluate(() => click()), b.evaluate(() => click(2))])
    for (const p of [a, b]) {
      await wait(p, () => snap.s.hands[snap.seat]?.tool === '湿茶包' &&
        snap.s.partner.hands[1 - snap.seat]?.tool === '湿茶包')
      const s = await p.evaluate(() => snap.s)
      assert.ok(s.reserve.flow && s.reserve.leaves.rinse && s.leaves.rinse)
      assert.ok(Math.abs(s.reserve.tea + s.tea - 3000) < .001)
    }
    for (const p of [a, b])
      await wait(p, () => !snap.s.reserve.flow && !snap.s.reserve.leaves.rinse &&
        !snap.s.leaves.rinse && Math.abs(snap.s.tea - 3000) < .001)
    assert.deepEqual(errors, [])
    console.log('主桶左手，备桶右手，两篮同洗，两席各一包，三升下放完毕')
  } else if (drainRace) {
    await a.evaluate(() => {
      point(-.219, 1.313, .1)
      const send = wire.send.bind(wire)
      window.delayed = []
      wire.send = raw => {
        if (JSON.parse(raw).id === '排茶') delayed.push(raw)
        else send(raw)
      }
      onmousedown({ button: 0 })
      step(.65)
      wire.send = send
      if (delayed.length < 2) throw Error('排茶未连续发送 ' + delayed.length)
      send(delayed.shift())
    })
    for (const p of [a, b])
      await wait(p, () => snap.s.tea === 1000 && !snap.s.reserve.flow)
    await a.evaluate(() => {
      step(.5)
      onmouseup({ button: 0 })
      wire.send(delayed.shift())
    })
    await wait(a, () => window.lastReply?.includes('重新按住'))
    assert.equal(await a.evaluate(() => snap.s.tea), 1000)
    await a.evaluate(() => {
      onmousedown({ button: 0 })
      step(.32)
      onmouseup({ button: 0 })
    })
    await wait(b, () => snap.s.tea < 1000 && snap.s.ledger.drained > 50)
    assert.deepEqual(errors, [])
    console.log('同刻泡好，排完旧茶 50 ml，延迟排茶被拒，重新按住才动备桶的一升')
  } else if (paced) {
    // Pause only cumulative world acknowledgements. Continue normal poses,
    // actions and probes so the other seat must not slow down or disconnect.
    await a.evaluate(()=>point(-1.78,1.285))
    await wait(a,()=>snap.s.positions[0].x < -1.7)
    const start = await a.evaluate(() => {
      window.receiptsHeld = true
      window.worldFrames = []
      wire.addEventListener('message', e => {
        const d = JSON.parse(e.data)
        if (d.frame) worldFrames.push(d.frame)
      })
      const send = wire.send.bind(wire)
      wire.send = raw => {
        const data = JSON.parse(raw)
        if (receiptsHeld) delete data.worldAck
        send(JSON.stringify(data))
      }
      return snap.s.time
    })
    await b.waitForFunction(t => snap.s.time > t + .7, start, {polling:50, timeout:4500})
    const held = await a.evaluate(() => ({ count: worldFrames.length, time:snap.s.time }))
    assert.ok(held.count > 0 && held.count <= 5, JSON.stringify(held))
    await a.evaluate(() => click())
    await wait(b,()=>snap.s.cupStock === 9 && !!snap.s.partner.hands[0])
    await wait(a,()=>snap.s.cupStock === 9 && !!snap.s.hands[0])
    await a.evaluate(()=>{window.receiptsHeld=false})
    await a.waitForFunction(t=>snap.s.time > t+1.3, start, {polling:50, timeout:4500})
    const frames = await a.evaluate(()=>worldFrames)
    assert.ok(frames.length > held.count + 1)
    assert.ok(frames.every((n,i)=>!i || n===frames[i-1]+1))
    await a.evaluate(()=>{window.resting=true;document.onpointerlockchange()})
    await wait(b,()=>snap.peer==='休息')
    const idle = await a.evaluate(()=>snap.s.time)
    await a.waitForFunction(t=>snap.s.time>t+1, idle, {polling:50, timeout:4500})
    assert.equal(await a.evaluate(()=>snap.s.cupStock),9)
    console.log({held, resumed:frames.length, restingDesk:true})
    assert.deepEqual(errors,[])
  } else if (uplink) {
    await a.evaluate(()=>{
      point(-1.78,1.285)
      window.firstWire = wire
      const send = wire.send.bind(wire)
      window.linkMode = 'delay'
      wire.send = raw => {
        if (linkMode === 'delay') setTimeout(()=>send(raw),700)
        else if (linkMode === 'clear' || JSON.parse(raw).shiftEcho != null) send(raw)
      }
      click()
    })
    await wait(a,()=>{step();return document.querySelector('#tips').innerText.includes('联机延迟')})
    await wait(b,()=>snap.s.cupStock===9 && !!snap.s.partner.hands[0])
    await a.screenshot({path:'uplink.jpg'})
    await a.evaluate(()=>{window.linkMode='clear'})
    await wait(a,()=>{step();return !document.querySelector('#tips').innerText.includes('联机延迟')})
    await b.evaluate(()=>{
      const x=snap.s.positions[1].x, z=1.54-.314
      onmousemove({
        movementX:-Math.atan2(x,z)/.002,
        movementY:(Math.atan2(1.57-1.407,Math.hypot(x,z))-.43)/.002,
      })
      step()
    })
    await a.evaluate(()=>{point(0,1.407,.314); click()})
    await wait(b,()=>snap.s.open)
    const t=await a.evaluate(()=>{
      window.linkMode='drop'
      point(-1.78,1.285)
      click(2)
      return snap.s.time
    })
    await a.waitForFunction(t=>snap.s.time>t+1,t,{polling:50})
    await wait(a,()=>{step();return document.querySelector('#tips').innerText.includes('右手杯架还没回音')})
    await wait(b,()=>{step();return document.querySelector('#tips').innerText.includes('搭档操作中断 · 茶阀还开着')})
    await b.screenshot({path:'uplink-cover.jpg'})
    await b.evaluate(()=>click())
    await wait(a,()=>!snap.s.open)
    assert.ok(await a.evaluate(()=>snap.s.slots[1].tea>0 && snap.s.slots[1].tea<500))
    await wait(a,()=>firstWire.readyState!==1,5000)
    await wait(b,()=>snap.peer==='离线')
    await wait(b,()=>snap.peer==='休息')
    await wait(a,()=>window.snapshotWire===wire && wire!==firstWire && snap.peer==='上工')
    await a.evaluate(()=>document.onpointerlockchange())
    await wait(b,()=>snap.peer==='上工')
    assert.doesNotMatch(await a.evaluate(() => {
      step()
      return document.querySelector('#tips').innerText
    }), /还没回音/)
    // The host may already have the rack pose from the delayed left
    // pickup. Re-aim from the restored position, not the old test cursor.
    await a.evaluate(() => {
      const {x, z, yaw, pitch} = snap.s.positions[snap.seat]
      const dx = -1.78 - x
      onmousemove({
        movementX: yaw / 0.002,
        movementY: ((pitch ?? -0.43) + Math.atan2(1.57 - 1.285, z - 0.27)) / 0.002,
      })
      if (Math.abs(dx) > 0.001) {
        const code = dx > 0 ? 'KeyD' : 'KeyA'
        onkeydown({code})
        step(Math.abs(dx) / 2.25)
        onkeyup({code})
      }
      step()
    })
    await wait(b, () => Math.abs(snap.s.positions[0].x + 1.78) < 0.02)
    await a.evaluate(() => click(2))
    await wait(b,()=>snap.s.cupStock===8 && snap.s.partner.hands.every(Boolean))
    await wait(a,()=>snap.s.cupStock===8 && snap.s.hands.every(Boolean))
    if (process.argv.includes('--wire-cut')) {
      const held = await a.evaluate(() => {
        window.beforeCut = wire
        return { hands: snap.s.hands, pose: snap.s.positions[0] }
      })
      wireRelay.interrupt()
      await wait(b, () => snap.peer === '离线', 8000)
      await wait(a, () => wire !== beforeCut && snapshotWire === wire &&
        !document.querySelector('#start').disabled, 14000)
      await wait(b, () => snap.peer === '休息')
      await a.evaluate(() => document.onpointerlockchange())
      await wait(b, () => snap.peer === '上工')
      for (const p of [a, b]) {
        const actual = await p.evaluate(() => ({
          hands: snap.seat === 0 ? snap.s.hands : snap.s.partner.hands,
          pose: snap.s.positions[0],
          stock: snap.s.cupStock,
        }))
        assert.deepEqual(actual, { ...held, stock: 8 })
      }
      console.log('旧连接双向静默后返岗，双方核对两杯、架余和位置一致')
    }
    assert.deepEqual(errors,[])
    console.log('延迟取左杯、右手断流、休息重连、重新取右杯，架余八只')
  } else if (process.argv.includes('--lost-break')) {
    // Esc stops the client's pose watchdog. Lose that final packet but
    // keep the tab responsive enough to answer host probes.
    await wait(b, () => snap.peer === '上工')
    await a.evaluate(() => {
      window.oldWire = wire
      const send = wire.send.bind(wire)
      window.echoes = 0
      wire.send = packet => {
        const data = JSON.parse(packet)
        if (data.shiftEcho != null) {
          window.echoes++
          send(packet)
        } else if (data.shiftChange && !data.active) window.droppedBreak = true
      }
      window.resting = true
      document.onpointerlockchange()
    })
    assert.ok(await a.evaluate(() => window.droppedBreak))
    await wait(b, () => snap.s.peerQuiet)
    await wait(b, () => snap.peer === '离线', 6500)
    const stopped = await b.evaluate(() => {
      window.resting = true
      document.onpointerlockchange()
      return snap.s.time
    })
    await wait(a, () => window.echoes >= 2)

    await wait(a, () => window.snapshotWire === wire && wire !== oldWire && snap.peer === '休息')
    await wait(b, () => snap.peer === '休息')
    const paused = await a.evaluate(() => snap.s.time)
    assert.ok(paused - stopped < .6)
    assert.equal(await b.evaluate(() => snap.s.time), paused)
    await a.evaluate(() => {
      window.resting = false
      document.onpointerlockchange()
    })
    await wait(b, () => snap.peer === '上工' && !snap.s.peerQuiet)
    await b.waitForFunction(t => snap.s.time > t, paused, { polling: 50, timeout: 4000 })
    assert.deepEqual(errors, [])
    console.log('休息指令丢失，页面仍回探测，主机释放席位，重连后手动上工')
  } else if (process.argv.includes('--idle-link')) {
    for (const p of [a,b]) await p.evaluate(()=>{
      window.resting = true
      document.onpointerlockchange()
      window.firstWire = wire
    })
    await wait(a,()=>snap.peer==='休息')
    await wait(b,()=>snap.peer==='休息')
    const time = await a.evaluate(()=>snap.s.time)
    await a.waitForTimeout(5100)
    for (const p of [a,b]) {
      assert.equal(await p.evaluate(()=>wire===firstWire && wire.readyState===1),true)
      assert.equal(await p.evaluate(()=>snap.s.time),time)
    }
    await a.evaluate(()=>{wire.dropWorld=true})
    await wait(a,()=>firstWire.readyState!==1,5500)
    assert.equal(await a.locator('#shiftDesk').isVisible(),false)
    await wait(a,()=>window.snapshotWire===wire && wire!==firstWire)
    assert.match(await a.locator('#shiftDesk').innerText(),/已停表/)
    assert.equal(await a.evaluate(()=>snap.s.time),time)
    assert.deepEqual(errors,[])
    console.log('双休不走表，休息页断流清空旧消息，重连仍休息')
  } else if (process.argv.includes('--downlink')) {
    await a.evaluate(() => { window.frozenWire = wire; wire.dropWorld = true })
    await wait(a, () => frozenWire.readyState !== 1, 4500)
    await wait(b, () => snap.peer === '离线')
    await wait(b, () => snap.peer === '休息')
    await wait(a, () => window.snapshotWire === wire && wire !== frozenWire && snap.peer === '上工')
    assert.deepEqual(errors, [])
    console.log('下行静默，操作停止，重连后仍休息')
  } else if (process.argv.includes('--silent')) {
    // Drop only application replies. Native pong and player poses still
    // arrive, unlike a normal socket close or a clean pause.
    const silence = async (p) => p.evaluate(() => {
      const send = wire.send.bind(wire)
      window.oldWire = wire
      wire.send = packet => {
        if (JSON.parse(packet).shiftEcho == null) send(packet)
      }
    })
    await silence(a)
    await wait(b, () => snap.peer === '离线', 9000)
    const lost = await b.evaluate(() => snap.s.time)
    await wait(b, () => snap.peer === '休息')
    assert.ok(await b.evaluate(() => snap.s.time) > lost)
    await wait(a, () => window.snapshotWire === wire && wire !== oldWire && snap.peer === '上工')
    await silence(b)
    await wait(a, () => snap.peer === '离线', 9000)
    const paused = await a.evaluate(() => snap.s.time)
    await wait(a, () => snap.peer === '休息')
    assert.equal(await b.evaluate(() => snap.s.time), paused)
    await a.evaluate(() => document.onpointerlockchange())
    await wait(b, () => snap.peer === '上工')
    await b.waitForFunction(t => snap.s.time > t, paused, { polling: 50, timeout: 4000 })
    assert.deepEqual(errors, [])
    console.log({lost, paused, resumed: await b.evaluate(() => snap.s.time)})
  } else if (smallMilk) await passMilk(a, b)
  else if (process.argv.includes('--unpack')) {
    // Delay a real rack click until both seats see the player by the fruit bin.
    await a.evaluate(() => {
      point(-0.92, 1.44, 0.045)
      const send = wire.send.bind(wire)
      wire.send = (packet) => {
        if (JSON.parse(packet).id === '捣棒') window.lateRod = packet
        else send(packet)
      }
      click()
      wire.send = send
      if (!window.lateRod) throw Error('未点到棒架')
      point(-3.78, 1.44)
    })
    await wait(b, () => snap.s.positions[0].x < -3.4)
    await a.evaluate(() => wire.send(lateRod))
    await wait(a, () => window.lastReply?.includes('工位太远'))
    assert.equal(await a.evaluate(() => snap.s.hands[0]), null)
    await a.evaluate(() => {
      point(-0.92, 1.44, 0.045)
      click()
    })
    await wait(b, () => snap.s.partner.hands[0]?.tool === '捣棒')
    // The observer can receive the pickup before the actor. Return only after both see it.
    await wait(a, () => snap.s.hands[0]?.tool === '捣棒')
    await a.evaluate(() => click())
    await wait(b, () => !snap.s.partner.hands[0])
    // A replay arriving during a break must not reactivate the seat.
    await a.evaluate(() => {
      window.resting = true
      document.onpointerlockchange()
    })
    await wait(b, () => snap.peer === '休息')
    await a.evaluate(() => {
      wire.send(lateRod)
      window.resting = false
      document.onpointerlockchange()
      step()
    })
    await wait(b, () => snap.peer === '上工')
    assert.equal(await b.evaluate(() => snap.s.partner.hands[0]), null)
    for (const id of ['打烊', '出餐', '收货', '清洗站', '加杯1', '订瓜']) {
      await a.evaluate((id) => {
        window.lastReply = null
        wire.send(JSON.stringify({ id, h: 0 }))
      }, id)
      await wait(a, () => window.lastReply?.includes('工位太远'))
    }
    await a.evaluate(() => {
      point(-0.525, 1.678, -0.135)
      click()
    })
    await wait(b, () => snap.s.cartons?.烧水机 === 1)
    await b.evaluate(() => {
      point(0.65, 1.678, -0.49)
      onmousemove({
        movementX: -Math.atan2(1.175, 1.675) / 0.002,
        movementY: 0,
      })
      step()
      const send = wire.send.bind(wire)
      wire.send = (packet) => {
        if (JSON.parse(packet).id === '烧水机') window.liftPacket = packet
        else send(packet)
      }
      click(2)
      wire.send = send
    })
    assert.equal(await b.evaluate(() => JSON.parse(liftPacket).cartonStage), 1)
    await a.evaluate(() => {
      step()
      click()
    })
    await wait(b, () => snap.s.cartons.烧水机 === 0)
    await b.evaluate(() => wire.send(liftPacket))
    await wait(b, () => window.lastReply?.includes('动过箱子'))
    assert.equal(await a.evaluate(() => snap.s.boiler.on), false)
    // Both people see the unpowered boiler. Hold back the first player's
    // click until the other person has turned it on.
    await a.evaluate(() => {
      step()
      const send = wire.send.bind(wire)
      wire.send = (packet) => {
        if (JSON.parse(packet).id === '烧水机') window.powerPacket = packet
        else send(packet)
      }
      click()
      wire.send = send
    })
    assert.ok(
      await a.evaluate(() =>
        Number.isInteger(JSON.parse(powerPacket).revision),
      ),
    )
    await b.evaluate(() => {
      step()
      click(2)
    })
    await wait(a, () => snap.s.boiler.on)
    await a.evaluate(() => wire.send(powerPacket))
    await wait(a, () => window.lastReply?.includes('烧水机状态已变'))
    await wait(b, () => snap.s.boiler.litres >= 1)
    await a.evaluate(() => step())
    await a.screenshot({ path: 'boiler-pair.jpg', quality: 94 })
    assert.equal(await b.evaluate(() => snap.s.boiler.on), true)
    assert.deepEqual(errors, [])
    console.log('两席抬箱竞争与开机通过')
  } else if (drag) await melonDrag(a, b)
  else if (passIce) {
    const send = async (from, to, key, shot, receive = key) => {
      await from.keyboard.press(key)
      await wait(
        to,
        () =>
          snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > 0.25,
      )
      await to.evaluate(() => step(0.2))
      await to.screenshot({ path: shot, quality: 94 })
      await to.keyboard.press(receive)
      await wait(from, () => !snap.s.offer)
    }
    await send(a, b, 'y', 'ice-bucket-relay.jpg')
    await wait(b, () => snap.s.hands[0]?.count === 9)
    await b.keyboard.press('e')
    await wait(
      b,
      () => snap.s.hands[1]?.count === 4 && snap.s.hands[0]?.count === 5,
    )
    await send(b, a, 'u', 'ice-doser-relay.jpg', 'y')
    await wait(a, () => snap.s.hands[0]?.count === 4)
    await a.keyboard.press('q')
    await wait(b, () => snap.s.partner.hands[1]?.ice)
    const [doser, glass, bucket] = await b.evaluate(() => [
      ...snap.s.partner.hands,
      snap.s.hands[0],
    ])
    assert.deepEqual(glass.iceAt, [-45])
    assert.deepEqual(doser.iceAt, [null, -20, 0, 0])
    assert.equal(bucket.count, 5)
    assert.equal(doser.count, 3)
    assert.deepEqual(errors, [])
    console.log('双人补冰', glass.iceAt, doser.iceAt, bucket.count)
  } else if (passWash) {
    for (const key of ['y', 'u']) {
      await a.keyboard.press(key)
      await wait(
        b,
        () =>
          snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > 0.25,
      )
      await b.evaluate(() => step(0.2))
      if (key === 'y')
        await b.screenshot({ path: 'scoop-pass.jpg', quality: 94 })
      await b.keyboard.press(key)
      const received =
        key === 'y'
          ? () => snap.s.hands[0]?.tool === '瓜勺'
          : () => snap.s.hands[1]?.tool === '捣棒'
      await wait(b, received)
      await wait(a, () => !snap.s.offer)
    }
    await wait(
      b,
      () =>
        snap.s.hands[0]?.tool === '瓜勺' && snap.s.hands[1]?.tool === '捣棒',
    )
    await b.evaluate(() => {
      onmousemove({ movementX: Math.PI / 2 / 0.002, movementY: 0 })
      point(2.94, 1.066)
      click()
      click(2)
    })
    await wait(a, () => snap.s.clean.cycle > 0 && snap.s.clean.scoopWash > 0)
    await wait(b, () => !snap.s.clean.rod && !snap.s.clean.scoop)
    assert.deepEqual(await a.evaluate(() => snap.s.partner.hands), [null, null])
  } else if (gripRod) {
    await a.evaluate(() => {
      const raw = wire.send.bind(wire)
      wire.send = packet => {
        if (JSON.parse(packet).id === '手中捣果') window.firstHit ??= packet
        raw(packet)
      }
    })
    await a.keyboard.down('q')
    await wait(a, () => snap.s.hands[0]?.hits >= 1)
    await wait(a, () => snap.s.time - snap.s.clean.rodStrike > 0.3)
    const barrier = await a.evaluate(() => {
      wire.send(firstHit)
      return snap.s.time + 0.25
    })
    await a.waitForFunction(t => snap.s.time > t, barrier, {polling:50,timeout:4500})
    assert.equal(await a.evaluate(() => snap.s.hands[0].hits), 1)
    // Test pages render on demand. Drive the held key after each host stroke.
    for (let hit = 1; hit < 4; hit++) {
      await a.waitForFunction(n => snap.s.hands[0].hits >= n && snap.s.time - snap.s.clean.rodStrike >= 0.26, hit, {polling: 50, timeout: 4500})
      await a.evaluate(() => step(0.1))
    }
    await wait(b, () => snap.s.partner.hands[0]?.hits === 4, 9000)
    await a.keyboard.up('q')
    await wait(a, () => snap.s.hands[0]?.hits === 4)
    const cue = await b.evaluate(() => snap.s.strikeCue)
    assert.equal(cue.hits, 4)
    assert.equal(cue.pad.length, 2)
    assert.deepEqual(errors, [])
  } else if (passFruit) {
    const dates = await a.evaluate(() => snap.s.hands[0].dates)
    assert.equal(dates.length, 5)
    // Two genuine key presses before the offer is visible plus a replay.
    // Neither should retract the first offer.
    await a.evaluate(() => {
      const raw = wire.send.bind(wire)
      const pending = []
      wire.send = packet => {
        if (JSON.parse(packet).id === '递接') pending.push(packet)
        else raw(packet)
      }
      for (let i = 0; i < 2; i++) {
        onkeydown({code:'KeyY'})
        onkeyup({code:'KeyY'})
      }
      wire.send = raw
      if (pending.length !== 2 || !JSON.parse(pending[0]).gripSession)
        throw Error('递接没有记录按键时的连接')
      raw(pending[0])
      raw(pending[0])
      raw(pending[1])
    })
    await wait(a, () => window.lastReply?.includes('递接已变'))
    await wait(
      b,
      () =>
        snap.s.offer?.mine === false && snap.s.time - snap.s.offer.at > 0.25,
    )
    await b.evaluate(() => step(0.2))
    assert.match(await b.locator('#tips').innerText(), /瓜盆 · 5 份/)
    await b.screenshot({ path: 'melon-pass.jpg', quality: 94 })
    await b.keyboard.press('y')
    await wait(
      b,
      () => snap.s.hands[0]?.count === 5 && !snap.s.partner.hands[0],
    )
    assert.deepEqual(await b.evaluate(() => snap.s.hands[0].dates), dates)
    await b.keyboard.press('q')
    await wait(b, () => snap.s.hands[0]?.count === 4 && snap.s.hands[1]?.fruit)
    assert.equal(await b.evaluate(() => snap.s.hands[1].until), dates[0])
    await b.keyboard.press('y')
    await wait(a, () => snap.s.offer?.mine === false)
    await a.keyboard.press('y')
    await wait(
      a,
      () => snap.s.hands[0]?.count === 4 && !snap.s.partner.hands[0],
    )
    await a.keyboard.press('u')
    await wait(b, () => snap.s.offer?.name === '捣棒')
    await b.keyboard.press('y')
    await wait(
      a,
      () => snap.s.partner.hands[0]?.tool === '捣棒' && !snap.s.hands[1],
    )
  } else if (scoop) {
    await a.evaluate(() => {
      onmousemove({ movementX: -1.4 / 0.002, movementY: -0.06 / 0.002 })
      step()
    })
    for (const p of [a, b])
      await p.evaluate(() => {
        const set = AudioParam.prototype.setValueAtTime
        window.melonNotes = []
        AudioParam.prototype.setValueAtTime = function (hz, t) {
          if ([285, 466, 340].includes(hz)) melonNotes.push(hz)
          return set.call(this, hz, t)
        }
      })
    await b.evaluate(() => {
      point(-2.4, 1.285, 0.572)
      if (!document.querySelector('#tips').innerText.includes('瓜'))
        throw Error(document.querySelector('#tips').innerText)
      click(0)
    })
    await wait(a, () => {
      const d = snap.s.partner.hands[0]?.dropFruit
      if (!d || snap.s.time - d.at < 0.19) return false
      window.scoopAge = snap.s.time - d.at
      step()
      return true
    })
    await a.screenshot({ path: 'peer-scoop.jpg', quality: 94 })
    console.log('翻勺', await a.evaluate(() => scoopAge))
    await Promise.all(
      [a, b].map(async (p) => {
        await wait(p, () => {
          const d = (snap.seat ? snap.s : snap.s.partner).hands[0].dropFruit
          if (snap.s.time - d.at < 0.5) return false
          step()
          return true
        })
        const result = await p.evaluate(() => {
          step()
          return [
            snap.s.melon,
            (snap.seat ? snap.s : snap.s.partner).hands[0].dropFruit.seat,
            melonNotes,
          ]
        })
        assert.deepEqual(result, [4, 1, [285, 466, 340]])
      }),
    )
    assert.deepEqual(errors, [])
  } else if (twoScraps) {
    await a.evaluate(() => {
      point(-3.97, 0.48, 0.558)
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
    })
    for (const page of [a, b]) {
      await wait(page, () => snap.s.ledger.cupWaste?.filled === 2 &&
        (snap.seat ? window.falls : window.moves)?.length)
      const check = await page.evaluate(() => {
        step(0.33)
        const cups = (snap.seat ? falls : moves).at(-1).cups
        return [cups.map(c => [c.h, c.lid]), snap.s.ledger.wasteTea, snap.s.ledger.wasteMilk]
      })
      assert.deepEqual(check, [[[0, false], [1, true]], 240, 130])
    }
    assert.deepEqual(errors, [])
  } else if (wasteRun) {
    for (const p of [a, b])
      await p.evaluate(() => {
        step(0.12)
        window.impacts = []
        const set = AudioParam.prototype.setValueAtTime
        AudioParam.prototype.setValueAtTime = function (v, t) {
          if (v === 182 || v === 213) impacts.push(v)
          return set.call(this, v, t)
        }
      })
    await b.evaluate(() => {
      onmousemove({ movementX: -475, movementY: -85 })
      step(0.15)
    })
    await a.evaluate(() => {
      point(-3.97, 0.48, 0.558)
      const send = wire.send.bind(wire)
      window.held = []
      wire.send = (data) => {
        if (/^清废袋/.test(JSON.parse(data).id)) held.push(data)
        else send(data)
      }
      window.flush = () => {
        wire.send = send
        held.forEach(send)
      }
      onmousedown({ button: 0 })
      onmousedown({ button: 2 })
    })
    assert.equal(
      await a.evaluate(() => {
        step(0.65)
        onmouseup({ button: 0 })
        onmouseup({ button: 2 })
        flush()
        return held.length
      }),
      2,
    )
    for (let i = 1; i <= 4; i++) {
      for (const p of [a, b]) {
        await p.waitForFunction(
          (n) =>
            snap.s.ledger.cupWaste?.filled === n * 2 &&
            (snap.seat ? window.falls : window.moves)?.length === n * 2,
          i,
          { polling: 30, timeout: 4000 },
        )
        await p.evaluate(() => step(0.16))
        if (i === 1 && p === b && process.argv.includes('--poster'))
          await b.screenshot({ path: 'peer-waste.jpg', quality: 92 })
        await p.evaluate(() => step(0.11))
      }
      if (i === 1)
        await a.evaluate(() =>
          wire.send(JSON.stringify({ id: '清废袋4', h: 0 })),
        )
      if (i === 1) {
        await a.evaluate(() => step(0.55))
        assert.deepEqual(
          await a.evaluate(() => snap.s.hands.map((b) => b.cups.length)),
          [3, 3],
        )
        await a.evaluate(() => {
          onmousedown({ button: 0 })
          onmousedown({ button: 2 })
        })
      } else await a.evaluate(() => step(0.1))
    }
    await a.evaluate(() => onmouseup())
    await wait(b, () => window.falls?.length === 8)
    await wait(a, () => window.moves?.length === 8)
    assert.deepEqual(
      await a.evaluate(() => moves),
      await b.evaluate(() => falls),
    )
    for (const p of [a, b]) {
      await p.evaluate(() => step(0.4))
      assert.deepEqual(
        await p.evaluate(() => impacts),
        Array(4).fill([182, 213]).flat(),
      )
      assert.equal(await p.evaluate(() => snap.s.printer.roll.length), 100)
      assert.ok(await p.evaluate(() => window.rollEdits > 0))
    }
    assert.deepEqual(errors, [])
    console.log('双席各八次落杯，杯签与原格一致，重复清袋不重放')
  } else if (pressSound) {
    await listenForStrikes(a, b)
    await a.evaluate(() => {
      point(-1.4, 0.69, 0.614)
      click()
    })
    for (const p of [a, b]) {
      await wait(p, () => snap.s.press?.count === 4)
      assert.deepEqual(await p.evaluate(() => pressNotes), [190, 178, 166, 154])
    }
    console.log('五杯锤落四次，两席各听四次')
    assert.deepEqual(errors, [])
  } else if (tapRace) {
    for (const p of [a, b])
      await p.evaluate((jug) => {
        const x = snap.s.positions[snap.seat].x - (jug ? 0.067 : 0)
        const depth = 1.54 - (jug ? 0.622 : 0.314)
        const pitch = Math.atan2(1.57 - (jug ? 0.695 : 1.407), Math.hypot(x, depth))
        onmousemove({
          movementX: -Math.atan2(x, depth) / 0.002,
          movementY: (pitch - 0.43) / 0.002,
        })
        step()
      }, jugRace)
    for (const open of [true, false]) {
      const packet = await b.evaluate(() => {
        const send = wire.send.bind(wire)
        let held
        wire.send = (raw) => {
          if (['茶阀', '大口阀'].includes(JSON.parse(raw).id)) held = raw
          else send(raw)
        }
        click()
        wire.send = send
        window.lastReply = ''
        return held
      })
      assert.ok(packet)
      assert.ok(Number.isInteger(JSON.parse(packet).revision))
      await a.evaluate(() => click())
      const valve = jugRace ? '大口阀' : '茶阀'
      assert.equal(JSON.parse(packet).id, valve)
      await b.waitForFunction(
        ([jug, on]) => (jug ? snap.s.jug.running : snap.s.open) === on,
        [jugRace, open],
        { polling: 50, timeout: 4500 },
      )
      await b.evaluate((raw) => wire.send(raw), packet)
      await b.waitForFunction(
        (msg) => window.lastReply?.includes(msg),
        valve + (open ? '已开' : '已关'),
        { polling: 50, timeout: 4500 },
      )
      const world = await b.evaluate(() => snap.s)
      assert.equal(jugRace ? world.jug.running : world.open, open)
      if (open) {
        await a.evaluate(() => {
          window.resting = true
          document.onpointerlockchange()
        })
        await wait(b, () => snap.peer === '休息')
        await b.evaluate(() => step())
        if (jugRace) {
          const tips = await b.locator('#tips').innerText()
          assert.match(tips, /左键关大口阀/)
          assert.equal(tips.match(/1500 ml/g)?.length, 1)
          await b.screenshot({ path: 'jug-cover.jpg', quality: 93 })
        }
        const warning = valve + '还开着'
        assert.ok((await b.locator('#tips').innerText()).includes('搭档休息 · ' + warning))
        await a.waitForFunction(
          (msg) => document.querySelector('#link').textContent.includes(msg),
          warning,
          { polling: 50, timeout: 4500 },
        )
        await a.evaluate(() => {
          window.resting = false
          document.onpointerlockchange()
          step()
        })
        await wait(b, () => snap.peer === '上工')
        await b.evaluate(() => step())
        assert.doesNotMatch(await b.locator('#tips').innerText(), /搭档休息/)
      }
    }
    if (jugRace) {
      const s = await b.evaluate(() => snap.s)
      assert.ok(s.jug.dock.tea > 0 && s.jug.dock.tea < 1500)
      assert.ok(Math.abs(s.tea + s.jug.dock.tea - 3000) < 1e-6)
      assert.deepEqual(errors, [])
      console.log('两席同开同关，壶中茶量', s.jug.dock.tea)
    } else {
      await wait(a, () => !snap.s.open && snap.s.slots[1].tea > 0)
      await b.evaluate(() => step())
      await b.screenshot({ path: 'tap-race.jpg', quality: 93 })
      const end = await a.evaluate(() => snap.s)
      assert.ok(Math.abs(end.tea + end.slots[1].tea - 3000) < 1e-6)
      assert.deepEqual(errors, [])
      console.log('双人同开同关', end.slots[1].tea, end.open)
      await a.evaluate(() => {
        const x = snap.s.positions[0].x
        const pitch = (y, z) => Math.atan2(1.57 - y, Math.hypot(x, 1.54 - z))
        window.dip = (pitch(1.075, 0.27) - pitch(1.407, 0.314)) / 0.002
        onmousemove({ movementX: 0, movementY: dip })
        step()
        click()
      })
      await wait(a, () => snap.s.hands[0] && !snap.s.slots[1])
      const sent = await a.evaluate(() => {
        const send = wire.send.bind(wire),
          packets = []
        wire.send = (raw) => {
          if (JSON.parse(raw).id != null) packets.push(raw)
          else send(raw)
        }
        click()
        onmousemove({ movementX: 0, movementY: -dip })
        step()
        click()
        wire.send = send
        packets.forEach(send)
        return packets.map((raw) => JSON.parse(raw))
      })
      assert.deepEqual(
        sent.map((p) => p.id),
        [1, '茶阀'],
      )
      assert.ok(sent[0].placementSequence > 0)
      assert.equal(sent[1].afterPlacement, sent[0].placementSequence)
      await wait(b, () => snap.s.open && snap.s.slots[1]?.tea > 10)
      await b.evaluate(() => click())
      await wait(a, () => !snap.s.open && snap.s.slots[1]?.tea > 10)
      const final = await a.evaluate(() => snap.s)
      assert.ok(Math.abs(final.tea + final.slots[1].tea - 3000) < 1e-6)
      assert.deepEqual(errors, [])
      console.log('甲连放带开，乙关阀', final.slots[1].tea, final.open)
      await a.keyboard.down('Space')
      await wait(b, () => snap.s.open && snap.s.tapGrip?.seat === 0)
      await a.keyboard.press('Shift')
      await wait(b, () => snap.s.trickle && snap.s.tapGrip?.seat === 0)
      await a.keyboard.up('Space')
      await wait(b, () => !snap.s.open && !snap.s.tapGrip)
      await b.keyboard.down('Space')
      await wait(a, () => snap.s.tapGrip?.seat === 1)
      await b.evaluate(() => {
        window.resting = true
        document.onpointerlockchange()
      })
      await wait(a, () => !snap.s.open && !snap.s.tapGrip && snap.peer === '休息')
      await b.keyboard.up('Space')
      assert.deepEqual(errors, [])
    }
  } else if (citrus) {
    links.get(a)?.hold('收柠檬')
    await a.evaluate(() => {
      point(-3.82, 2.23, 3.08 - 3.015)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.08)
      const send = wire.send.bind(wire)
      wire.send = packet => {
        if (JSON.parse(packet).id === '收柠檬') window.oldPickup = packet
        send(packet)
      }
      click()
      wire.send = send
    })
    await wait(b, () => snap.s.partner.hands[0]?.tool === '柠檬筐')
    await wait(a, () => snap.s.hands[0]?.tool === '柠檬筐')
    await a.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-3.53, 1.044, 0.32)
      click()
      point(-4.14, 1.044, 0.32)
    })
    await wait(
      b,
      () => snap.s.citrusStock?.place === 'sink' && snap.s.positions[0].x < -4,
    )
    await b.evaluate(() => point(-3.53, 1.044, 0.32))
    await wait(b, () => snap.s.time >= snap.s.citrusStock.end)
    await b.evaluate(() => {
      step()
      click(2)
    })
    await wait(a, () => snap.s.partner.hands[1]?.dayWashed === 1)
    await wait(b, () => snap.s.hands[1]?.dayWashed === 1)
    await b.evaluate(() => {
      point(-1.91, 1.65)
      click(2)
    })
    await wait(a, () => snap.s.citrusStock?.place === 'rack')
    await a.evaluate(() => point(-2.54, 1.65))
    await wait(b, () => snap.s.positions[0].x > -2.8)
    await b.evaluate(() => {
      point(-1.56, 1.65)
      onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
      click()
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(a, () => snap.s.sliceMotor)
    await a.evaluate(() => wire.send(JSON.stringify({ id: '装电切', h: 0 })))
    await b.evaluate(() => {
      point(-1.56, 1.65)
      click()
    })
    await wait(a, () => snap.s.citrus?.fruit?.n === 1)
    await wait(b, () => snap.s.citrus?.fruit?.n === 1)
    for (const page of [a, b]) {
      const result = await page.evaluate(() => snap.s)
      assert.equal(result.citrusStock.count, 3)
      assert.equal(result.ledger.flows.整筐柠檬, -200)
      assert.ok([...result.hands, ...result.partner.hands].every((c) => !c))
    }
    await a.evaluate(() => {
      point(-3.82, 2.23, 3.08 - 3.015)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.08)
      // An old pickup would now purchase a second basket.
      if (!JSON.parse(oldPickup).supplyPass) throw Error('收货指令缺少货物信息')
      wire.send(oldPickup)
    })
    await wait(a, () => window.lastReply?.includes('没有再订 ¥2 的柠檬'))
    for (const p of [a, b]) {
      const state = await p.evaluate(() => snap.s)
      assert.equal(state.ledger.flows.整筐柠檬, -200)
      assert.ok(!state.citrusReserve)
    }
    await a.evaluate(() => {
      click()
      click(2)
    })
    for (const page of [a, b]) {
      await wait(page, () => snap.s.citrusReserve?.count === 4)
      const result = await page.evaluate(() => snap.s)
      assert.equal(result.citrusStock.count, 3)
      assert.equal(result.ledger.flows.整筐柠檬, -400)
    }
    await a.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(-2.54, 1.65)
    })
    await wait(b, () => snap.s.positions[0].x > -2.8)
    const motorClick = () => b.evaluate(() => {
      onkeydown(new KeyboardEvent('keydown', { code: 'ShiftLeft' }))
      click(2)
      onkeyup({ code: 'ShiftLeft' })
    })
    await motorClick()
    await wait(b, () => snap.s.citrus?.motor?.left === 3)
    await motorClick()
    await wait(a, () => !snap.s.citrus?.motor && snap.s.citrus?.fruit?.n >= 2)
    await a.evaluate(() => wire.send(JSON.stringify({ id: '电切一颗', h: 0 })))
    for (const page of [a, b]) {
      await wait(page, () => snap.s.ledger.motorLoads === 1)
      const result = await page.evaluate(() => snap.s)
      assert.equal(result.ledger.flows.设备, -2400)
      assert.equal(result.citrusStock.count, 3)
      assert.equal(result.citrus.ready.length, 1)
      assert.ok(!result.citrus.motor)
    }
    console.log('两筐四元，压头只扣一次，乙停机，甲接切一份，两席前筐仍剩三颗')
    assert.deepEqual(errors, [])
  } else if (halfTea) {
    await b.evaluate(() => {
      point(0.625, 1.078, 0.052)
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(a, () => snap.s.leaves.half)
    await wait(b, () => snap.s.leaves.half)
    await a.evaluate(() =>
      wire.send(JSON.stringify({ id: '小茶包', h: 0, teaHalf: false })),
    )
    await wait(a, () => window.lastReply?.includes('档位已变'))
    await b.evaluate(() => click(2))
    await wait(a, () => snap.s.partner.hands[1]?.litres === 0.5)
    await wait(b, () => snap.s.hands[1]?.litres === 0.5)
    const pair = await a.evaluate(() => [
      snap.s.hands[0], snap.s.leaves.packets, snap.s.leaves.singles,
    ])
    assert.deepEqual(pair, [null, 4, 2.5])
    await a.evaluate(() => wire.send(JSON.stringify({
      id: '小茶包', h: 0, teaHalf: true, teaRack: '15//0',
    })))
    await wait(a, () => window.lastReply?.includes('重新核对茶量'))
    await b.evaluate(() => {
      point(0.625, 1.43, 0.052)
      click(2)
    })
    await wait(b, () => snap.s.leaves.packets === 5 && !snap.s.hands[1])
    await wait(a, () => snap.s.leaves.packets === 5 && !snap.s.partner.hands[1])
    await b.evaluate(() => click(2))
    await wait(b, () => snap.s.hands[1]?.litres === 3)
    await b.evaluate(() => {
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(a, () => snap.s.partner.hands[1]?.litres === 2.5)
    await wait(b, () => snap.s.hands[1]?.litres === 2.5)
    assert.equal(await a.evaluate(() => snap.s.leaves.singles), 0.5)
    await b.evaluate(() => click(2))
    await wait(b, () => snap.s.leaves.packets === 5 && !snap.s.hands[1])
    await wait(a, () => snap.s.leaves.packets === 5 && !snap.s.partner.hands[1])
    console.log('副手切半升档，旧整升取包失效，半升取退两席一致')
    assert.deepEqual(errors, [])
  } else if (teaRunner) {
    await b.evaluate(() => point(0.625, 1.24, 0.052))
    await a.evaluate(() => {
      point(-0.99, 0.305, 0.625)
      click(2)
    })
    await wait(b, () => snap.s.prepper.hands[0]?.tool === '茶盒', 8000)
    const orderedAt = await b.evaluate(() => {
      step()
      const send = wire.send.bind(wire)
      let at
      wire.send = (json) => {
        if (JSON.parse(json).id === '订茶') at = snap.s.time
        send(json)
      }
      click(0)
      wire.send = send
      return at
    })
    assert.ok(Number.isFinite(orderedAt))
    await b.waitForFunction((at) => snap.s.time > at + 0.3, orderedAt, {
      polling: 50,
      timeout: 3000,
    })
    assert.deepEqual(
      await b.evaluate(() => [
        snap.s.leaves.eta,
        snap.s.prepper.hands[0]?.tool,
      ]),
      [null, '茶盒'],
    )
    await wait(
      b,
      () => snap.s.prepper.teaShelved === 12 && snap.s.leaves.dockBags === 3,
      12000,
    )
    await wait(a, () => snap.s.leaves.dockBags === 3)
    for (const p of [a, b])
      assert.deepEqual(
        await p.evaluate(() => [
          snap.s.leaves.packets,
          snap.s.leaves.eta,
          snap.s.prepper.hands[0],
        ]),
        [5, 0, null],
      )
    console.log('甲派补架，乙在持盒时点订茶，双方架满且后场只余三袋')
  } else if (loader) {
    await Promise.all(
      [a, b].map((p) =>
        p.evaluate(() => {
          const dx = -0.49 - snap.s.positions[snap.seat].x
          const pitch = Math.atan2(1.57 - 2.155, Math.hypot(dx, 1.48))
          onmousemove({
            movementX: Math.atan2(dx, 1.48) / 0.002,
            movementY: (pitch - 0.43) / 0.002,
          })
          step()
        }),
      ),
    )
    await Promise.all([a, b].map((p) => p.evaluate(() => click(0))))
    for (const p of [a, b]) {
      await wait(p, () => !snap.s.loader.packet)
      assert.deepEqual(
        await p.evaluate(() =>
          [...snap.s.hands, ...snap.s.partner.hands]
            .filter(Boolean)
            .map((c) => c.litres),
        ),
        [3],
      )
    }
    const owner = (await a.evaluate(() => !!snap.s.hands[0])) ? a : b
    await owner.evaluate(() => {
      step()
      click(0)
    })
    await wait(a, () => snap.s.loader.packet?.litres === 3)
    await wait(b, () => snap.s.loader.packet?.litres === 3)
    console.log('双席抢取仅一包，复投后两端仓内均为三升份')
  } else if (twin) {
    await a.evaluate(() => point(0.76, 1.08, 0.42))
    await a.keyboard.down('Space')
    for (let i = 0; i < 4; i++) {
      await a.waitForTimeout(80)
      await a.evaluate(() => step(0.08))
    }
    await wait(b, () => snap.s.peerPour[0] === 8 && snap.s.peerPour[1] === 9)
    await a.keyboard.press('q')
    await wait(b, () => snap.s.peerPour[0] === null)
    const stopped = await b.evaluate(() => snap.s.slots[8].tea)
    for (let i = 0; i < 3; i++) {
      await a.waitForTimeout(80)
      await a.evaluate(() => step(0.08))
    }
    await wait(b, () => snap.s.peerPour[0] === null && snap.s.peerPour[1] === 9)
    assert.equal(await b.evaluate(() => snap.s.slots[8].tea), stopped)
    await a.keyboard.up('Space')
    await wait(b, () => snap.s.peerPour.every((i) => i === null))
    const totals = await b.evaluate(() =>
      [0, 1].map((h) => [snap.s.slots[h + 8].tea, snap.s.partner.hands[h].tea]),
    )
    console.log(totals)
    for (const [inCup, inHand] of totals)
      assert.ok(inCup > 0 && Math.abs(inCup + inHand - 220) < 1e-6)
    // Replace the right receiver between pourer frames while Space stays held.
    await b.evaluate(() => {
      const yaw = Math.atan2(0.57, 1.12)
      const pitch = Math.atan2(0.49, Math.hypot(0.57, 1.12))
      onmousemove({
        movementX: -yaw / 0.002,
        movementY: (pitch - 0.43) / 0.002,
      })
      step()
    })
    await a.keyboard.down('Space')
    for (let i = 0; i < 3; i++) {
      await a.waitForTimeout(85)
      await a.evaluate(() => step(0.08))
    }
    await wait(b, () => snap.s.peerPour[1] === 9)
    await b.evaluate(() => click(0))
    await wait(b, () => snap.s.hands[0]?.tea > 0 && !snap.s.slots[9])
    await b.evaluate(() => click(2))
    await wait(
      a,
      () => snap.s.slots[9]?.tea === 0 && snap.s.partner.hands[0]?.tea > 0,
    )
    const before = await a.evaluate(() => snap.s.slots[8].tea)
    await a.evaluate(() => step(0.25))
    await wait(b, () => snap.s.peerPour[0] === 8 && snap.s.peerPour[1] === null)
    await a.keyboard.up('Space')
    await wait(b, () => snap.s.peerPour.every((i) => i === null))
    const swap = await b.evaluate(() => [
      snap.s.slots[8].tea,
      snap.s.slots[9].tea,
      snap.s.hands[0].tea + snap.s.partner.hands[1].tea,
    ])
    console.log('换杯前左杯、换杯后左杯、新右杯、右路合计', before, swap)
    assert.ok(
      swap[0] > before && swap[1] === 0 && Math.abs(swap[2] - 220) < 1e-6,
    )
  } else if (handoff) {
    const deadline = await b.evaluate(() => snap.s.hands[0].until)
    await a.keyboard.press('y')
    await wait(b, () => snap.s.offer?.mine === false)
    await wait(b, () => snap.s.time - snap.s.offer.at > 0.22)
    await b.evaluate(() => step(0.2))
    assert.match(await b.locator('#tips').innerText(), /茶盒 9 袋/)
    await b.screenshot({ path: 'tea-pass.jpg', quality: 94 })
    await b.keyboard.press('y')
    await wait(b, () => window.lastReply?.includes('空手'))
    await b.keyboard.press('u')
    await wait(
      a,
      () => !snap.s.hands[0] && snap.s.partner.hands[1]?.litres === 9,
    )
    await wait(a, () => window.lastReply?.includes('搭档右手接稳了'))
    await b.keyboard.press('y')
    await wait(a, () => snap.s.offer?.mine === false)
    await wait(a, () => snap.s.time - snap.s.offer.at > 0.22)
    await a.evaluate(() => step(0.2))
    await a.screenshot({ path: 'cup-pass.jpg', quality: 94 })
    await a.keyboard.press('u')
    await wait(
      b,
      () => !snap.s.hands[0] && snap.s.partner.hands[1]?.tea === 220,
    )
    await b.evaluate(() => {
      onmousemove({ movementX: Math.PI / 2 / 0.002, movementY: 0 })
      step(0.1)
      point(0.625, 1.43, 0.052)
      click(2)
    })
    await wait(a, () => snap.s.leaves.packets === 5)
    assert.deepEqual(
      await a.evaluate(() => [
        snap.s.hands[1].until,
        snap.s.hands[1].shakes,
        ...snap.s.partner.hands,
      ]),
      [deadline, 4, null, null],
    )
    await b.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: 0 })
      step(0.08)
    })
    await wait(a, () => snap.s.positions[1].yaw > 1)
    await a.keyboard.press('u')
    await wait(b, () => snap.s.offer?.mine === false)
    await b.evaluate(() => {
      window.resting = true
      document.onpointerlockchange()
    })
    await wait(
      a,
      () =>
        !snap.s.offer &&
        snap.peer === '休息' &&
        snap.s.hands[1]?.label?.id === 2,
    )
    await b.evaluate(() => {
      window.resting = false
      document.onpointerlockchange()
      step()
    })
    await wait(a, () => snap.peer === '上工')
    await a.keyboard.press('u')
    await wait(b, () => snap.s.offer?.mine === false)
    await b.keyboard.press('y')
    await wait(b, () => snap.s.hands[0]?.label?.id === 2)
    await b.evaluate(() => {
      onmousemove({ movementX: Math.PI / 2 / 0.002, movementY: 0 })
      step(0.1)
      point(2.34, 1.1)
      click()
    })
    await wait(a, () => snap.s.served === 1)
    assert.equal(await a.evaluate(() => snap.s.ledger.flows.售茶), 900)
    assert.deepEqual(errors, [])
    console.log('递茶盒补满茶架、反向递杯、暂停撤销、再交接出餐收款九元通过')
  } else if (sensorFeed) {
    await b.evaluate(() => {
      point(0.8, 1.06, 1.54 - Math.hypot(0.8, 1.27))
      onmousemove({ movementX: -Math.atan2(0.8, 1.27) / 0.002, movementY: 0 })
      step()
    })
    await a.evaluate(() => {
      point(0, 0.94)
      click()
    })
    await wait(b, () => snap.s.valveRelay && snap.s.slots[1].tea > 100)
    await b.evaluate(() => {
      step()
      click()
    })
    await wait(
      a,
      () => !snap.s.open && !snap.s.slots[1] && !!snap.s.partner.hands[0],
    )
    const ml = await a.evaluate(() => snap.s.partner.hands[0].tea)
    assert.ok(ml > 100 && ml < 300)
    await wait(b, () => !snap.s.reserve.flow)
    await b.evaluate(() => {
      step()
      click()
    })
    for (const client of [a, b]) {
      await wait(client, () => snap.s.valveStop?.ok)
      const end = await client.evaluate(() => snap.s)
      assert.ok(!end.valveRelay && !end.open)
      assert.ok(Math.abs(end.tea - 2800) < 1e-6)
      assert.ok(Math.abs(end.slots[1].tea - 300) < 1e-6)
      assert.equal(end.slots[1].until, 120)
      assert.equal(end.ledger.spilled, 0)
      assert.equal(end.valveStop.seq, 1)
    }
    console.log('搭档取走', ml, 'ml，放回续到 300 ml')
    assert.deepEqual(errors, [])
  } else if (iceLimit) {
    await b.evaluate(() => {
      point(1.1, 2.23, 0.055)
      onkeydown({ code: 'ShiftLeft' })
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(a, () => snap.s.maker?.left === 10)
    await b.evaluate(() => point(2.45, 2.23, 0.055))
    await wait(a, () => snap.s.positions[1].x > 2.3)
    await a.evaluate(() => {
      point(1.1, 2.23, 0.055)
      for (let i = 0; i < 9; i++)
        window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    })
    await wait(b, () => snap.s.maker.left === 1)
    await a.evaluate(() => {
      step()
      click()
    })
    await wait(b, () => snap.s.maker.on)
    await wait(b, () => snap.s.maker.left === 0 && !snap.s.maker.on, 8500)
    for (const page of [a, b]) {
      await wait(page, () => snap.s.ice.bin === 1)
      assert.equal(await page.evaluate(() => snap.s.money), 21.99)
    }
    assert.deepEqual(errors, [])
  } else if (iceSweep) {
    const actions = await b.evaluate(
      ([ice, smart, guard, outside]) => {
        point(outside ? 0.56 : 1.08, 1.06, 0.42)
        const send = wire.send.bind(wire),
          pending = []
        wire.send = (packet) => pending.push(packet)
        if (smart) onkeydown({ code: 'ShiftLeft' })
        onmousedown({ button: ice * 2 })
        if (smart && !guard) onkeyup({ code: 'ShiftLeft' })
        onmousedown({ button: 2 - ice * 2 })
        if (smart && guard) onkeyup({ code: 'ShiftLeft' })
        step()
        point(2.04, 1.06, 0.42)
        onmouseup()
        wire.send = send
        pending.forEach(send)
        return pending
          .map(JSON.parse)
          .filter((m) => Number.isInteger(m.id))
          .map((m) => {
            if (guard && m.expectedTool === '杯盖' && !m.lidPass)
              throw Error('未发送按签扣盖凭据')
            return [m.id, m.expectedTool]
          })
      },
      [
        milkAndIce && process.argv.includes('--milk-first')
          ? 1 - iceHand
          : iceHand,
        icePass,
        process.argv.includes('--guard-lids'),
        process.argv.includes('--outside'),
      ],
    )
    console.log(actions)
    if (milkAndIce) {
      assert.deepEqual(
        actions.filter(([, tool]) => tool === '定量奶壶').map(([i]) => i),
        [10, 11, 12],
      )
      assert.deepEqual(
        actions.filter(([, tool]) => tool === '冰斗').map(([i]) => i),
        [9, 11, 12],
      )
      for (const page of [a, b]) {
        await wait(page, () => snap.s.slots[12].milk && snap.s.slots[12].ice)
        const row = await page.evaluate(() => ({
          cups: snap.s.slots.slice(9, 13).map((c) => [c.milk || 0, !!c.ice]),
          stock: (snap.seat ? snap.s.hands : snap.s.partner.hands)
            .map((c) => [c.tool, c.count])
            .sort(),
        }))
        assert.deepEqual(row.cups, [
          [0, true],
          [130, false],
          [130, true],
          [130, true],
        ])
        assert.deepEqual(
          row.stock,
          [
            ['冰斗', 1],
            ['定量奶壶', 0],
          ].sort(),
        )
      }
      await b.waitForTimeout(620)
      await b.evaluate(() => step())
      await b.screenshot({ path: 'milk-ice-row.jpg', quality: 94 })
      assert.deepEqual(errors, [])
    } else if (icePass) {
      assert.deepEqual(actions, [
        [9, '冰斗'],
        [9, '杯盖'],
        [10, '杯盖'],
        [11, '冰斗'],
        [11, '杯盖'],
        [12, '冰斗'],
        [12, '杯盖'],
      ])
      for (const page of [a, b]) {
        await wait(page, () => snap.s.slots[11].lid)
        if (portions === 4) await wait(page, () => snap.s.slots[12].lid)
        const result = await page.evaluate(() => ({
          row: snap.s.slots.slice(9, 13).map((c) => [!!c.ice, !!c.lid]),
          hands: (snap.seat ? snap.s.hands : snap.s.partner.hands)
            .map((c) => [c.tool, c.count])
            .sort(),
        }))
        assert.deepEqual(result.row, [
          [true, true],
          [false, true],
          [true, true],
          [portions === 4, portions === 4],
        ])
        assert.deepEqual(
          result.hands,
          [
            ['冰斗', portions === 4 ? 1 : 0],
            ['杯盖', portions === 4 ? 1 : 2],
          ].sort(),
        )
      }
      assert.deepEqual(errors, [])
    } else {
      await wait(
        a,
        () => snap.s.partner.hands.find((c) => c?.tool === '冰斗')?.count === 0,
      )
      assert.deepEqual(
        actions,
        [9, 10, 11, 12].flatMap((i) => [
          [i, '冰斗'],
          [i, '杯盖'],
        ]),
      )
      await wait(
        a,
        () =>
          snap.s.slots.slice(9, 13).filter((c) => c?.lid).length ===
          snap.s.slots.slice(9, 13).filter((c) => c?.ice).length,
      )
      const result = await a.evaluate(() => ({
        cups: snap.s.slots.slice(9, 13).map((c) => [!!c.ice, c.lid]),
        left: snap.s.partner.hands.find((c) => c.tool === '杯盖').count,
      }))
      assert.deepEqual(
        result.cups,
        [0, 1, 2, 3].map((i) => [i < portions, i < portions]),
      )
      assert.equal(result.left, 5 - portions)
      if (portions === 2) {
        await wait(b, () => snap.s.slots[10].lid)
        await b.evaluate(() => step())
        if (!iceHand) await b.screenshot({ path: 'ice-short.jpg', quality: 94 })
        await b.evaluate((ice) => {
          point(1.1, 1.386, 0.272)
          click(ice * 2)
        }, iceHand)
        await wait(
          b,
          () => snap.s.hands.find((c) => c?.tool === '冰斗')?.count === 4,
        )
        await b.evaluate((ice) => {
          point(2.04, 1.06, 0.42)
          onmousedown({ button: ice * 2 })
          onmousedown({ button: 2 - ice * 2 })
          step()
          point(1.08, 1.06, 0.42)
          onmouseup()
        }, iceHand)
        await wait(a, () =>
          snap.s.slots.slice(9, 13).every((c) => c.lid && c.ice),
        )
        const final = await a.evaluate(() => [
          snap.s.ice.bin,
          ...['冰斗', '杯盖'].map(
            (t) => snap.s.partner.hands.find((c) => c.tool === t).count,
          ),
        ])
        assert.deepEqual(final, [6, 2, 1])
      }
      assert.deepEqual(errors, [])
    }
  } else if (lids) {
    await b.evaluate(() => {
      point(1.72, 1.36, -0.125)
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(b, () => snap.s.hands[1]?.count === 4)
    await b.evaluate(() => {
      point(2.39, 0.72, 0.643)
      click()
    })
    await wait(b, () => snap.s.hands[0]?.tool === '打包袋')
    const actions = await b.evaluate((lidFirst) => {
      point(2.04, 1.06, 0.42)
      const send = wire.send.bind(wire),
        pending = []
      wire.send = (packet) => pending.push(packet)
      onmousedown({ button: lidFirst ? 2 : 0 })
      onmousedown({ button: lidFirst ? 0 : 2 })
      step()
      for (const x of [1.72, 1.4, 1.08]) point(x, 1.06, 0.42)
      onmouseup()
      wire.send = send
      pending.forEach(send)
      return pending
        .map(JSON.parse)
        .filter((m) => Number.isInteger(m.id))
        .map((m) => [m.id, m.expectedTool])
    }, process.argv.includes('--lid-first'))
    assert.deepEqual(
      actions,
      [12, 11, 10, 9].flatMap((i) => [
        [i, '杯盖'],
        [i, '打包袋'],
      ]),
    )
    await wait(a, () => snap.s.partner.hands[0]?.cups.length === 4)
    assert.equal(await a.evaluate(() => snap.s.partner.hands[1]), null)
    // Delivery is bound to the contents visible to the sender. The observer
    // may see four cups before the sender has received its own bag update.
    await wait(b, () => snap.s.hands[0]?.cups.length === 4)
    await b.evaluate(() => {
      point(2.34, 1.1)
      click()
    })
    await wait(a, () => snap.s.served === 4)
    assert.deepEqual(errors, [])
  } else if (pairedLabels) {
    const sent = await b.evaluate(() => {
      const ids = []
      const send = wire.send.bind(wire)
      wire.send = packet => {
        if (JSON.parse(packet).id) ids.push(JSON.parse(packet).id)
        send(packet)
      }
      point(-2.7, 1.814, .56)
      step(.2)
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
      wire.send = send
      return ids
    })
    assert.deepEqual(sent, ['双贴选签1/1'])
    for (const p of [a,b]) {
      await wait(p, () => (snap.seat ? snap.s.hands : snap.s.partner.hands)
        .every((c,h) => c?.label?.n === h+1), 9000)
      assert.deepEqual(await p.evaluate(() => snap.s.printer.roll.map(l => l.n)), [3,4,5])
      assert.ok(await p.evaluate(() => window.rollEdits > 0))
    }
  } else if (pairedDose) {
    const sent = await b.evaluate(() => {
      const sent = []
      const send = wire.send.bind(wire)
      wire.send = packet => {
        if (JSON.parse(packet).id) sent.push(JSON.parse(packet).id)
        send(packet)
      }
      const space = () => {
        onkeydown({code:'Space'})
        onkeyup({code:'Space'})
      }
      point(.86,1.48,.1)
      onmousemove({movementX:Math.PI/.002,movementY:0})
      step(.1)
      space()
      onmousemove({movementX:Math.atan2(.65,1.6)/.002,
        movementY:(Math.atan2(-.31, Math.hypot(.65,1.6))-Math.atan2(.09,1.44))/.002})
      step(.07)
      space()
      space()
      wire.send = send
      return sent
    })
    console.log(sent)
    assert.deepEqual(sent,['双杯量奶','双杯读糖','双杯读糖'])
    for(const p of [a,b]) {
      await wait(p,()=> (snap.seat ? snap.s.hands : snap.s.partner.hands).every((c,h)=>c?.milk===130 && c.sugar===h+1 && !c.dose),9000)
      assert.deepEqual(await p.evaluate(()=>[snap.s.kitchen.milk,snap.s.syrup.left,snap.s.ledger.flows.糖浆]),[520,17,-30])
    }
  } else if (counterDose) {
    await a.evaluate(() => {
      point(-0.32, 1.28, 0.15)
      onmousemove({ movementX: (Math.PI - 0.86) / 0.002, movementY: 0 })
      step(0.1)
    })
    await b.evaluate(() => {
      point(0.86, 1.28, 0.15)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.1)
      click()
      click(2)
    })
    await wait(a, () => snap.s.partner.hands.every((c) => c.dose))
    const times = await a.evaluate(() => {
      step(0.01)
      return snap.s.partner.hands.map((c) => c.dose.start)
    })
    assert.ok(times[1] - times[0] >= 0.559)
    await wait(
      a,
      () =>
        snap.s.time >= snap.s.partner.hands[0].dose?.start + 0.15 ||
        !!snap.s.partner.hands[0].milk,
    )
    await a.evaluate(() => step(0.02))
    await a.screenshot({ path: 'counter-peer.jpg' })
    for (const p of [a, b]) {
      await wait(p, () =>
        (snap.seat ? snap.s.hands : snap.s.partner.hands).every(
          (c) => c.milk === 130 && !c.dose,
        ),
      )
      assert.equal(await p.evaluate(() => snap.s.kitchen.milk), 520)
    }
    // Replay a long network step behind the partner's body, across
    // the two active reaches. The host must stop it even without prediction.
    await a.evaluate(() => {
      window.cross = (x, poseSequence) =>
        wire.send(JSON.stringify({
          active: true, pos: { x, z: 2.48, yaw: 0 }, poseSequence,
        }))
      cross(-0.32, 100000)
    })
    await wait(a, () => snap.s.positions[0].z === 2.48)
    await b.evaluate(() => {
      click()
      click(2)
    })
    await wait(a, () => snap.s.partner.hands.every((c) => c.dose))
    await a.evaluate(() => cross(1.7, 100001))
    await wait(a, () => snap.s.positions[0].x > 0)
    const stop = await a.evaluate(() => snap.s.positions[0])
    assert.ok(Math.abs(stop.x - 0.54) < 1e-6, JSON.stringify(stop))
    for (const p of [a, b]) {
      await wait(p, () =>
        (snap.seat ? snap.s.hands : snap.s.partner.hands).every(
          (c) => c.milk === 260 && !c.dose,
        ),
      )
      assert.equal(await p.evaluate(() => snap.s.kitchen.milk), 260)
    }
    await a.evaluate(() => cross(1.7, 100002))
    await wait(a, () => snap.s.positions[0].x === 1.7)
    console.log('搭档接奶时停在', stop, '收手后通过')
    assert.deepEqual(errors, [])
  } else if (lemonRow) {
    await listenForStrikes(a, b)
    await a.evaluate(() => {
      const send = wire.send.bind(wire)
      window.sent = []
      wire.send = (packet) => {
        const data = JSON.parse(packet)
        if (data.fruitOnly) sent.push([data.id, data.rodEdge])
        setTimeout(() => send(packet), 320)
      }
    })
    for (const edge of [false, true]) {
      await a.evaluate((edge) => {
        const dir = edge ? -1 : 1
        point(-0.36 * dir, 1.06)
        if (edge) {
          onkeydown({ code: 'KeyQ' })
          onkeyup({ code: 'KeyQ' })
        }
        onkeydown({ code: 'ShiftLeft' })
        onmousedown({ button: 0 })
        onkeyup({ code: 'ShiftLeft' })
        if (!edge) onmousedown({ button: 2 })
        point(0.36 * dir, 1.06)
        if (!edge) onmouseup({ button: 2 })
        point(0, 1.06)
      }, edge)
      for (let i = 0; i < 14; i++) {
        await a.waitForTimeout(100)
        await a.evaluate(() => step(0.1))
        await b.evaluate(() => step(0.1))
      }
      await a.evaluate(() => onmouseup({ button: 0 }))
      console.log('落点', await a.evaluate(() => sent))
      if (edge)
        assert.deepEqual(
          await a.evaluate(() => sent.map((p) => p[0])),
          [0, 0, 1, 1, 2, 2, 2, 2, 1, 1, 0, 0],
        )
      await wait(a, () => snap.s.slots.slice(0, 3).every((c) => c.juice === 2))
    }
    for (const p of [a, b]) {
      await wait(p, () => snap.s.strikeCue?.seq === 12)
      const r = await p.evaluate(() => ({
        cups: snap.s.slots
          .slice(0, 3)
          .map((c) => [c.label.n, c.juice, c.zest, c.label.drink]),
        bass,
        rimNotes,
      }))
      assert.deepEqual(r.cups, [
        [1, 2, 2, 'lemon'],
        [2, 2, 2, 'lemon'],
        [3, 2, 2, 'lemon'],
      ])
      assert.deepEqual(
        r.bass,
        [163, 151, 163, 151, 163, 151, 139, 127, 139, 127, 139, 127],
      )
      assert.equal(r.rimNotes, 6)
    }
    assert.deepEqual(errors, [])
  } else if (latency) {
    await listenForStrikes(a, b)
    await a.evaluate(() => {
      const send = wire.send.bind(wire)
      window.sent = []
      wire.send = (packet) => {
        if (JSON.parse(packet).fruitOnly) sent.push(JSON.parse(packet).id)
        setTimeout(() => send(packet), 320)
      }
      point(-0.36, 1.06)
      onkeydown({ code: 'ShiftLeft' })
      onmousedown({ button: 0 })
      onkeyup({ code: 'ShiftLeft' })
      onmousedown({ button: 2 })
      point(0.36, 1.06)
      onmouseup({ button: 2 })
      point(0, 1.06)
    })
    // Run frames with real gaps so an old strike can be acknowledged during
    // the next. The server clock continues while the browser is waiting.
    for (let i = 0; i < 26; i++) {
      await a.waitForTimeout(100)
      await a.evaluate(() => step(0.1))
      await b.evaluate(() => step(0.1))
    }
    await a.evaluate(() => onmouseup({ button: 0 }))
    for (const p of [a, b]) {
      await wait(p, () => snap.s.strikeCue?.seq === 12)
      assert.equal(await p.evaluate(() => snap.s.strikeCue.pad), 2)
      const result = await p.evaluate(() => [
        snap.s.slots.slice(0, 3).map((c) => [c.hits, c.label.n]),
        bass,
      ])
      assert.deepEqual(result[0], [
        [4, 1],
        [4, 2],
        [4, 3],
      ])
      assert.deepEqual(result[1], Array(3).fill([163, 151, 139, 127]).flat())
    }
    assert.deepEqual(
      await a.evaluate(() => sent),
      [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2],
    )
    console.log('延迟 320 ms · 两席均收到十二锤和三张签')
    assert.deepEqual(errors, [])
  } else if (row) {
    const packets = await a.evaluate(() => {
      const send = wire.send.bind(wire)
      window.held = []
      wire.send = (packet) => {
        if (JSON.parse(packet).fruitOnly) held.push(packet)
        else send(packet)
      }
      window.release = () => held.forEach(send)
      point(-0.36, 1.06)
      onkeydown({ code: 'ShiftLeft' })
      onmousedown({ button: 0 })
      onkeyup({ code: 'ShiftLeft' })
      onmousedown({ button: 2 })
      point(0.36, 1.06)
      onmouseup({ button: 2 })
      point(0, 1.06)
      step(2.65)
      onmouseup({ button: 0 })
      return held.map((p) => JSON.parse(p).id)
    })
    console.log('连捣发送', packets)
    await wait(b, () => snap.s.slots.slice(0, 3).every((c) => c.label))
    assert.deepEqual(packets, [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2])
    await b.evaluate(() => {
      window.turn = Math.atan2(0.76, 1.27)
      point(1.12, 1.06, 1.54 - Math.hypot(0.76, 1.27))
      onmousemove({ movementX: -turn / 0.002, movementY: 0 })
      step()
      click()
    })
    await wait(a, () => !snap.s.slots[2])
    await wait(b, () => !snap.s.slots[2])
    await b.evaluate(() => {
      point(1.12, 0.96, 1.54 - Math.hypot(0.76, 1.27))
      click(2)
    })
    await wait(a, () => snap.s.slots[2]?.until === 150)
    await b.evaluate(() => {
      point(1.12, 1.41, 1.54 - Math.hypot(1.12, 1.23))
      onmousemove({
        movementX: (turn - Math.atan2(1.12, 1.23)) / 0.002,
        movementY: 0,
      })
      step()
      click()
    })
    await wait(a, () => snap.s.slots[1].tea > 0)
    await b.evaluate(() => click())
    await wait(a, () => !snap.s.open)
    await a.evaluate(() => release())
    await wait(a, () => window.lastReply?.includes('杯位变了'))
    for (const p of [a, b]) {
      await wait(p, () => snap.s.slots[0].hits === 4)
      const state = await p.evaluate(() => snap.s)
      assert.deepEqual(
        state.slots.slice(0, 3).map((c) => c.hits),
        [4, 0, 0],
      )
      assert.equal(state.strikeCue.seq, 4)
      assert.ok(state.slots[1].tea > 0)
      assert.deepEqual(
        [
          state.slots[0],
          state.slots[1],
          p === a ? state.partner.hands[0] : state.hands[0],
        ].map((c) => c.label.n),
        [1, 2, 3],
      )
    }
    assert.deepEqual(errors, [])
  } else if (pounding) {
    await listenForStrikes(a, b)
    await a.evaluate(() => {
      point(0, 1.06)
      onmousedown({ button: 0 })
      // Deliberately run ahead of all server acknowledgements.
      step(1.45)
      onmouseup()
    })
    await wait(a, () => window.lastReply === '连捣已停')
    for (const p of [a, b]) {
      await wait(p, () => snap.s.slots[1].hits === 4)
      assert.deepEqual(await p.evaluate(() => bass), [163, 151, 139, 127])
      assert.equal(await p.evaluate(() => snap.s.strikeCue.seq), 4)
    }
    assert.deepEqual(errors, [])
  } else if (sealed) await sealedRelay(a, b)
  else if (pockets) {
    const delayed = await a.evaluate((red) => {
      const dz = red ? 1.173 : 1.577,
        dx = red ? 0.92 : 0.806
      point(2.55, red ? 1.002 : 1.2725, 1.54 - Math.hypot(dx, dz))
      onmousemove({ movementX: Math.atan2(dx, dz) / 0.002, movementY: 0 })
      step(0.05)
      const send = wire.send.bind(wire)
      let held
      wire.send = (packet) => {
        held = packet
      }
      onkeydown({ code: 'KeyQ' })
      onkeyup({ code: 'KeyQ' })
      wire.send = send
      window.releaseCup = () => send(held)
      return held && JSON.parse(held).id
    }, redPocket)
    assert.equal(delayed, '抽甲位0')
    await b.evaluate((red) => {
      point(3.356, red ? 1.002 : 1.2725, red ? 0.367 : -0.037)
      step(0.05)
      onkeydown({ code: 'KeyE' })
      onkeyup({ code: 'KeyE' })
    }, redPocket)
    await wait(a, () => snap.s.partner.hands[1]?.label?.n === 1)
    await a.evaluate(() => releaseCup())
    await wait(a, () => window.lastReply?.includes('袋内杯子变了'))
    await b.evaluate(() => {
      point(3.584, 1.2725, -0.037)
      step(0.05)
      onkeydown({ code: 'KeyQ' })
      onkeyup({ code: 'KeyQ' })
    })
    await wait(a, () => snap.s.partner.hands[0]?.label?.n === 2)
    assert.deepEqual(
      await a.evaluate(() => [snap.s.bays.甲位.cups.length, ...snap.s.hands]),
      [0, null, null],
    )
    assert.deepEqual(errors, [])
    console.log('两席同时瞄准同一杯，迟到请求被拒，第二格仍可抽取')
  } else if (pearls) {
    const late =
      layerRace ||
      process.argv.includes('--late-swap') ||
      (signedPearls && process.argv.includes('--swap'))
    const swap = late || process.argv.includes('--swap')
    for (const p of [a, b])
      await p.evaluate(() => {
        window.beadSounds = []
        const set = AudioParam.prototype.setValueAtTime
        AudioParam.prototype.setValueAtTime = function (hz, t) {
          if ([410, 497, 584, 198, 166, 134].includes(hz))
            window.beadSounds.push(hz)
          return set.call(this, hz, t)
        }
      })
    const airMiss = process.argv.includes('--air-miss')
    const exchange = airMiss || process.argv.includes('--air-swap')
    if (exchange)
      await b.evaluate((miss) => {
        let stage = 0
        wire.addEventListener('message', () => {
          const s = snap.s
          if (
            !stage &&
            s.partner.hands.some((i) => i?.drop?.air && i.drop.pad === 8)
          ) {
            stage++
            wire.send(JSON.stringify({ id: 8, h: 0, revision: s.revisions[8] }))
          } else if (stage === 1 && !miss && !s.slots[8]) {
            stage++
            wire.send(JSON.stringify({ id: 8, h: 1, revision: s.revisions[8] }))
          }
        })
      }, airMiss)
    const burst = await a.evaluate((signed) => {
      point(0.76, 1.06, 0.42)
      const send = wire.send.bind(wire),
        held = []
      wire.send = (packet) => held.push(packet)
      if (signed) onkeydown({ code: 'ShiftLeft' })
      onmousedown({ button: 0 })
      point(1.4, 1.06, 0.42)
      step(0.5)
      wire.send = send
      held.forEach(send)
      return held.map((x) => JSON.parse(x).id).filter(Number.isInteger)
    }, signedPearls)
    console.log('首批送达杯位', burst)
    if (late || signedPearls) {
      // Let the periodic position update reach the host before holding traffic.
      await wait(b, () => snap.s.positions[0].x > 1.38)
      await a.evaluate(() => {
        const send = wire.send.bind(wire)
        const packets = []
        wire.send = (packet) => packets.push(packet)
        window.releaseBatch = () => {
          wire.send = send
          packets.forEach(send)
        }
        window.middleSent = () => packets.some((p) => JSON.parse(p).id === 9)
      })
      await a.waitForFunction(
        () => {
          step(0.075)
          return middleSent()
        },
        null,
        { polling: 75, timeout: 4500 },
      )
    }
    if (swap || signedPearls) {
      await wait(b, () => snap.s.positions[0].x > 1.38)
      await b.evaluate(() => {
        point(0.6, 1.06, 0.32)
        onmousemove({
          movementX: Math.atan2(0.48, 1.12) / 0.002,
          movementY: 0,
        })
        step()
      })
      if (!swap) {
        await a.evaluate(() => releaseBatch())
        await wait(b, () => {
          step(0.05)
          const tips = document.querySelector('#tips')
          if (!tips.innerText.includes('搭档正在落珠')) return false
          // Look at the left neighbour while the same snapshot is active.
          const dx = (Math.atan2(0.16, 1.12) - Math.atan2(0.48, 1.12)) / 0.002
          onmousemove({ movementX: dx, movementY: 0 })
          step()
          window.neighbourTip = tips.innerText
          onmousemove({ movementX: -dx, movementY: 0 })
          step()
          return true
        })
        const adjacent = await b.evaluate(() => window.neighbourTip)
        assert.match(adjacent, /搭档正在落珠/)
        assert.doesNotMatch(adjacent, /取黄、青/)
        assert.doesNotMatch(await b.locator('#tips').innerText(), /取黄、青/)
        await b.screenshot({ path: 'peer-pearl-drop.jpg', quality: 94 })
      } else if (layerRace) {
        const prompt = await b.locator('#tips').innerText()
        assert.match(prompt, /再加一勺/)
        assert.doesNotMatch(prompt, /左手分茶/)
        await b.screenshot({ path: 'peer-pearl-gap.jpg', quality: 94 })
        await b.evaluate(() => onkeydown({ code: 'KeyQ' }))
        await wait(b, () => {
          step(0.075)
          return snap.s.slots[9].topTea > 10
        })
        await b.evaluate(() => onkeyup({ code: 'KeyQ' }))
      } else {
        await b.evaluate(() => click())
        await wait(b, () => !snap.s.slots[9])
        await b.evaluate(() => click(2))
        await wait(b, () => !!snap.s.slots[9])
      }
      if (late) {
        await a.evaluate(() => releaseBatch())
        await wait(a, () => snap.s.scoopAck === 2)
        assert.equal(await a.evaluate(() => snap.s.kitchen.tray.left), 2)
      }
    }
    await a.waitForFunction(
      () => {
        step(0.075)
        return !!snap.s.slots[10]?.pearls
      },
      null,
      { polling: 75, timeout: 6500 },
    )
    await a.evaluate(() => onmouseup({ button: 0 }))
    await wait(b, () => !!snap.s.slots[10]?.pearls)
    for (const p of [a, b]) {
      const counts = await p.evaluate(() => [
        ...snap.s.slots.slice(8, 11).map((c) => c?.pearls || 0),
        snap.s.kitchen.tray.left,
      ])
      console.log(counts)
      if (exchange)
        assert.deepEqual(
          await p.evaluate(() => [
            snap.s.pearlCue.seq,
            snap.s.clean.pearls?.[8] || 0,
            snap.s.ledger.wastePearls || 0,
            !!snap.s.slots[8],
          ]),
          [3, +airMiss, +airMiss, !airMiss],
        )
      assert.deepEqual(
        counts,
        airMiss
          ? [0, 1, 1, 0]
          : signedPearls
            ? swap
              ? [0, 1, 1, 1]
              : [0, 2, 1, 0]
            : swap
              ? [1, 0, 1, 1]
              : [1, 1, 1, 0],
      )
    }
    const sounds = await Promise.all(
      [a, b].map((p) =>
        p.evaluate(() => {
          step(0.1)
          return window.beadSounds
        }),
      ),
    )
    console.log('落珠声', sounds)
    for (const heard of sounds)
      assert.deepEqual(
        heard,
        airMiss
          ? [198, 166, 134, 410, 497, 584, 410, 497, 584]
          : Array(swap ? 2 : 3)
              .fill([410, 497, 584])
              .flat(),
      )
    if (exchange)
      assert.equal(
        await b.evaluate(() => !!snap.s.hands[0] && !snap.s.hands[0].pearls),
        true,
      )
    assert.deepEqual(burst, signedPearls ? [9] : [8])
    assert.deepEqual(errors, [])
  } else if (chop) {
    await b.evaluate(() => {
      point(-3, 1.1)
      onmousedown({ button: 2 })
    })
    await wait(a, () => snap.s.prep.board?.cuts === 1)
    await b
      .waitForFunction(
        () => {
          step(0.06)
          return snap.s.prep.finished === 1
        },
        null,
        { polling: 60, timeout: 6500 },
      )
      .catch(async (e) => {
        console.log(await b.evaluate(() => [snap.s.prep, window.lastReply]))
        throw e
      })
    await b.evaluate(() => onmouseup({ button: 2 }))
    await wait(a, () => snap.s.melon === 5)
    for (const p of [a, b]) {
      const state = await p.evaluate(() => snap.s)
      assert.equal(state.prep.rinds, 1)
      assert.equal(state.prep.stroke.seat, 1)
      assert.equal(state.prep.stroke.hand, 1)
      assert.equal(state.fruitDates.length, 5)
    }
    assert.deepEqual(errors, [])
    console.log('搭档右键连续切配，双端五份瓜一份皮')
  } else if (velvet) {
    await b.evaluate(() => {
      point(2.85, 1.43, -0.11)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step()
      click()
    })
    if (pearlVelvet) {
      await wait(a, () => snap.s.blender.mix?.tea === 130)
      await a.evaluate(() => {
        point(1.62, 1.07, 0.216)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step()
        click(2)
        onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
        step()
      })
      await wait(b, () => snap.s.partner.hands[1]?.pearls === 1)
      assert.equal(await b.evaluate(() => snap.s.kitchen.pot.left), 5)
    } else await wait(a, () => snap.s.blender.mix?.tea === 150)
    await wait(b, () => !snap.s.blender.flow)
    assert.equal(teaDemandMl(await b.evaluate(() => snap.s)), 0)
    await b.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(3.8, 1.33)
    })
    if (stand) {
      await wait(a, () => snap.s.positions[1].x > 3.65)
      await a.evaluate(() => {
        point(2.85, 0.918, 0.34)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step()
        click(2)
      })
      await wait(b, () => snap.s.blender.cup?.pearls === 1)
      await a.evaluate(() => step(0.25))
      await wait(b, () => snap.s.blender.cup?.blended)
      await wait(a, () => snap.s.blender.cup?.blended)
      assert.equal(teaDemandMl(await a.evaluate(() => snap.s)), 0)
      await a.evaluate(() => {
        step(0.25)
        point(2.85, 1.07, 0.34)
        click(2)
      })
      await wait(b, () => snap.s.partner.hands[1]?.blended)
    } else {
      await wait(a, () => snap.s.blender.mix?.blended)
      await a.evaluate(() => {
        point(2.85, 1.43, -0.11)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step()
        click(2)
      })
      await wait(b, () => snap.s.blender.flow?.out)
      await wait(b, () => snap.s.blender.dirty)
    }
    await a.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(1.72, 1.1)
      click(2)
      point(2.34, 1.1)
      click(2)
    })
    await wait(b, () => snap.s.served === 1)
    await b.evaluate(() => {
      point(2.95, 1.43, -0.11)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step()
      click(2)
    })
    await wait(a, () => snap.s.blender.dirty === false)
    assert.deepEqual(errors, [])
    if (pearlVelvet) {
      assert.equal(await a.evaluate(() => snap.s.ledger.flows.售茶), 1400)
      assert.equal(await b.evaluate(() => snap.s.kitchen.pot.left), 5)
    }
    console.log('搭档倒料，主机持签杯接回交付，搭档冲洗')
  } else if (pickRoster) {
    const choose = (p, x, y) => p.evaluate(([x,y]) => {
      point(x,y,0.607)
      dispatchEvent(new WheelEvent('wheel',{deltaY:100}))
      step()
      return document.querySelector('#tips').innerText
    }, [x,y])
    const [back, front] = await Promise.all([
      choose(a,-4.01,0.749), choose(b,1.4,0.69),
    ])
    assert.match(back,/第 6 天分工.*收瓜/)
    assert.match(front,/第 6 天分工.*提前备冰/)
    await Promise.all([a,b].map(p=>p.evaluate(()=>click(2))))
    for(const p of [a,b]){
      await wait(p,()=>snap.s.staff?.hiredFrom===6 && snap.s.prepper?.hiredFrom===6)
      const world=await p.evaluate(()=>snap.s)
      assert.equal(world.ledger.flows.工资,-4800)
      assert.ok(world.staff.forecastIce && world.prepper.receive)
      assert.ok(!world.staff.bagging && !world.prepper.teaDuty)
    }
    assert.deepEqual(errors, [])
  } else if (crew) {
    for (const p of [a,b]) await p.evaluate(()=>{
      const send = wire.send.bind(wire)
      window.rosterPackets = {}
      wire.send = raw => {
        const {id} = JSON.parse(raw)
        if (['请店员','请备料员','店员清皮'].includes(id))
          rosterPackets[id] = raw
        send(raw)
      }
    })
    async function replay(p,id) {
      await p.evaluate(key=>{
        window.lastReply = ''
        wire.send(rosterPackets[key])
      },id)
      await wait(p,()=>window.lastReply?.includes('状态已变'))
    }
    await Promise.all([
      a.evaluate(() => {
        point(-4.01, 0.749, 0.607)
        click()
      }),
      b.evaluate(() => {
        point(1.4, 0.69, 0.607)
        click()
      }),
    ])
    await wait(a, () => snap.s.staff && snap.s.prepper)
    await wait(b, () => snap.s.prepper?.task === '借过一下！')
    await Promise.all([replay(a,'请备料员'),replay(b,'请店员')])
    await a.evaluate(() => {
      point(-2.91, 0.23, 0.626)
      click()
    })
    await wait(b, () => snap.s.prepper.autoClean)
    await replay(a,'店员清皮')
    for (const p of [a,b]) assert.ok(await p.evaluate(()=>
      snap.s.staff.active && snap.s.prepper.active && snap.s.prepper.autoClean))
    await a.evaluate(() => point(-0.8, 1.1))
    // Give the worker carrying cup 8 the front lane. Strafing through
    // him can pin both bodies at the shaker instead of clearing his route.
    await b.evaluate(() => {
      onkeydown({ code: 'KeyS' })
      step(0.8 / 2.25)
      onkeyup({ code: 'KeyS' })
      point(0.1, 1.1)
    })
    await wait(b, () => snap.s.positions[1].z > 2 && snap.s.positions[1].x < 0.4)
    await wait(b, () => snap.s.prep.sink != null)
    await wait(a, () => snap.s.staff.served === 1)
    await wait(b, () => snap.s.prepper.fruitLoaded === 1)
    for (const client of [a, b]) {
      await wait(client, () => snap.s.melon === 5)
      await wait(client, () => snap.s.prepper.trashBags === 1, 14000)
      await wait(client, () => !snap.s.prepper.dirty[0])
      const s = await client.evaluate(() => snap.s)
      assert.equal(s.ledger.trash.peels, 4)
      assert.equal(s.ledger.flows.工资, -4800)
      assert.equal(s.supply.stock, 1)
      assert.equal(s.staff.served, 1)
      assert.equal(s.prepper.fruitLoaded, 1)
    }
    assert.deepEqual(errors, [])
    console.log(
      '两席分别雇人，阿满交一杯，小禾切一颗后送厨余洗手，工资合计 48 元',
    )
  } else if (runner) {
    await a.evaluate(() => {
      point(-2.4, 0.728, 0.616)
      click()
    })
    await wait(b, () => snap.s.staff.fruitRunner)
    await wait(a, () => snap.s.staff.task === '借过一下！')
    await a.evaluate(() => point(-1.4, 1.1))
    await wait(b, () => snap.s.staff.task === '端瓜')
    await wait(a, () => snap.s.staff.x < 0)
    await wait(b, () => snap.s.staff.hands[0]?.catchTray)
    await b.evaluate(() => {
      point(2.27, 1.12)
      onkeydown({ code: 'KeyS' })
      step(0.7 / 2.25)
      onkeyup({ code: 'KeyS' })
      step()
    })
    await wait(
      a,
      () =>
        snap.s.staff.task === '借过一下！' && snap.s.staff.target === '加瓜',
    )
    for (const client of [a, b]) {
      const state = await client.evaluate(() => snap.s)
      assert.equal(state.melon, 0)
      assert.equal(state.staff.hands[0].count, 5)
      assert.deepEqual(state.prep.catchDates, [])
    }
    await b.evaluate(() => point(3.5, 1.12))
    await wait(a, () => snap.s.melon === 5)
    await wait(b, () => !snap.s.staff.hands[0] && snap.s.staff.fruitMoved === 5)
    await wait(a, () => !snap.s.staff.hands[0] && snap.s.staff.fruitMoved === 5)
    assert.deepEqual(
      await a.evaluate(() => snap.s.fruitDates),
      await b.evaluate(() => snap.s.fruitDates),
    )
    assert.deepEqual(errors, [])
    console.log('两席先后挡住接瓜盒和后台，让路后送达五份，归盒一次')
  } else if (dockLeave) {
    await a.evaluate(()=>{
      point(-3.82,1.02,0.1)
      onmousemove({movementY:0,movementX:Math.PI/.002})
      step(.05)
      click()
    })
    await wait(a,()=>window.lastReply?.includes('搭档挡住瓜箱'))
    await b.close()
    await wait(a,()=>snap.peer==='离线')
    await a.evaluate(()=>click())
    await wait(a,()=>snap.s.hands[0]?.tool==='瓜箱')
    const back=await page(1)
    await wait(a,()=>snap.peer==='上工')
    const state=await a.evaluate(()=>snap.s)
    assert.equal(state.supply.eta,null)
    assert.ok(state.partner.hands.every(c=>!c))
    const [carrier, returned] = state.positions
    assert.ok(footprint(carrier,'crate').every(p=>Math.hypot(p.x-returned.x,p.z-returned.z)>=clearance))
    assert.ok(Math.hypot(returned.x+3.82,returned.z-2.13)<=.55)
    await a.evaluate(()=>click())
    await wait(back,()=>snap.s.supply.eta===0 && !snap.s.partner.hands.some(Boolean))
    assert.equal(await back.evaluate(()=>snap.s.supply.crates),1)
    console.log('搭档离线抬箱，重连避让后归还一箱',state.positions)
    await back.close()
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('--crate')) {
    await a.evaluate(() => {
      point(-3.82, 1.02, 0.1)
      onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
      step(0.05)
      click()
    })
    await wait(b, () => snap.s.partner.hands[0]?.tool === '瓜箱')
    await wait(a, () => snap.s.hands[0]?.tool === '瓜箱')
    await b.evaluate(() => point(-2.92, 1.15, 0))
    await wait(a, () => snap.s.positions[1].x < -2.9)
    await a.evaluate(() => {
      onmousemove({ movementY: 0, movementX: -Math.PI / 0.002 })
      step(0.1)
    })
    await wait(b, () => snap.s.positions[0].yaw > -3.13)
    const stopped = await b.evaluate(() => snap.s.positions[0].yaw)
    assert.ok(stopped < -Math.PI / 2)
    await a.screenshot({ path: 'crate-turn.jpg', quality: 94 })
    await b.evaluate(() => point(-1.6, 1.15, 0))
    await wait(a, () => snap.s.positions[1].x > -1.7)
    await a.evaluate((yaw) => {
      onmousemove({ movementY: 0, movementX: yaw / 0.002 })
      step(0.1)
    }, stopped)
    console.log('搭档让路前停在', stopped, '弧度')
    await b.evaluate(() => {
      front()
      point(-1.6, 1.15, 0)
      onmousemove({ movementX: -1.7 / 0.002, movementY: 0 })
      step(0.1)
    })
    await wait(b, () => Math.abs(snap.s.positions[0].yaw) < 0.01)
    await b.evaluate(() => step(0.1))
    await a.evaluate(() => step(0.1))
    await b.screenshot({ path: 'partner-crate.jpg', quality: 94 })
    await a.screenshot({ path: 'carrying-crate.jpg', quality: 94 })
    await a.evaluate(() => {
      point(-4.03, 1.06, 0.37)
      click()
    })
    await wait(
      b,
      () => snap.s.supply.stock === 2 && !snap.s.partner.hands.some(Boolean),
    )
    assert.deepEqual(errors, [])
  } else if (paired) {
    await a.evaluate(() => {
      point(-2.04, 1.06, 0.42)
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
      step()
    })
    await wait(b, () => snap.s.partner.hands[1]?.tea === 304)
    await wait(a, () => window.moves?.length === 1)
    assert.deepEqual(
      await a.evaluate(() => window.moves[0].map((m) => m.id)),
      [3, 4],
    )
    await a.evaluate(() => {
      step(0.25)
      point(-1.08, 0.94, 0.42)
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
      step()
    })
    await wait(b, () => snap.s.slots[7]?.tea === 304)
    const row = await b.evaluate(() =>
      snap.s.slots.slice(3, 8).map((c) => c?.tea ?? null),
    )
    assert.deepEqual(row, [null, null, null, 303, 304])
    assert.deepEqual(errors, [])
  } else if (shortPour) {
    await a.evaluate(() => {
      // Replay with the wrong source then the wrong receiver before a valid pour.
      const [sourceGrip, receiverGrip] = snap.s.gripIds
      if (!sourceGrip || !receiverGrip || sourceGrip === receiverGrip)
        throw Error('双手没有独立杯号')
      for (const stale of [{ sourceGrip: 0 }, { receiverGrip: 0 }])
        wire.send(JSON.stringify({
          id: '分茶手中', h: 0, contact: 0.04,
          sourceGrip, receiverGrip, ...stale,
        }))
      onkeydown({ code: 'KeyZ' })
      step(0.02)
      onkeydown({ code: 'ShiftLeft' })
      step(0.04)
      onkeyup({ code: 'KeyZ' })
      onkeyup({ code: 'ShiftLeft' })
    })
    await wait(
      b,
      () => snap.s.partner.hands[1].tea > 0 && snap.s.peerPour?.[0] === null,
    )
    const hands = await b.evaluate(() => snap.s.partner.hands)
    console.log(
      '20 ms 全流 + 40 ms 细流',
      hands.map((c) => c.tea),
    )
    assert.ok(Math.abs(hands[1].tea - 5.6) < 1e-6)
    assert.ok(Math.abs(hands[0].tea + hands[1].tea - 400) < 1e-9)
    assert.deepEqual(errors, [])
  } else if (handPour) {
    await b.evaluate(() => {
      point(0.65, 1.26)
      onmousemove({ movementX: -Math.PI / 4 / 0.002, movementY: 0 })
      step()
    })
    await a.evaluate(() => {
      onkeydown({ code: 'KeyZ' })
      step(0.1)
    })
    await wait(b, () => snap.s.peerPour?.[0] === '手中')
    const pair = await b.evaluate(() => {
      step()
      return snap.s.partner.hands
    })
    assert.ok(pair[1].tea > 0)
    assert.equal(pair[0].tea + pair[1].tea, 400)
    await b.screenshot({ path: 'hand-peer.jpg', quality: 92 })
    await a.evaluate(() => {
      onkeyup({ code: 'KeyZ' })
      step(0.25)
    })
    await wait(b, () => snap.s.peerPour?.[0] === null)
    assert.deepEqual(errors, [])
  } else if (mixing) {
    await a.evaluate(traceShakePans)
    await b.evaluate(() => step())
    await a.evaluate(() => onkeydown({ code: 'KeyQ' }))
    for (let n = 1; n <= 4; n++) {
      await a.evaluate(() => step(0.03))
      await b.waitForFunction((n) => snap.s.partner.hands[0].shakes === n, n, {
        polling: 40,
        timeout: 3000,
      })
      await a.waitForFunction(
        (n) =>
          snap.s.hands[0].shakes === n &&
          snap.s.time - snap.s.hands[0].shakenAt >= 0.23,
        n,
        { polling: 40, timeout: 3000 },
      )
      await wait(
        b,
        () => snap.s.time - snap.s.partner.hands[0].shakenAt >= 0.23,
      )
      await b.evaluate(() => step(0.05))
      if (n === 2) await b.screenshot({ path: 'peer-mixing.jpg', quality: 93 })
    }
    await a.evaluate(() => onkeyup({ code: 'KeyQ' }))
    await wait(b, () => snap.s.time - snap.s.partner.hands[0].shakenAt >= 0.24)
    await b.evaluate(() => step(0.05))
    await b.screenshot({ path: 'peer-snow.jpg', quality: 93 })
    const pans = await a.evaluate(() => window.shakePans)
    assert.equal(pans.length, 4)
    assert.ok(pans.every((pan) => pan < 0))
    const hands = await b.evaluate(() => snap.s.partner.hands)
    assert.deepEqual(hands, await a.evaluate(() => snap.s.hands))
    assert.deepEqual(
      hands.map((c) => c.topTea),
      [0, 220],
    )
    assert.deepEqual(errors, [])
  } else if (handLabel) {
    await b.evaluate(() => {
      point(-2.72, 1.06, 1.54 - Math.hypot(1, 1.44))
      onmousemove({ movementX: Math.atan2(1, 1.44) / 0.002, movementY: 0 })
      step()
    })
    await a.evaluate(() => {
      point(-1.72, 0.94, 0.42)
      onkeydown({ code: 'KeyQ' })
      onkeyup({ code: 'KeyQ' })
      step()
    })
    await wait(b, () => snap.s.partner.hands[1]?.label?.n === 1)
    await b.evaluate(() => step())
    await b.screenshot({ path: 'hand-label-peer.jpg', quality: 93 })
    await a.evaluate(() => click(2))
    await wait(b, () => snap.s.slots[4]?.label?.n === 1)
    await b.evaluate(() => {
      step()
      click()
    })
    await wait(b, () => snap.s.hands[0]?.label?.n === 1)
    await b.evaluate(() => {
      onkeydown({ code: 'KeyE' })
      onkeyup({ code: 'KeyE' })
      step()
    })
    await wait(a, () => snap.s.partner.hands[0]?.fruit)
    const state = await a.evaluate(() => snap.s)
    assert.equal(state.partner.hands[0].label.n, 1)
    assert.equal(state.partner.hands[1].count, 4)
    assert.deepEqual(
      state.hands[0].strip.map((l) => l.n),
      [2, 3, 4, 5],
    )
    assert.deepEqual(errors, [])
  } else if (handFruit) {
    await b.evaluate(() => step())
    await a.evaluate(() => {
      onkeydown({ code: 'KeyE' })
      onkeyup({ code: 'KeyE' })
      step()
    })
    await wait(b, () => snap.s.partner.hands[0]?.fruit)
    await b.evaluate(() => step(0.02))
    await wait(a, () => snap.s.hands[0]?.fruit)
    const local = await a.evaluate(() => snap.s.hands)
    assert.equal(local[1].count, 4)
    assert.equal(local[0].dropFruit.pad, '手中')
    assert.deepEqual(await b.evaluate(() => snap.s.partner.hands), local)
    await b.waitForTimeout(500)
    await b.evaluate(() => step(0.5))
    assert.deepEqual(errors, [])
  } else if (basin) {
    await b.evaluate(() => step())
    if (shiftStrip && slowLink) links.get(a).hold('排签3')
    if (!strip) await b.screenshot({ path: 'basin-peer.jpg', quality: 92 })
    await a.evaluate((shift) => {
      point(-2.04, 0.94, 0.42)
      if (shift) onkeydown({code:'ShiftLeft'})
      else {
        onmousedown({ button: 0 })
        onmousedown({ button: 2 })
      }
      step(0.01)
      onkeydown({ code: 'KeyD' })
      onmousemove({ movementX: 145, movementY: 0 })
      step(0.095)
      onkeyup({ code: 'KeyD' })
      if (shift) onkeyup({code:'ShiftLeft'})
      else onmouseup()
    }, shiftStrip)
    if (strip) await wait(b, () => !!snap.s.slots[4]?.label)
    else await wait(b, () => !!snap.s.slots[4]?.fruit)
    await b.evaluate(() => step())
    const row = await b.evaluate(() => snap.s.slots.slice(3, 5))
    if (strip)
      assert.deepEqual(
        row.map((c) => c.label.n),
        [1, 2],
      )
    else
      assert.deepEqual(
        row.map((c) => c.fruit),
        [true, true],
      )
    assert.deepEqual(errors, [])
  } else if (delay) await delayedPour(a, b)
  else if (binDelay) {
    const baseline = await b.evaluate(() => snap.s.ledger.wasteTea || 0)
    const packets = await b.evaluate(async () => {
      point(-3.97, 0.48, 0.558)
      const send = wire.send.bind(wire)
      const queue = []
      wire.send = (msg) => queue.push(msg)
      click(2)
      await new Promise((resolve) => setTimeout(resolve, 90))
      step(0.09)
      click(2)
      await new Promise((resolve) => setTimeout(resolve, 160))
      wire.send = send
      for (const msg of queue) send(msg)
      return queue
        .map((msg) => JSON.parse(msg))
        .filter((packet) => packet.id === '倒掉')
    })
    assert.equal(packets.length, 2)
    assert.ok(packets[1].poseSequence > packets[0].poseSequence)
    assert.ok(packets[0].bagIntent)
    assert.equal(packets[0].bagIntent, packets[1].bagIntent)
    await wait(b, () => window.lastReply?.includes('没倒'))
    for (const [page, seat] of [
      [a, 0],
      [b, 1],
    ]) {
      await wait(page, () => snap.s.ledger.cupWaste?.filled > 0)
      assert.deepEqual(
        await page.evaluate(
          (seat) => [
            (seat ? snap.s : snap.s.partner).hands[1].cups.map(
              (c) => c.label.n,
            ),
            snap.s.ledger.wasteTea,
          ],
          seat,
        ),
        [[97, 98], baseline + 300],
      )
    }
    await b.evaluate(() => {
      step(0.4)
      click(2)
    })
    for (const page of [a, b])
      await page.waitForFunction(
        (amount) => snap.s.ledger.wasteTea === amount,
        baseline + 600,
        { polling: 50, timeout: 5000 },
      )
    assert.deepEqual(errors, [])
    console.log('两次独立右键，延后发出只倒 99 号，核对后再倒 98 号')
  } else if (exchange) {
    for (const [page, side] of [
      [a, 1],
      [b, -1],
    ])
      await page.evaluate((side) => {
        onmousemove({
          movementX: (side * Math.PI) / 0.004,
          movementY: -0.24 / 0.002,
        })
        step(0.15)
      }, side)
    await wait(a, () => snap.s.positions[1].yaw > 1)
    for (const taking of [false, true]) {
      await b.evaluate(() => {
        const send = wire.send.bind(wire)
        let packet
        wire.send = (msg) => {
          if (JSON.parse(msg).id === '袋内取放') packet = msg
          else send(msg)
        }
        window.lastReply = ''
        onkeydown({ code: 'KeyE' })
        onkeyup({ code: 'KeyE' })
        wire.send = send
        if (!packet || !JSON.parse(packet).bagIntent)
          throw Error('缺少装袋方向')
        send(packet)
        send(packet)
      })
      await wait(b, () => window.lastReply?.includes('袋内变了'))
      await b.evaluate(() => step(0.15))
      const expected = [taking ? 100 : null, taking ? 3 : 4]
      for (const [p, seat] of [
        [a, 0],
        [b, 1],
      ]) {
        await p.waitForFunction(
          ([seat, n]) =>
            (seat ? snap.s : snap.s.partner).hands[1]?.cups.length === n,
          [seat, expected[1]],
          { polling: 50, timeout: 5000 },
        )
        assert.deepEqual(
          await p.evaluate((seat) => {
            const hands = (seat ? snap.s : snap.s.partner).hands
            return [hands[0]?.label.n ?? null, hands[1].cups.length]
          }, seat),
          expected,
        )
      }
      const moves = await b.evaluate(() =>
        window.moves.filter((m) => m.id === '袋内取放'),
      )
      assert.equal(moves.length, taking ? 2 : 1)
      assert.deepEqual(moves.at(-1), {
        id: '袋内取放',
        h: 0,
        taking,
        order: await b.evaluate(() => snap.s.hands[1].cups[0].label.id),
        number: 100,
        slot: 3,
      })
      assert.deepEqual(await a.evaluate(() => window.peerMoves), moves)
      await a.evaluate(() => step(0.15))
      await a.screenshot({
        path: taking ? 'peer-unpack.jpg' : 'peer-pack.jpg',
        quality: 93,
      })
      for (const p of [a, b]) await p.evaluate(() => step(0.2))
    }
    // Both inputs happen in one JS turn, before the packing reply can arrive.
    await b.evaluate(() => {
      onmousemove({ movementX: Math.PI / 0.004, movementY: 0.24 / 0.002 })
      point(2.34, 1.1)
      window.lastReply = ''
      onkeydown({ code: 'KeyE' })
      onkeyup({ code: 'KeyE' })
      click(2)
    })
    await wait(b, () => window.lastReply?.includes('没交'))
    assert.deepEqual(
      await b.evaluate(() => [
        snap.s.served,
        snap.s.hands[1].cups.map((c) => c.label.n),
      ]),
      [96, [97, 98, 99, 100]],
    )
    await b.evaluate(() => {
      step(0.4)
      click(2)
    })
    for (const p of [a, b]) await wait(p, () => snap.s.served === 100)
    assert.deepEqual(errors, [])
    console.log('百杯尾袋重发只装取各一次，抢点出餐被拦下，复核后交齐百杯')
  } else if (shared) await sharedBag(a, b)
  else if (staleLift || rushRelay) await delayedBagLift(a, b, rushRelay)
  else if (relay) await relayBag(a, b)
  else if (iceRoute) {
    const snapshots = await Promise.all(
      [a, b].map(async (client) => {
        await wait(client, () => snap.s.bays.甲位?.forOrder === 1, 20000)
        return client.evaluate(() => {
          step()
          const { positions, bays, ledger, ice } = snap.s
          return [
            positions.map(({ x, z }) => [x, z]),
            bays.甲位.coldUntil,
            ledger.flows.打包袋,
            ledger.flows.隔层冰袋,
            ice.reserve,
          ]
        })
      }),
    )
    assert.deepEqual(snapshots[0], snapshots[1])
    const [positions, end, ...cost] = snapshots[0]
    assert.deepEqual(positions, [
      [2.39, 1.12],
      [-2.64, 2.24],
    ])
    assert.ok(end > 120)
    assert.deepEqual(cost, [-25, -50, 22])
    assert.deepEqual(errors, [])
    console.log('双端占住袋架、制冰机，甲位冰袋到期时间与费用一致')
  } else if (mixed) await mixedIce(a, b)
  else if (process.argv.includes('--double-rack')) await doubleRack(a, b)
  else if (process.argv.includes('--reach')) await reach(a, b)
  else if (meeting) {
    const capture = async (page) =>
      page.evaluate(() => {
        step(0.05)
        return window.wrists
      })
    const compare = async () => {
      const [one, two] = await Promise.all([capture(a), capture(b)])
      console.log('world', one, two)
      assert.equal(one.filter(Boolean).length, 3)
      for (let i = 0; i < 4; i++) {
        const p = one[i],
          q = two[(i + 2) % 4]
        if (!p) {
          assert.equal(q, null)
          continue
        }
        assert.ok(
          Math.hypot(...p.map((v, j) => v - q[j])) < 0.002,
          '双席杯位不一致',
        )
        if (wall) assert.ok(p[0] + 0.107 < 4.35, '杯沿穿右墙')
        for (const r of one.slice(i + 1))
          if (r) assert.ok(Math.hypot(p[0] - r[0], p[2] - r[2]) > 0.215)
      }
    }
    await a.evaluate(() => onmousemove({ movementX: 0, movementY: 172 }))
    await b.evaluate(() => onmousemove({ movementX: 0, movementY: -63 }))
    await compare()
    await a.keyboard.press('u')
    await wait(b, () => snap.s.offer && snap.s.time - snap.s.offer.at > 0.25)
    await compare()
    if (process.argv.includes('--poster'))
      await b.screenshot({ path: wall ? 'wall-pass.jpg' : 'meeting.jpg', quality: 94 })
    await b.keyboard.press('u')
    await wait(a, () => snap.s.partner.hands[1]?.tea === 220)
    await wait(b, () => snap.s.hands[1]?.tea === 220 && !snap.s.cupCatch)
    await wait(a, () => !snap.s.cupCatch)
    await compare()
    for (const page of [a, b]) await checkArms(page)
    assert.deepEqual(errors, [])
  }
  else if (crossing) {
    await a.evaluate(() => {
      onkeydown({ code: 'KeyW' })
      step(0.32 / 2.25)
      onkeyup({ code: 'KeyW' })
    })
    await wait(b, () => snap.s.positions[0].z < 1.23)
    for (let i = 0; i < 14; i++) {
      await a.evaluate(() => {
        onkeydown({ code: 'KeyD' })
        step(0.08)
        onkeyup({ code: 'KeyD' })
      })
      await a.waitForTimeout(65)
      await b.evaluate(() => step(0.08))
      if (i === 7 && process.argv.includes('--poster'))
        await b.screenshot({ path: 'crossing-grip.jpg', quality: 94 })
    }
    await wait(b, () => snap.s.positions[0].x > 1.1)
    const state = await b.evaluate(() => snap.s)
    console.log(state.positions)
    assert.ok(state.positions[0].z <= 1.05)
    // On the way back both seats move, with neither backing away.
    await a.evaluate(() => {
      onkeydown({ code: 'KeyS' })
      step(0.17 / 2.25)
      onkeyup({ code: 'KeyS' })
    })
    await wait(b, () => snap.s.positions[0].z > 1.19)
    await b.evaluate(() => {
      window.path = [snap.s.positions]
    })
    // Allow two extra strides for lateral travel and host corrections.
    for (let i = 0; i < 12; i++) {
      await Promise.all(
        [a, b].map((page, seat) =>
          page.evaluate(
            (code) => {
              onkeydown({ code })
              step(0.06)
              onkeyup({ code })
            },
            seat ? 'KeyD' : 'KeyA',
          ),
        ),
      )
      await a.waitForTimeout(80)
    }
    await wait(a, () => snap.s.positions[1].x > 1.6)
    await wait(b, () => snap.s.positions[0].x < 0.6)
    const back = await b.evaluate(() => snap.s)
    const path = await b.evaluate(() => window.path)
    const gap = Math.min(
      ...path.map(([a, b]) => Math.hypot(a.x - b.x, a.z - b.z)),
    )
    console.log(
      '主机回传最近间距',
      gap,
      JSON.stringify(
        path.map((pair) => pair.map((p) => [+p.x.toFixed(3), +p.z.toFixed(3)])),
      ),
    )
    assert.ok(path.length > 1 && gap >= 0.49 - 1e-8)
    for (const page of [a, b]) {
      const gaps = await page.evaluate(() => window.gaps)
      await checkArms(page)
      console.log(gaps)
      assert.ok(gaps.frames >= 20 && gaps.cups > 0 && gaps.body > 0)
    }
    for (const actor of [back, back.partner, state, state.partner])
      assert.deepEqual(
        actor.hands.map((c) => c.tea),
        [175, 220],
      )
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('--passing')) await passing(a, b)
  else if (meter) await milkSweep(a, b)
  else if (process.argv.includes('--carry')) await carry(a, b)
  else await regression(a, b)
  if (slowLink) {
    const stats = [...links.values()].map(l => l.stats)
    console.log('延迟链路', stats)
    assert.ok(stats.length >= 2 && stats.every(s => s.up && s.down))
    assert.ok(stats.some(s => s.holds))
  }
} finally {
  wireRelay?.close()
  await browser.close()
  await stop()
  await rm(dir, { recursive: true, force: true })
}
