import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import WebSocket from 'ws'
import { merge } from '../../src/sync.js'
import { fourShift } from '../../tools/sim/simulate-four.mjs'
const dir = await mkdtemp(join(tmpdir(), 'tea-four-'))
const file = join(dir, 'shop.json')
const start = fourShift(1.54, 1.54)
await writeFile(file, JSON.stringify(start))
const server = spawn(process.execPath, ['serve.mjs'], {
  cwd: fileURLToPath(new URL('../..', import.meta.url)),
  env: { ...process.env, PORT: '0', TEA_HOST: '127.0.0.1', TEA_SAVE: file },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const clients = [],
  views = [{}, {}],
  seen = [false, false]
try {
  let buffer = '',
    urls = []
  for await (const chunk of server.stdout) {
    buffer += chunk
    urls = buffer.match(/http:\/\/\S+/g) ?? []
    if (urls.length === 2) break
  }
  assert.equal(urls.length, 2)
  for (const [i, url] of urls.entries()) {
    const { origin, host, hash } = new URL(url)
    const ws = new WebSocket('ws://' + host + '/play', { origin })
    clients.push(ws)
    ws.on('message', (buf) => {
      const data = JSON.parse(buf)
      if (data.shiftProbe != null) {
        ws.send(JSON.stringify({ shiftEcho: data.shiftProbe }))
        return
      }
      merge(views[i], data)
      if (views[i].peerPour?.some(Number.isInteger)) seen[i] = true
    })
    await once(ws, 'open')
    ws.send(JSON.stringify({ key: hash.slice(6) }))
    await once(ws, 'message')
  }
  clients.forEach((ws, i) =>
    ws.send(JSON.stringify({ pos: start.positions[i], active: true })),
  )
  const orders = [
    [3, 4, 5],
    [7, 6],
  ]
  const deadline = performance.now() + 60000
  let filled = false
  while (performance.now() < deadline) {
    await sleep(100)
    for (const [i, s] of views.entries()) {
      const q = orders[i]
      while (q.length && s.slots[q[0]]?.tea >= 300 - 1e-7) q.shift()
      if (!q.length) continue
      const k = q[0]
      assert.ok(s.slots[k], '接杯过早')
      clients[i].send(
        JSON.stringify({
          id: '分茶' + k,
          h: k === 6 ? 1 : 0,
          revision: s.revisions[k],
        }),
      )
    }
    if (!filled && orders.every((q) => !q.length)) {
      filled = true
      console.log('分茶完毕', views[0].time)
    }
    if (
      views.every(
        (s) =>
          s.staff.served === 5 &&
          s.prepper.fruitMoved === 5 &&
          !s.prepper.hands[0],
      )
    )
      break
  }
  assert.ok(filled)
  assert.deepEqual(seen, [true, true])
  for (const [i, s] of views.entries()) {
    console.log(i, s.time, s.staff.served, s.prepper.fruitMoved, s.ledger.flows)
    assert.ok(s.ledger.pairedTime > 30)
    assert.equal(s.staff.served, 5)
    assert.equal(s.prepper.fruitMoved, 5)
    assert.equal(s.prepper.hands[0], null)
    assert.equal(s.ledger.flows.售茶, 3500)
    assert.equal(s.ledger.spilled + s.ledger.errors, 0)
    for (const c of s.hands) if (c) assert.equal(c.tea, 0)
  }
  clients[1].send(JSON.stringify({ pos: start.positions[1], active: false }))
  await sleep(250)
  const {
    time,
    ledger: { pairedTime },
  } = views[0]
  await sleep(300)
  assert.ok(views[0].time > time)
  for (const s of views) assert.equal(s.ledger.pairedTime, pairedTime)
} finally {
  clients.forEach((ws) => ws.terminate())
  if (server.exitCode === null && server.signalCode === null) {
    const done = once(server, 'exit')
    server.kill()
    await done
  }
  await rm(dir, { recursive: true, force: true })
}
