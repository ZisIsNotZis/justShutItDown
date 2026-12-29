import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'
import { room } from '../../src/coop.js'
import { merge } from '../../src/sync.js'

async function host(t) {
  const dir = await mkdtemp(join(tmpdir(), 'reentry-'))
  const file = join(dir, 'store.json')
  const s = room()
  s.positions[0] = { x: -1.78, z: 1.54, yaw: 0 }
  s.positions[1] = { ...s.positions[0] }
  await writeFile(file, JSON.stringify(s))
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL('../../serve.mjs', import.meta.url))],
    {
      env: { ...process.env, TEA_SAVE: file, TEA_HOST: '127.0.0.1', PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  )
  const sockets = []
  t.after(async () => {
    for (const socket of sockets) socket.terminate()
    if (child.exitCode === null && !child.signalCode) {
      const closed = once(child, 'exit')
      child.kill()
      await closed
    }
    await rm(dir, { recursive: true, force: true })
  })
  const lines = createInterface({ input: child.stdout })
  for await (const line of lines) {
    const url = new URL(line.split(' ')[1])
    const socket = new WebSocket('ws://' + url.host + '/play', {
      origin: url.origin,
    })
    sockets.push(socket)
    await once(socket, 'open')
    socket.send(JSON.stringify({ key: url.hash.slice(6) }))
    const world = {}
    socket.on('message', (raw) => {
      const data = JSON.parse(raw)
      if (data.shiftProbe != null)
        socket.send(JSON.stringify({ shiftEcho: data.shiftProbe }))
      if (data.s || data.patch) merge(world, data)
      if (data.peer) socket.peer = data.peer
    })
    socket.world = world
    await once(socket, 'message')
    if (sockets.length === 2) break
  }
  return sockets
}

async function until(socket, condition) {
  while (!condition()) await once(socket, 'message')
}

test(
  '复工落脚回执之前的旧站位与取杯不能重放，Esc 仍能停班',
  { timeout: 10000 },
  async (t) => {
    const [a, b] = await host(t)
    const pos = a.world.positions[0]
    const shift = (socket, poseSequence, active = true, gripEpoch = 0) =>
      socket.send(
        JSON.stringify({
          pos,
          poseSequence,
          active,
          gripEpoch,
          shiftChange: true,
        }),
      )
    // A future epoch must not consume the sequence number of a valid shift.
    shift(a, 9, false, 1)
    shift(a, 1)
    await until(b, () => b.peer === '上工')
    shift(b, 1)
    // Queue a click and a move before reading the corrected camera position.
    b.send(
      JSON.stringify({
        pos: { ...pos, x: pos.x + 0.9 },
        active: true,
        poseSequence: 2,
        id: '取杯',
        h: 0,
        gripEpoch: 0,
      }),
    )
    shift(b, 3, false)
    await until(a, () => a.peer === '休息' && a.world.positions[1].x !== pos.x)
    assert.equal(a.world.partner.hands[0], null)
    assert.ok(Math.abs(a.world.positions[1].x - pos.x) <= 0.55)
    await until(b, () => b.world.gripEpoch === 1)
    const landed = b.world.positions[1]
    b.send(
      JSON.stringify({
        pos: landed,
        active: true,
        shiftChange: true,
        poseSequence: 4,
        gripEpoch: 1,
      }),
    )
    b.send(
      JSON.stringify({
        pos: landed,
        active: true,
        poseSequence: 5,
        gripEpoch: 1,
        id: '取杯',
        h: 0,
      }),
    )
    await until(a, () => a.world.partner.hands[0])
    assert.equal(a.peer, '上工')
  },
)

test(
  '搭档两次占位，迟到两个站位的暂停仍生效，旧班动作不能穿过休息',
  { timeout: 10000 },
  async (t) => {
    const [a, b] = await host(t)
    const pos = a.world.positions[0]
    const change = (socket, poseSequence, active, at = pos) =>
      socket.send(
        JSON.stringify({
          pos: at,
          poseSequence,
          active,
          shiftChange: true,
          gripEpoch: 0,
        }),
      )
    change(a, 1, true)
    await until(b, () => b.peer === '上工')
    change(b, 1, true)
    change(b, 2, false)
    await until(b, () => b.world.gripEpoch === 1)
    const first = b.world.positions[1]
    a.send(
      JSON.stringify({
        pos: first,
        poseSequence: 2,
        active: true,
        gripEpoch: 0,
      }),
    )
    await until(
      b,
      () =>
        b.world.positions[0].x === first.x &&
        b.world.positions[0].z === first.z,
    )
    change(b, 3, true)
    change(b, 4, false)
    await until(b, () => b.world.gripEpoch === 2)
    const next = b.world.positions[1]
    assert.ok(Math.hypot(next.x - first.x, next.z - first.z) >= 0.49)
    // The older shift may not reopen the seat after the more recent pause.
    change(b, 3, true)
    b.send(
      JSON.stringify({
        pos: next,
        active: true,
        poseSequence: 5,
        gripEpoch: 1,
        id: '取杯',
        h: 0,
      }),
    )
    await until(
      a,
      () =>
        a.world.positions[1].x === next.x &&
        a.world.positions[1].z === next.z &&
        a.peer === '休息',
    )
    assert.equal(a.world.partner.hands[0], null)
  },
)
