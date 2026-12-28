import { bindGesture } from './grip-contact.js'
import { shiftDesk } from './shift-desk.js'
import { supplyIntent } from './supply-intent.js'
import { rackIntent } from './rack-intent.js'
import { cleaningIntent } from './hygiene.js'
import { shiftLink } from './shift-link.js'
import { pearlIntent } from './pearl-source.js'
import { plannedWater } from './prep-screen.js'
import { stackIntent, stripIntent } from './prep.js'
import { strikeTone } from './lemon.js'
import { handDeadline } from './relief.js'
import { shiftWarning } from './shift-warning.js'
import { packingIntent } from './packing.js'
import { handPeriod } from './drinks.js'
import { moduleLocation } from './layout.js'
import { pairStart } from './paired.js'
import { placeKey } from './occupancy.js'
import { entryWait, receiver } from './sync.js'
export const online = location.hash.startsWith('#coop=')
export function connect(
  s,
  cam,
  update,
  notify,
  strike,
  shake,
  peerDrop,
  pearl,
  peerMove,
  interruptShift,
  releaseControls,
) {
  const intro = document.querySelector('#intro article')
  // Keep the real button and its pointer-lock handler when changing lobbies.
  const start = intro.querySelector('#start')
  start.textContent = '点击上工'
  start.disabled = true
  intro.innerHTML = `
    <small>双人当班 · 独立联机存档</small>
    <h1>一起上工</h1>
    <section class="punch"><span id="link">正在连接门店…</span></section>
    <button hidden id="retrySeat" type="button">重新检查席位</button>
    <p id="entryError" role="alert" hidden></p>
    <p id="shiftRecovery" role="status" hidden>主机从上一份备份恢复了门店。上工前请核对手中物品和待交订单。</p>
    <section id="shiftDesk" hidden></section>
    <section class="crewKeys">
      <strong>两个人都按 <kbd>Esc</kbd> 才会暂停。搬台中暂停会把台放回原位。</strong><br>
      首日按 <kbd>H</kbd> 看分工，一人泡茶，一人备瓜。<br>
      面对面按 <kbd>Y</kbd> 左手、<kbd>U</kbd> 右手。拿着递出，空手接稳。<br>
      WASD 移动，左右键操作，Tab 查单，R 配方，Home 转向前台。
    </section>
    <button id="study">▶ 总部实操课 · 21 节</button>`
  intro.querySelector('.punch').prepend(start)
  const label = document.querySelector('#link')
  const desk = document.querySelector('#shiftDesk')
  function showDesk() {
    if (active || !state.ready) return
    const text = shiftDesk(s, state.seat, state.peer)
    if (desk.textContent !== text) desk.textContent = text
    desk.hidden = false
  }
  const state = { ready: false, seat: null, peer: '离线' }
  function setReady(ready) {
    state.ready = ready
    start.disabled = !ready
  }
  // Queue the return sweep immediately after changing grip. The host
  // still checks the requested side and cup revision on each impact.
  let rodSequence = 0,
    rodIntent = null
  let placementSequence = 0,
    awaitingPlacement = null
  const link = shiftLink()
  let poseSequence = 0
  let scoopSequence = 0
  let drawSequence = 0,
    awaitingDraw = null
  function drawing() {
    return (
      awaitingDraw != null &&
      awaitingDraw !== s.drawAck &&
      !s.hands.some(Boolean)
    )
  }
  let socket,
    lastWorld = 0,
    active = false
  // Keep the revision from the actual contact, never re-aim queued tea
  // at a replacement cup. Flush before any other action changes the hands.
  const pending = [null, null]
  function flush(h) {
    const packet = pending[h]
    pending[h] = null
    if (packet) transmit(packet)
  }
  function pour(h, id, target, dt) {
    if (!active || !state.ready || !(dt > 0)) return
    const revision = s.revisions?.[target]
    const sourceGrip = s.gripIds?.[h]
    const receiverGrip = target === '手中' ? s.gripIds?.[1 - h] : undefined
    const prev = pending[h]
    if (
      prev &&
      (prev.sourceGrip !== sourceGrip || prev.receiverGrip !== receiverGrip ||
        prev.id !== id || prev.revision !== revision || prev.contact + dt > 0.1)
    )
      flush(h)
    const packet = (pending[h] ??= { id, h, revision, sourceGrip, receiverGrip, contact: 0 })
    packet.contact += dt
    if (packet.contact >= 0.05) flush(h)
  }
  function send(data = {}) {
    flush(0)
    flush(1)
    transmit(data)
  }
  let worldAck
  function transmit(data) {
    if (!state.ready || socket.readyState !== 1) return
    const { x, z } = cam.position
    bindGesture(s, data)
    if (data.id === '按单烧水') data.waterTarget = plannedWater(s)
    if (data.expectedTool === '端珠盒') data.scoopSequence = ++scoopSequence
    if (data.id === '捣棒沿壁' || data.id === '捣棒中心') {
      data.rodSequence = ++rodSequence
      rodIntent = { h: data.h, edge: data.id === '捣棒沿壁' }
    }
    const left = pairStart(data.id)
    if (data.id != null) {
      data.pearlBatch = pearlIntent(s, data.id)
      if (data.id === '烧水机' || data.id === '珍珠锅')
        data.cartonStage = s.cartons?.[data.id] ?? 0
      if (
        (data.id === '茶阀' || data.id === '小流量') &&
        awaitingPlacement != null &&
        s.placementAck !== awaitingPlacement &&
        !s.open &&
        !s.slots[1]
      )
        data.afterPlacement = awaitingPlacement
      awaitingPlacement = null
      const item = s.hands[data.h]
      if (
        data.id === 1 &&
        !data.move &&
        !s.open &&
        !s.sensor &&
        !s.slots[1] &&
        item &&
        (!item.tool || item.tool === '五连杯')
      )
        data.placementSequence = awaitingPlacement = ++placementSequence
      if (left != null && data.id.startsWith('双放') && drawing())
        data.afterDraw = awaitingDraw
      awaitingDraw = null
      if (data.id === '双抽杯' && !s.hands.some(Boolean))
        data.drawSequence = awaitingDraw = ++drawSequence
    }
    const revision = data.revision ?? s.revisions?.[left ?? placeKey(data.id, data.h)]
    socket.send(
      JSON.stringify({
        ...data,
        station: moduleLocation(s, data.id),
        stripTail: typeof data.id === 'string' && /^(排签|签瓜)/.test(data.id)
          ? stripIntent(s, data.h) : undefined,
        stackCount: data.id === '五连杯' ? stackIntent(s, data.h) : undefined,
        supplyPass: supplyIntent(s, data.id, data.h),
        rackPass: rackIntent(s, data.id, data.h),
        cleaningPass: cleaningIntent(s, data.id, data.h) ?? null,
        bagIntent: packingIntent(s, data.id, data.h),
        revision,
        rightRevision: left != null ? s.revisions?.[left + 1] : undefined,
        active,
        gripEpoch: s.gripEpoch ?? 0,
        worldAck,
        poseSequence: ++poseSequence,
        pos: { x, z, yaw: cam.rotation.y, pitch: +cam.rotation.x.toFixed(4) },
      }),
    )
    if (data.id != null && active && s.poseAck != null)
      link.sent(poseSequence, performance.now(), data.id, data.h)
  }
  const retry = intro.querySelector('#retrySeat')
  let reconnect, firstFrameBy = 0, checkingSeat = false, away = false
  retry.onclick = () => {
    checkingSeat = false
    open()
  }
  function open() {
    if (away) return
    clearTimeout(reconnect)
    retry.hidden = true
    label.textContent = '正在连接门店…'
    firstFrameBy = performance.now() + entryWait()
    worldAck = undefined
    const receive = receiver()
    socket = new WebSocket('ws://' + location.host + '/play')
    socket.onopen = () =>
      socket.send(JSON.stringify({ key: location.hash.slice(6), compact: 1, spans: 1, paced: 1, syncEntry: 1, idlePulse: 1, shiftStorage: 1 }))
    socket.onmessage = (e) => {
      if (socket.readyState !== 1) return
      const data = JSON.parse(e.data)
      if (data.entryBytes > 0 && !state.ready) {
        // Also allow the uncompressed fallback to finish over a slow link.
        firstFrameBy = performance.now() + entryWait(data.entryBytes)
        label.textContent = '接收门店和最近 ' + data.receipts + ' 天账单…'
        return
      }
      if (data.shiftStorage) {
        const warning = document.querySelector('#saveWarning')
        warning.textContent = data.shiftStorage.failed
          ? '主机未能保存，正在重试。请检查磁盘和文件权限，暂勿停服。'
          : ''
        warning.hidden = !data.shiftStorage.failed
        document.querySelector('#shiftRecovery').hidden = !data.shiftStorage.recovered
        return
      }
      if (data.idlePulse === 1) {
        lastWorld = performance.now()
        return
      }
      if (data.shiftProbe != null || data.s || data.patch)
        lastWorld = performance.now()
      if (data.shiftProbe != null) {
        socket.send(JSON.stringify({ shiftEcho: data.shiftProbe }))
        return
      }
      if (data.adjust) {
        if (data.turnBlocked) cam.rotation.y = data.adjust.yaw
        cam.position.set(data.adjust.x, 1.57, data.adjust.z)
        if (data.reentry && active) notify(data.reentry)
        return
      }
      if (!data.s && !data.patch) {
        if (data.peerDrop) peerDrop?.(data.peerDrop)
        else notify(data.msg, data.transfer)
        return
      }
      const first = !state.ready
      state.seat = data.seat
      const justLeft = !first && state.peer === '上工' && data.peer !== '上工'
      state.peer = data.peer
      const previousPress = s.press?.count ?? 0
      const previousPearl = s.pearlCue?.seq
      const previous = s.strikeCue?.seq
      const previousEpoch = s.gripEpoch
      const previousHands = s.hands
      receive(s, data)
      // An active seat echoes on its next pose. A resting seat sends no
      // poses, but its desk must keep receiving the partner's deadlines.
      if (data.frame != null) {
        worldAck = data.frame
        if (first && s.syncEntry) {
          label.textContent = '核对最新杯位和店钟…'
          firstFrameBy = performance.now() + entryWait()
          socket.send(JSON.stringify({ worldAck, receiptOnly: true }))
          return
        }
        if (!active && worldAck % 3 === 0)
          socket.send(JSON.stringify({ worldAck, receiptOnly: true }))
      }
      link.received(s.poseAck)
      if (!first && state.peer === '上工' && data.peerMove)
        peerMove?.(data.peerMove)
      const warning = shiftWarning(s)
      const held = active ? '' : handDeadline(s, s.hands)
      if (first || state.peer === '上工' || !warning) state.coverUntil = 0
      else if (justLeft) state.coverUntil = s.time + 6
      state.cover =
        state.peer === '上工' && s.peerQuiet
          ? '搭档操作中断 · ' + (warning || '先照看当班设备') + '\n'
          : state.coverUntil > s.time
          ? '搭档' + state.peer + ' · ' + warning + '\n'
          : ''
      if (
        first ||
        s.rodAck === rodSequence ||
        s.hands[rodIntent?.h]?.tool !== '捣棒'
      )
        rodIntent = null
      if (!first)
        s.hands.forEach((c, h) => {
          if (
            c?.shakenAt != null &&
            previousHands[h]?.lid &&
            previousHands[h].shakenAt !== c.shakenAt &&
            s.time - c.shakenAt < handPeriod
          )
            shake?.(h, c)
        })
      const landing = s.pearlCue
      if (
        !first &&
        landing &&
        landing.seq !== previousPearl &&
        landing.day === s.day &&
        s.time - landing.at < 0.4
      )
        pearl?.(landing)
      const cue = s.strikeCue
      if (
        !first &&
        cue &&
        cue.seq !== previous &&
        s.day === cue.day &&
        s.time - cue.at < 0.4
      )
        strike(cue.hits, cue.edge, cue.pad)
      // Network frames replace the shop before the local frame loop runs.
      // Only play a recent physical impact, never a reconnect backlog.
      if (!first && s.press?.count > previousPress) {
        const pad = s.press.index
        const c = s.slots[pad]
        if (
          c?.impact?.source === 'press' &&
          c.impact.day === s.day &&
          s.time - c.impact.at < 0.16
        )
          strike(strikeTone(c), c.impact.edge, pad, true)
      }
      if (first || previousEpoch !== s.gripEpoch) {
        pending.fill(null)
        rodIntent = awaitingPlacement = awaitingDraw = null
        scoopSequence = s.scoopAck ?? 0
        if (!first) releaseControls()
        const pos = s.positions[data.seat]
        cam.position.set(pos.x, 1.57, pos.z)
        cam.rotation.y = pos.yaw
        if (pos.pitch != null) cam.rotation.x = pos.pitch
        firstFrameBy = 0
        checkingSeat = false
        setReady(true)
      }
      showDesk()
      label.textContent =
        '席位 ' +
        (data.seat + 1) +
        ' · 搭档' +
        data.peer +
        (warning ? ' · ' + warning : '') +
        (held ? ' · ' + held : '')
      if (
        data.s ||
        ['layout', 'moving', 'mover'].some((k) => Object.hasOwn(data.patch, k) || data.removed?.includes(k))
      )
        update()
    }
    socket.onclose = (e) => disconnect(e.code)
  }

  function disconnect(code) {
    // Don't wait for a close handshake on an already silent link. Late
    // events from this socket must not clear the new seat or send poses.
    socket.onopen = socket.onmessage = socket.onclose = null
    if (socket.readyState < 2) socket.close()
    firstFrameBy = 0
    clearTimeout(reconnect)
    link.reset()
    state.delay = false
    pending.fill(null)
    awaitingPlacement = null
    awaitingDraw = null
    desk.hidden = true
    setReady(false)
    active = false
    interruptShift()
    if (away) return
    if (code === 4003) {
      label.textContent = '链接已失效，请用本次启动的新链接'
      return
    }
    if (code === 4004) {
      if (checkingSeat) {
        label.textContent = '这个席位仍有人，请用另一条链接，或等原窗口退出。'
        retry.hidden = false
        return
      }
      checkingSeat = true
      label.textContent = '席位被占用，正在核对原窗口，约六秒后重试…'
      reconnect = setTimeout(open, 6000)
      return
    }
    label.textContent = '连接中断，重新连接中…'
    reconnect = setTimeout(open, 1500)
  }
  open()
  setInterval(() => {
    if (away) return
    if (firstFrameBy && performance.now() >= firstFrameBy) {
      disconnect()
      label.textContent = '等不到门店数据，正在重连…'
      return
    }
    if (!active) {
      // A sleeping page still needs fresh deadlines when the peer is busy.
      if (state.ready && performance.now() - lastWorld > 4500) {
        disconnect()
        label.textContent = '当班消息中断，更新中…'
      }
      return
    }
    // Stop input even if TCP hasn't reported a broken downlink yet.
    // Send a pause before closing so the partner can take over at once.
    const now = performance.now()
    const status = link.status(now)
    state.delay = status === 'slow'
    if (now - lastWorld > 3000 || status === 'lost') {
      interruptShift()
      disconnect()
      label.textContent = now - lastWorld > 3000
        ? '收不到门店消息，操作已暂停，正在重连…'
        : '未收到门店确认，已暂停，正在重连…'
      return
    }
    send()
    if (state.ready && s.poseAck != null) link.sent(poseSequence, now)
  }, 50)
  window.addEventListener('pagehide', () => {
    away = true
    disconnect()
  })
  window.addEventListener('pageshow', () => {
    if (!away) return
    away = false
    checkingSeat = false
    open()
  })
  return Object.assign(state, {
    send,
    pendingAction: id => link.pending(performance.now(), id),
    pour,
    flush,
    drawing,
    rodAim(h) {
      return rodIntent?.h === h ? rodIntent.edge : !!s.hands[h]?.edge
    },
    scoopPending() {
      return scoopSequence > (s.scoopAck ?? 0)
    },
    play(value) {
      if (!value) {
        link.reset()
        state.delay = false
        pending.fill(null)
        awaitingPlacement = null
        awaitingDraw = null
      }
      if (value && !active) lastWorld = performance.now()
      active = value
      if (!active) {
        intro.scrollTop = 0
        showDesk()
      }
      send({ shiftChange: true })
    },
  })
}
