import { changedGrip, gestureGate, gripTracker } from './src/grip-contact.js'
import { takeShift } from './src/relief.js'
import { beyondFixed } from './src/fixed-reach.js'
import { interactionRange } from './src/layout.js'
import { strikeTone } from './src/lemon.js'
import { handoffs } from './src/handoff.js'
import { staffSpace, doseLane } from './src/staff-space.js'
import { doseRails, doseStep } from './src/counter-dose.js'
import { breakWalk } from './src/station-walk.js'
import { trackPlaces } from './src/occupancy.js'
import { pads } from './src/prep.js'
import { pouringLane, footprint, carryStep, loadKind, returnToAisle } from './src/aisle.js'
import { bagTransfer, wasteTransfer, transfer } from './src/transfer.js'
import { stride, dwell } from './src/bands.js'
import { entryWait, worldStream } from './src/sync.js'
import { homedir } from 'node:os'
import { resolve, join } from 'node:path'
import { parseArgs } from 'node:util'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { tick, releaseTap, easeTap } from './src/shop.js'
import { asSeat, pourSignals } from './src/coop.js'
import { bindAddress } from './src/coop-address.js'
import { copyShift } from './src/shift-copy.js'
import { claimShop } from './src/coop-lock.js'
import { coopStore } from './src/coop-store.js'

const packed = typeof __TEA_PAGE__ === 'string'
let host, file, store
try {
  const { values } = parseArgs({
    options: {
      lan: { type: 'boolean' },
      'to-coop': { type: 'string' },
      'to-solo': { type: 'string' },
      out: { type: 'string' },
      resume: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) {
    const run = 'node ' + (packed ? '双人开店.mjs' : 'serve.mjs')
    console.log('本机双席  ' + run + '\n可信局域网  ' + run + ' --lan\n续用旧双人档  ' +
      run + ' --resume "原主档路径"\n主机用第一条链接，搭档用第二条。按 Ctrl+C 保存退出。')
    console.log('单机转双人  ' + run + ' --to-coop 单机导出.json --out 两人.json')
    console.log('双人转单机  ' + run + ' --to-solo 两人.json --out 一人.json')
    process.exit(0)
  }
  if (values.out !== undefined || values['to-solo'] !== undefined || values['to-coop'] !== undefined) {
    console.log(copyShift(values))
    process.exit(0)
  }
  file = resolve(values.resume ?? (process.env.TEA_SAVE ||
    (packed ? join(homedir(), '你还是关店吧-双人.json') : '.tea-coop.json')))
  if (values.resume !== undefined &&
      (!values.resume || (!existsSync(file) && !existsSync(file + '.bak'))))
    throw Error('找不到原双人存档 · 请核对主档路径。未新建门店。')
  if (values.resume && file.endsWith('.bak'))
    throw Error('请指定主档路径，去掉末尾的 .bak。主档损坏时会自动检查备份。')
  host = await bindAddress()
  if (!host) process.exit(0)
  process.once('exit', claimShop(file))
  store = coopStore(file)
} catch (error) {
  console.error('联机开店失败 · ' + error.message)
  process.exit(1)
}
const page = packed ? Buffer.from(__TEA_PAGE__, 'base64') : null
const s = store.world
if (store.recovered) console.warn('联机主档缺失或损坏，已恢复上一份有效备份。请核对两席双手与未结订单。')
const load = (seat) => loadKind(seat ? s.partner : s, s.mover === seat)
const places = trackPlaces()
const seats = [null, null],
  keys = seats.map(() => randomBytes(18).toString('hex'))
const http = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const name = path === '/' ? '/index.html' : path
  if (page) {
    if (name !== '/index.html') return res.writeHead(404).end()
    const accepts = req.headers['accept-encoding'] ?? ''
    const gzip = accepts.split(',').some(coding => coding.trim() === 'gzip')
    res.writeHead(200, {
      ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
      Vary: 'Accept-Encoding',
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    return res.end(gzip ? page : gunzipSync(page))
  }
  if (
    (name !== '/index.html' &&
      !/^\/assets\/[\w.-]+\.(js|css|webm)$/.test(name)) ||
    !existsSync('dist' + name)
  ) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {
    'Content-Type': name.endsWith('.webm')
      ? 'video/webm'
      : name.endsWith('js')
        ? 'text/javascript'
        : name.endsWith('css')
          ? 'text/css'
          : 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(readFileSync('dist' + name))
})
const ws = new WebSocketServer({
  server: http,
  maxPayload: 1024,
  path: '/play',
  // Independent messages keep a reconnect independent of old inflater state.
  // Small poses and patches don't need a trip through the zlib pool.
  perMessageDeflate: {
    serverNoContextTakeover: true,
    clientNoContextTakeover: true,
    threshold: 1024,
    zlibDeflateOptions: { level: 6 },
  },
})
function storageNotice(socket) {
  if (socket?.readyState === 1)
    socket.send(JSON.stringify({ shiftStorage: { recovered: store.recovered, failed: !!store.failure } }))
}
function save() {
  const before = store.failure
  const ok = store.save()
  if (before !== store.failure) {
    if (!ok) console.error('联机存档写入失败，正在重试。请检查主机磁盘与目录权限。', store.failure)
    else console.log('联机存档已恢复写入。')
    for (const socket of seats) storageNotice(socket)
  }
  return ok
}
const identifyGrip = gripTracker()
const pass = handoffs(s, () => seats.every((c) => c?.active))
let strikeCue = null
function send(seat, peerMove, immediate = true, opening = false) {
  const socket = seats[seat]
  if (!socket || socket.readyState !== 1 || socket.bufferedAmount > 65536)
    return
  // While a new seat downloads history, accumulate changes in the world,
  // not in its socket. The first post-ack delta removes the entry flag.
  if (socket.syncEntry && !opening) return
  const other = seats[1 - seat]
  const offer = pass.view(seat)
  const cupCatch = pass.catchView()
  const text = asSeat(s, seat, () =>
    socket.stream.encode(
      {
        ...s,
        ...(socket.syncEntry ? { syncEntry: true } : {}),
        gripEpoch: socket.gripEpoch ?? 0,
        gripIds: s.hands.map(identifyGrip),
        gripSession: socket.gripSession,
        strikeCue,
        offer,
        cupCatch,
        revisions: places.snapshot(s),
        poseAck: socket.poseSequence ?? 0,
        peerQuiet: !!other?.active && performance.now() - other.lastPoseAt > 1000,
        scoopAck: socket.scoopAck ?? 0,
        placementAck: socket.placementAck ?? 0,
        drawAck: socket.drawAck ?? 0,
        rodAck: socket.rodAck ?? 0,
        peerPour: other?.active ? other.pours.read(s, performance.now()) : null,
      },
      seat,
      other?.active ? '上工' : other ? '休息' : '离线',
      socket.active && other?.active ? peerMove : undefined,
      immediate,
    ),
  )
  if (text && opening && socket.syncEntry) {
    const entryBytes = Buffer.byteLength(text)
    socket.entryDeadline = performance.now() + entryWait(entryBytes)
    if (entryBytes > 32000)
      socket.send(JSON.stringify({ entryBytes, receipts: s.history.length }))
  }
  if (text) socket.send(text)
  return !!text
}
ws.on('connection', (socket, req) => {
  if (req.headers.origin !== 'http://' + req.headers.host)
    return socket.close(4003)
  let seat = -1
  const timer = setTimeout(() => socket.close(4008), 5000)
  socket.alive = true
  socket.on('pong', () => (socket.alive = true))
  socket.on('message', (buffer) => {
    let data
    try {
      data = JSON.parse(buffer.toString())
    } catch {
      return
    }
    if (!data || typeof data !== 'object') return
    if (seat === -1) {
      const i = keys.indexOf(data.key)
      if (i === -1) return socket.close(4003)
      const incumbent = seats[i]
      if (incumbent) {
        // A sleeping tab can still answer TCP pings. Only challenge an
        // idle game when the same seat is requested. Never extend the
        // deadline of a probe already in flight.
        if (!incumbent.active && !incumbent.syncEntry && incumbent.idlePulse &&
            incumbent.readyState === 1 && incumbent.probe == null) {
          incumbent.probe = performance.now()
          incumbent.send(JSON.stringify({ shiftProbe: incumbent.probe }))
        }
        return socket.close(4004)
      }
      clearTimeout(timer)
      seat = i
      socket.idlePulse = data.idlePulse === 1
      socket.gripSession = randomBytes(8).toString('hex')
      socket.allowGesture = gestureGate(socket.gripSession)
      socket.stream = worldStream(data.compact === 1, data.spans === 1, data.paced === 1)
      socket.pours = pourSignals()
      seats[i] = socket
      socket.syncEntry = data.syncEntry === 1 && data.paced === 1 && data.compact === 1
      send(i, undefined, false, true)
      if (data.shiftStorage === 1 || store.recovered || store.failure) storageNotice(socket)
      return
    }
    socket.stream.acknowledge(data.worldAck)
    if (socket.syncEntry) {
      if (data.receiptOnly === true && data.worldAck === 1) {
        socket.syncEntry = false
        socket.probe = null
        send(seat)
      }
      return
    }
    // Release belongs to the connection. It must survive gesture limits,
    // a stale cup revision, and a correction to the player's position.
    if (data.tapUp === true || data.active === false) releaseTap(s, seat)
    if (data.receiptOnly === true) return
    if (data.shiftEcho != null) {
      if (data.shiftEcho === socket.probe) socket.probe = null
      return
    }
    // A break belongs to the connection. A pose or action belongs to the
    // hands and viewpoint seen by the client. Esc may race a relief
    // snapshot or a corrected return position.
    if ((data.gripEpoch ?? 0) !== (socket.gripEpoch ?? 0)) {
      if (
        data.shiftChange !== true ||
        data.id != null ||
        !Number.isSafeInteger(data.poseSequence) ||
        !Number.isSafeInteger(data.gripEpoch) ||
        data.gripEpoch < 0 ||
        data.gripEpoch >= (socket.gripEpoch ?? 0)
      )
        return
      data.pos = s.positions[seat]
    }
    if (!socket.allowGesture(data)) return
    // A deferred click is still meaningful after ordinary movement, never
    // across a break that ended the previous gesture.
    if (
      socket.breakSequence != null &&
      data.poseSequence <= socket.breakSequence
    )
      return
    // A buffered click can arrive after newer movement or a pause. Keep
    // the current pose and active state while validating its action.
    if (
      data.pos &&
      socket.poseSequence != null &&
      (!Number.isSafeInteger(data.poseSequence) ||
        data.poseSequence <= socket.poseSequence)
    )
      delete data.pos
    if (data.pos) {
      const { x, z, yaw, pitch } = data.pos
      if (
        ![x, z, yaw].every(Number.isFinite) ||
        (pitch != null && (!Number.isFinite(pitch) || Math.abs(pitch) >= 1.6)) ||
        Math.abs(x) > 4.11 ||
        z < 0.84 ||
        z > 3.31
      )
        return
      if (Number.isSafeInteger(data.poseSequence))
        socket.poseSequence = data.poseSequence
      socket.lastPoseAt = performance.now()
      const old = s.positions[seat]
      const hands = seat ? s.partner.hands : s.hands
      const rails = doseRails(hands, old)
      const desired = doseStep(
        hands,
        old,
        {
          x,
          z,
          yaw,
        },
        rails,
      )
      const peer = seats[1 - seat]?.active ? s.positions[1 - seat] : null
      const space = staffSpace(s, peer, seat ? s : s.partner)
      const reentry =
        !socket.active && data.active === true && data.shiftChange === true
          ? returnToAisle(
              desired,
              peer ? [...space, ...footprint(peer, load(1 - seat))] : space,
              load(seat) || hands.some((c) => c?.dose),
            )
          : null
      const next = socket.active
        ? carryStep(old, desired, load(seat), peer, space, load(1 - seat), rails)
        : (reentry ?? desired)
      if (socket.active) stride(s, seat, next.x - old.x, next.z - old.z)
      const tilt = pitch ?? old.pitch
      s.positions[seat] = tilt == null ? next : { ...next, pitch: tilt }
      if (reentry && reentry !== desired) {
        // The old view may already have emitted moves, pours or clicks.
        // Publish the corrected camera with the hands, just as on relief.
        socket.gripEpoch = (socket.gripEpoch ?? 0) + 1
        send(seat)
      }
      if (reentry || next.yaw !== yaw || Math.hypot(next.x - x, next.z - z) > 1e-6)
        socket.send(
          JSON.stringify({
            adjust: next,
            turnBlocked: next.yaw !== yaw,
            reentry: reentry
              ? reentry === desired
                ? '原位有人，先让出过道'
                : '原位有人，已在旁边上工'
              : undefined,
          }),
        )
      const leaving = socket.active && data.active !== true
      if (leaving) {
        breakWalk(s, seat)
        socket.breakSequence = socket.poseSequence
        socket.pours = pourSignals()
        socket.draw = null
      }
      socket.active = data.active === true
      if (!socket.active) socket.probe = null
      if (!socket.active) pass.cancel()
      else pass.check()
      if (!socket.active && s.mover === seat) {
        delete s.slide
        s.mover = s.moving = null
      }
      if (leaving) {
        send(0)
        send(1)
      }
    }
    if (s.tapGrip?.seat === seat && ((data.id != null && !data.tapDown) ||
      beyondFixed(s.positions[seat], '茶阀', interactionRange))) releaseTap(s, seat)
    if (socket.active && data.tapFine === true && data.id == null)
      easeTap(s, seat)
    if (socket.active && data.id != null) {
      if (data.id === '离线接班') {
        const reason = seats[1 - seat]
          ? '搭档仍在线，等他回来或当面递接'
          : asSeat(s, seat, () => takeShift(s, seat))
        if (!reason) {
          breakWalk(s, 0)
          breakWalk(s, 1)
          pass.cancel()
          socket.pours = pourSignals()
          socket.draw = null
          socket.gripEpoch = (socket.gripEpoch ?? 0) + 1
          save()
          send(seat)
        }
        socket.send(
          JSON.stringify({
            msg: reason || '接班了 · 原杯、工具和洗手状态都保留',
          }),
        )
        return
      }
      if (data.id === '递接') {
        const held = seat ? s.partner.hands : s.hands
        if (changedGrip(data, held, identifyGrip) ||
            (data.seenOffer !== undefined && data.seenOffer !== (pass.view(seat)?.seq ?? null))) {
          send(seat)
          socket.send(JSON.stringify({ msg: '递接已变，核对手中物再按' }))
          return
        }
        socket.draw = null
        let receipt
        const msg = pass.use(seat, data.h, data.accept, (text) => {
          receipt = text
        })
        send(0)
        send(1)
        if (receipt) seats[1 - seat].send(JSON.stringify({ msg: receipt }))
        if (msg) socket.send(JSON.stringify({ msg }))
        return
      }
      const hands = seat ? s.partner.hands : s.hands
      const staleGrip = changedGrip(data, hands, identifyGrip)
      if (!staleGrip) pass.cancel(seat)
      const stockBefore = s.cupStock || 0
      const before = hands[data.h]
      const exchange = bagTransfer(data.id, data.h, hands)
      const drop = wasteTransfer(data.id, data.h, before, hands)
      const target =
        data.id === '暴锤' || data.id === '捶皮' || data.id === '手中捣果' || data.id === '手中捶皮'
          ? before
          : Number.isInteger(data.id) && before?.tool === '捣棒'
            ? s.slots[data.id]
            : null
      const hits = target?.hits
      const draw = socket.draw
      socket.draw = null
      const staleDraw =
        data.afterDraw != null &&
        (!draw ||
          draw.sequence !== data.afterDraw ||
          !draw.cups.every((c, i) => c === hands[i]))
      const distant = beyondFixed(s.positions[seat], data.id, interactionRange)
      const msg = staleGrip
        ? '手中已换杯 · 松开再按'
        : staleDraw
        ? '双抽未接上，两垫都没动'
        : distant
          ? '离工位太远，走近再试'
          : places.apply(s, data, socket.pours, () =>
              socket.pours.run(
                s,
                seat,
                data,
                performance.now(),
                seats[1 - seat]?.active ? s.positions[1 - seat] : null,
              ),
            )
      if (data.id === 1 && Number.isSafeInteger(data.placementSequence))
        socket.placementAck = data.placementSequence
      if (data.id === '双抽杯' && Number.isSafeInteger(data.drawSequence)) {
        socket.drawAck = data.drawSequence
        if (!before && hands.every(Boolean))
          socket.draw = { sequence: data.drawSequence, cups: hands.slice() }
      }
      if (
        (data.id === '捣棒沿壁' || data.id === '捣棒中心') &&
        Number.isSafeInteger(data.rodSequence)
      )
        socket.rodAck = data.rodSequence
      if (target?.hits > hits)
        strikeCue = {
          seq: (strikeCue?.seq ?? 0) + 1,
          hits: strikeTone(target),
          pad: Number.isInteger(data.id) ? data.id : target.impact?.source === 'grip'
            ? [s.positions[seat].x, s.positions[seat].z] : null,
          edge: target.impact?.edge,
          day: s.day,
          at: s.time,
        }
      // Acknowledgement and the resulting hand state must travel together,
      // even if backpressure defers this snapshot to a later tick.
      if (
        data.expectedTool === '端珠盒' &&
        Number.isSafeInteger(data.scoopSequence)
      )
        socket.scoopAck = data.scoopSequence
      // A skipped snapshot must also skip its gesture. Never queue an
      // independent reach that could later play against another cup.
      const handMove = staleGrip || distant ? undefined : exchange?.()
      const sent = send(seat)
      send(1 - seat, handMove)
      const falling = staleGrip || distant ? null : drop?.()
      const other = seats[1 - seat]
      if (falling && other?.active)
        other.send(JSON.stringify({ peerDrop: falling }))
      socket.send(
        JSON.stringify({
          msg,
          transfer: !sent || staleGrip || distant
            ? null
            : (handMove ??
              falling ??
              transfer(data.id, data.h, before, hands[data.h], s, stockBefore)),
        }),
      )
    }
  })
  socket.on('close', () => {
    clearTimeout(timer)
    if (seat < 0) return
    releaseTap(s, seat)
    breakWalk(s, seat)
    pass.cancel()
    seats[seat] = null
    if (s.mover === seat) {
      delete s.slide
      s.mover = s.moving = null
    }
    save()
  })
  socket.on('error', () => socket.terminate())
})
setInterval(() => {
  for (const socket of seats) {
    // A ping cannot overtake the initial message on an ordered socket.
    if (!socket || socket.syncEntry) continue
    if (!socket.alive) socket.terminate()
    else {
      socket.alive = false
      socket.ping()
    }
  }
}, 10000)
let last = performance.now(),
  frames = 0
setInterval(() => {
  const now = performance.now()
  // Native pong survives a frozen tab. Require a reply from the game
  // itself before allowing an unattended shift to keep running.
  for (const socket of seats) {
    if (!socket || socket.readyState !== 1) continue
    if (socket.syncEntry) {
      if (now >= socket.entryDeadline) socket.terminate()
      continue
    }
    if (!socket.active) {
      if (socket.probe != null && now - socket.probe >= 5000) socket.terminate()
      continue
    }
    // A lost Esc stops the client's pose watchdog, but its tab can
    // still echo probes. Sequenced clients send poses even standing still.
    const poseExpired = socket.poseSequence != null && now - socket.lastPoseAt >= 5000
    const probeExpired = socket.probe != null && now - socket.probe >= 5000
    if (poseExpired || probeExpired) {
      socket.active = false
      socket.terminate()
      continue
    }
    if (socket.probe == null && now >= (socket.nextProbe ?? 0)) {
      socket.probe = now
      socket.nextProbe = now + 1000
      socket.send(JSON.stringify({ shiftProbe: now }))
    }
  }
  if (s.tapGrip) {
    const owner = seats[s.tapGrip.seat]
    if (!owner?.active || now - owner.lastPoseAt > 750)
      releaseTap(s, s.tapGrip.seat)
  }
  const active = seats.some((c) => c?.active)
  if (active) {
    const dt = Math.min(0.25, (now - last) / 1000)
    seats.forEach((socket, i) => {
      if (socket?.active) dwell(s, i, s.positions[i], dt)
    })
    tick(
      s,
      dt,
      s.positions.flatMap((p, i) => {
        if (!seats[i]?.active) return []
        if (load(i)) return footprint(p, load(i))
        const target = seats[i].pours
          .read(s, now, i ? s.partner : s)
          .filter(Number.isInteger)
        const lane = target.length
          ? target.flatMap((j) => pouringLane(p, pads[j]))
          : [p]
        return lane.concat(doseLane(i ? s.partner : s, p, s.time))
      }),
      seats[0]?.active && seats[1]?.active,
      seats[0]?.active ? s.positions[0] : null,
      seats[1]?.active ? s.positions[1] : null,
    )
  }
  last = now
  frames++
  if (active || frames % 20 === 0) {
    for (const seat of [0, 1]) {
      const socket = seats[seat]
      // When only the uplink fails, no pose can carry an acknowledgement.
      // Keep the live valve and partner actions visible until the watchdog
      // pauses that seat. Do not let this affect the other connection.
      const silent = socket?.active && now - socket.lastPoseAt > 250
      const changed =
        (socket?.stream.ready() || (silent && frames % 5 === 0)) &&
        send(seat, undefined, false)
      if (
        !changed &&
        frames % 20 === 0 &&
        socket?.idlePulse &&
        socket.readyState === 1 &&
        !socket.bufferedAmount
      )
        socket.send('{"idlePulse":1}')
    }
  }
  if (frames % 20 === 0 && seats.some(Boolean)) save()
}, 50)
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    process.exit(save() ? 0 : 1)
  })
http.prependListener('error', error => {
  console.error('联机开店失败 · ' + (error.code === 'EADDRINUSE'
    ? '端口已被占用，请关闭原主机或用 PORT 指定其他端口。'
    : error.message))
  process.exit(1)
})
http.listen(Number(process.env.PORT ?? 4174), host, () => {
  if (packed) {
    console.log('双人店 · 第 ' + s.day + ' 天 · 已交 ' + s.served + ' 杯')
    console.log('主机存档 ' + file + ' · 按 Ctrl+C 保存退出')
    console.log('本机用席位 1，搭档用席位 2。重启后用新链接回到原席位。')
  }
  if (host !== '127.0.0.1' && host !== 'localhost')
    console.log('仅限可信内网，链接限本次启动。请把第二条单独发给搭档。')
  keys.forEach((key, i) =>
    console.log(
      '席位' +
        (i + 1) +
        ' http://' +
        host +
        ':' +
        http.address().port +
        '/#coop=' +
        key,
    ),
  )
})
