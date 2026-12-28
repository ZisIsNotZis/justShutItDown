import { heldTapCue } from './tap-coach.js'
import { shiftOrders } from './shift-orders.js'
import { menuBlock } from './daily-limit.js'
import { schoolParty } from './school-party.js'
import { panelFit } from './panel-fit.js'
import { singlePressOrder, stageOrder, startRow } from './stage-guide.js'
import { shiftWarning } from './shift-warning.js'
import { pairAdvice, pairContext } from './crew-guide.js'
import { openingNote } from './opening-note.js'
import { milkSugarBlock } from './paired-dose.js'
import { doseDistanceHint } from './counter-dose.js'
import { handsAtPause } from './stance.js'
import { preference } from './saves.js'
import { closingGuide } from './closing-guide.js'
import { approachKey, reachableFace, waypoint } from './wayfinding.js'
import { guide, focusTicket } from './guide.js'
import { recipe, description } from './drinks.js'
import { clock } from './day.js'
import { wager } from './report.js'
export function coaching(s, cam, targets, online, hit, pairedSeat, officeBounds, localSeat = pairedSeat) {
  const card = document.querySelector('#coach'),
    label = card.querySelector('strong'),
    marker = document.querySelector('#marker')
  let walkKey, walkTarget, alternateFace
  let sight, sightFaces, lessonStep, bearing
  const walkPoint = cam.position.clone()
  const patch = cam.position.clone().set(0, 0, 0)
  const checkedFrom = cam.position.clone()
  const byId = new Map()
  for (const m of targets) {
    const k = m.userData.id
    if (!byId.has(k)) byId.set(k, [])
    const list = byId.get(k)
    if (
      m.geometry.type === 'PlaneGeometry' &&
      !(k === '烧水机' && m.position.y < 1.2)
    )
      list.unshift(m)
    else list.push(m)
  }
  function savedRow(key) {
    const row = preference(key)
    return !online && ['left', 'right'].includes(row) && row
  }
  let bulkRow = savedRow('stageCups')
  let shortRow = savedRow('shortCups')
  let singlePress = !online && preference('singlePress') === 'on'
  const rowOrder = (focus) =>
    (focus && s.book.queue.find((o) => o.id === focus.id)) || s.book.queue[0]
  const currentRow = (order) => (order?.qty <= 4 ? shortRow : bulkRow)
  const busyRow = () =>
    s.hands.some(
      (c) => c?.tool === '五连杯' || c?.tool === '标签' || c?.tool === '瓜盆',
    )
  function canChooseRow(order) {
    if (singlePressOrder(s, order)) return true
    if (!stageOrder(order) || busyRow()) return false
    return (
      order.qty > 4 || startRow(s, order, 'right') || startRow(s, order, 'left')
    )
  }
  let alternate = !online && preference('alternateCups') === 'on'
  const cleanupPreference = online ? 'crewCleanup' : 'earlyCleanup'
  let earlyCleanup = preference(cleanupPreference) === 'on'
  let earlyFruit = preference('earlyFruit') !== 'off'
  const mode = preference('coach')
  let continuous = !online && mode === 'continuous'
  let enabled =
    !online &&
    (continuous || mode === 'on-' + s.day || (s.day === 1 && mode !== 'off'))
  function saveMode() {
    if (!online)
      preference(
        'coach',
        continuous ? 'continuous' : enabled ? 'on-' + s.day : 'off',
      )
  }
  let closing = false
  const heading = card.querySelector('small')
  const turn = document.querySelector('#turn')
  const dot = document.querySelector('#dot')
  const info = document.querySelector('#info')
  const tips = document.querySelector('#tips')
  const fit = panelFit(
    info,
    document.querySelector('#receipt'),
    card,
    tips,
    marker,
    (w, h) => officeBounds(cam, w, h),
  )
  function pause(first) {
    if (online) return
    const opening = first && s.day === 1 && !s.time && !s.served
    document.querySelector('#call').hidden = !opening
    document.querySelector('#intro article').scrollTop = 0
    const cue = document.querySelector('#openingCue')
    cue.hidden = !opening || s.cartons?.烧水机 !== 2
    if (!cue.hidden) cue.querySelector('span').hidden = enabled
    document.querySelector('#resume').hidden = opening
    document.querySelector('#shift').textContent =
      '第 ' +
      s.day +
      ' 天　' +
      clock(s.time) +
      '　·　' +
      (s.phase === 'closed'
        ? '已打烊'
        : s.phase === 'prep'
          ? '开早中'
          : s.book.accepting
            ? (menuBlock(s)?.status ?? '接单中')
            : '已停单')
    const pending = document.querySelector('#shiftOrders')
    pending.textContent = opening ? '' : shiftOrders(s)
    const holding = handsAtPause(s)
    const next = closing
      ? closingGuide(s, undefined, earlyFruit, bulkRow, shortRow, singlePress)
      : enabled && !opening && s.phase !== 'closed'
        ? guide(
            s,
            undefined,
            [null, null],
            continuous,
            earlyFruit,
            bulkRow,
            earlyFruit,
            alternate,
            shortRow,
            earlyCleanup,
            singlePress,
          )
        : null
    document.querySelector('#status').textContent =
      s.phase === 'closed'
        ? '日结单还在，回店按 Enter 下班。'
        : [holding, shiftWarning(s) || next?.[1]].filter(Boolean).join('。') ||
          '手上和台上的东西都还在。'
    document.querySelector('#bet').textContent = wager(s)
    document.querySelector('#start').textContent = opening
      ? '签了，开店！'
      : '点击回店'
  }
  pause(true)
  return {
    relayAdvice() {
      if (
        !continuous ||
        closing ||
        online ||
        !s.auto ||
        !s.book.queue.some((o) => o.items && o.pickupAt != null)
      )
        return ''
      return alternate
        ? '双手接力已开 · 留意下一张签的杯号'
        : 'Shift+N 开双手接力 · 趁定量阀接茶，另一手取杯贴签'
    },
    fit,
    sight: () => sight,
    bearing: () => bearing,
    lessonStep: () => lessonStep,
    clearFace: () => sight && sightFaces && reachableFace(sightFaces, cam, hit),
    tapLesson: () => !card.hidden && lessonStep?.[0] === '茶阀',
    firstCup: () => !card.hidden && !closing && s.day === 1 && !s.served,
    clearSight: () => {
      sight = null
      bearing = null
    },
    pause,
    closing() {
      closing = !closing
    },
    toggleStage(shift = false) {
      if (shift) {
        if (!continuous || closing || online || !s.auto) return
        alternate = !alternate
        preference('alternateCups', alternate ? 'on' : 'off')
        return
      }
      if (!enabled || closing || online) return
      const selected = rowOrder(focusTicket(s, continuous, undefined, alternate))
      if (!canChooseRow(selected)) return
      if (singlePressOrder(s, selected)) {
        singlePress = !singlePress
        preference('singlePress', singlePress ? 'on' : 'off')
        return
      }
      const stage = currentRow(selected)
      const next =
        stage === 'right' ? 'left' : stage === 'left' ? false : 'right'
      if (selected.qty <= 4) {
        shortRow = next
        preference('shortCups', next || 'off')
      } else {
        bulkRow = next
        preference('stageCups', next || 'off')
      }
    },
    toggleCleanup() {
      if (online && pairedSeat?.() === 1) return '一号位 Shift+J 切换空档清运 · 你接茶'
      earlyCleanup = !earlyCleanup
      preference(cleanupPreference, earlyCleanup ? 'on' : 'off')
      return earlyCleanup
        ? '跟单 · 闻到味就趁空档清运，已派员工时由员工处理'
        : '跟单 · 有单时先做杯，满桶照常提醒'
    },
    openingCleanup() {
      if (s.prepper?.autoClean)
        return s.prepper.active ? '小禾常清 · 搬箱、备料也占她的手，过道留空'
          : '小禾常清，但她在休息 · 先叫她回来或自己清'
      if (online && pairedSeat?.() === 1) return '一号位可用 Shift+J 排清运，二号位也能帮忙清皮'
      return (enabled ? '' : 'H 开跟单 · ') + (earlyCleanup
        ? '已排空档清运 · Shift+J 改回先做杯'
        : 'Shift+J 排空档清运 · 闻到味时找空档清皮')
    },
    cleanupKey() {
      return (!online || pairedSeat?.() !== 1) && enabled && !closing
        ? earlyCleanup
          ? ' · Shift+J 先做杯'
          : ' · Shift+J 空档清运'
        : ''
    },
    toggleFruit() {
      if (!continuous || closing || s.phase === 'closed') return
      earlyFruit = !earlyFruit
      if (!online) preference('earlyFruit', earlyFruit ? 'on' : 'off')
    },
    toggle(chain = false) {
      if (chain) {
        closing = false
        enabled = true
        continuous = !continuous
        saveMode()
        return
      }
      if (closing) {
        closing = false
        return
      }
      enabled = !enabled
      continuous = false
      saveMode()
    },
    update(active, aim, tilted, canLook, sweep, obstacles, picked, waitingFor, canOrient) {
      if (!continuous && s.phase === 'closed') enabled = false
      if (s.phase === 'closed') closing = false
      const show = (closing || enabled) && active && s.phase !== 'closed'
      card.hidden = !show
      lessonStep = null
      sight = null
      bearing = null
      card.classList.remove('orient')
      marker.hidden = true
      turn.hidden = true
      if (!show) {
        alternateFace = null
        walkKey = null
        dot.classList.remove('aligned')
        return
      }
      const pending =
        closing && s.phase === 'service' && s.book.queue.length > 0
      const seat = online ? pairedSeat?.() : null
      const pair = (!closing || (pending && !s.book.accepting)) && online && pairContext(s, seat, continuous || pending, earlyFruit && !closing)
      const focus =
        (!closing || pending) && focusTicket(s, continuous || pending, pair, alternate && !closing)
      const selected = rowOrder(focus)
      const stage = currentRow(selected)
      const lane = pair?.lane
      const advice = closing
        ? closingGuide(s, tilted, earlyFruit, bulkRow, shortRow, singlePress, seat, pair)
        : guide(
            s,
            focus,
            tilted,
            continuous,
            earlyFruit,
            bulkRow,
            earlyFruit,
            alternate,
            shortRow,
            earlyCleanup && seat !== 1,
            singlePress,
            pair,
          )
      const worker = s.staff
      const moveAside = continuous && !s.open && worker?.task === '借过一下！' &&
        ['糖泵', '读签头', '鲜奶'].includes(worker.target) && worker.yieldSeat === (seat ?? 0) && worker.yieldKey && worker.yieldDistance &&
        s.hands.some(c => c?.label && !c.tool && !c.dose) &&
        /阿满接第|等阿满|帮阿满/.test(advice[1])
      const lever = heldTapCue(s, online ? localSeat?.() : 0)
      const [id, actionText, handTicket, wanted] = lever
        ? ['茶阀', lever]
        : moveAside
        ? [null, '先按 ' + worker.yieldKey + ' 让出奶糖档 · 挪 ' + Math.round(worker.yieldDistance * 100) + ' 厘米再交杯']
        : pairAdvice(s, pair, advice, focus)
      const side = /^(右键|按住? [EX] )/.test(actionText) ? 1 : 0
      const text = id === '鲜奶' && (actionText.includes('加 130 ml 鲜奶') || actionText.includes('帮阿满加奶')) &&
        !milkSugarBlock(s, side) && !doseDistanceHint(s.hands[side], '单杯奶糖', cam.position)
        ? (side ? '右手' : '左手') + '对准奶柜按空格，按签连打奶糖'
        : actionText
      // Show the serial of the cup being worked on, even when both hands hold the same drink.
      const activeCup =
        id === '茶阀' || (id === 1 && s.slots[1])
          ? s.slots[1]
          : text.startsWith('右键取同款')
            ? s.slots[id]
            : s.hands[side]
      const pouring =
        s.jug?.scales &&
        typeof id === 'number' &&
        s.hands.some((c) => c?.tool === '分茶壶') &&
        s.slots[id]?.label
      const milkTarget =
        typeof id === 'number' &&
        s.hands[text.startsWith('右键') ? 1 : 0]?.tool === '定量奶壶' &&
        s.slots[id]?.label
      const holdingStrip = s.hands.some((c) => c?.strip)
      card.classList.toggle('betweenHands', holdingStrip)
      const sweeping =
        typeof id === 'number' &&
        s.hands.find((c) => c?.tool === '标签')?.strip[0]
      const order = focus && s.book.queue.find((o) => o.id === focus.id)
      const ticket =
        milkTarget ||
        handTicket ||
        sweeping ||
        pouring ||
        (focus &&
        activeCup?.label?.id === focus.id &&
        !activeCup.label.void &&
        (!order?.items ||
          (stage && schoolParty(order)) ||
          (alternate && continuous && order?.pickupAt != null))
          ? activeCup.label
          : focus)
      const title = lane
        ? '双人开早 · ' + lane + ' / H 收起'
        : closing
        ? pending
          ? '尾单' +
            (ticket
              ? ' #' +
                ticket.id +
                ' · ' +
                (ticket.qty > 1 ? ticket.n + '/' + ticket.qty + ' ' : '') +
                description(ticket)
              : ' · 还剩 ' + s.book.queue.length + ' 单') +
            '　/　C 收起'
          : seat != null && s.phase === 'service' && !s.staff && !s.prepper
            ? (seat ? '收尾 · 洗设备' : '收尾 · 清台结账') + '　/　C 收起'
            : '打烊收尾　/　C 收起'
        : continuous
          ? '连单' +
            (ticket
              ? ' #' +
                ticket.id +
                (ticket.qty > 1 ? ' · ' + ticket.n + '/' + ticket.qty : '') +
                ' ' +
                (pair && (ticket.qty === 1 || pair.group) ? description(ticket) : recipe(ticket).name)
              : '') +
            '　/　H 收起'
          : ticket?.qty > 1
            ? '#' +
              ticket.id +
              ' · ' +
              ticket.n +
              '/' +
              ticket.qty +
              ' ' +
              recipe(ticket).name +
              '　/　H 收起'
            : ticket && !ticket.void
              ? '跟单 #' + ticket.id + ' · ' + description(ticket) + ' · H 收起'
              : s.served || (s.book.queue.length && !s.book.queue[0].admin)
                ? '跟单　/　H 收起'
                : s.day > 1 && s.phase === 'prep'
                  ? '开早备料　/　H 收起'
                  : s.phase === 'prep' && s.day === 1
                    ? openingNote(s) + ' / H 收起'
                    : '第一杯　/　H 收起'
      const caption = s.day === 1 && !s.served ? title + ' · K 查课' : title
      if (heading.textContent !== caption) heading.textContent = caption
      // A delayed frame can still recommend the action just sent. Don't
      // keep steering the camera or cue another click on that station.
      if (id != null && waitingFor?.(id)) {
        alternateFace = null
        walkKey = null
        dot.classList.remove('aligned')
        card.classList.remove('aligned', 'glance')
        label.textContent = '已发出，先别重复点'
        return
      }
      lessonStep = [id, text]
      const targetId = id === '撤临期瓜' ? '加瓜' : id
      const faces = byId.get(targetId)
      const visible = (x) => x.visible && x.parent.visible
      let m = faces?.find(visible)
      let direction = ''
      const short = doseDistanceHint(
        s.hands[side],
        id,
        cam.position,
      )
      // A lid and its sign share the bay id, but a direct hit overrides
      // the suggested pocket. Don't turn the crosshair green for another cup.
      const wrongLid =
        aim === targetId && wanted != null && picked?.number !== wanted
      const aimed = !wrongLid && !short && id != null && aim === targetId
      // Never substitute a different bag pocket, cup or held gesture.
      sightFaces =
        m &&
        canLook &&
        !sweep &&
        wanted == null &&
        !short &&
        !Number.isInteger(id)
          ? faces
          : null
      if (
        !sightFaces ||
        alternateFace?.userData.id !== targetId ||
        (alternateFace && !visible(alternateFace))
      )
        alternateFace = null
      // Retain the local point across camera turns, not across player steps.
      if (alternateFace && !checkedFrom.equals(cam.position)) alternateFace = null
      let dest
      if (alternateFace && !aimed) {
        const other = waypoint(alternateFace, cam, innerWidth, innerHeight, patch)
        if (other.turn || other.far) alternateFace = null
        else {
          m = alternateFace
          dest = other
        }
      }
      if (m && !aimed && !dest) dest = waypoint(m, cam, innerWidth, innerHeight)
      // Only search ordinary controls. Never change the requested cup,
      // pocket, or held sweep. Probe near misses and large out-of-reach signs.
      const nearMiss = dest && !dest.arrow && !dest.turn && !dest.far &&
        Math.abs(dest.x - 50) < 1.6 && Math.abs(dest.y - 50) < 2
      const wide = dest?.far && m.geometry.type === 'PlaneGeometry' &&
        m.geometry.parameters.width >= 0.5
      let blocked = false
      if (sightFaces && (nearMiss || wide)) {
        alternateFace = reachableFace(wide ? [m] : faces, cam, hit, patch)
        if (alternateFace) {
          checkedFrom.copy(cam.position)
          m = alternateFace
          dest = waypoint(m, cam, innerWidth, innerHeight, patch)
        } else blocked = nearMiss
      }
      if (short && dest) dest.far = true
      // Never cross a gap or a different order during a held gesture.
      const melonSweep = sweep?.[0]?.melonPass
      const adjacent =
        sweep &&
        stage &&
        (!closing || pending) &&
        Number.isInteger(id) &&
        id > (stage === 'left' ? 3 : 8) &&
        id < (stage === 'left' ? 8 : 13) &&
        (melonSweep
          ? s.slots[id - 1]?.fruit &&
            s.slots[id]?.label?.id === s.slots[id - 1]?.label?.id &&
            text.includes('按签加瓜')
          : !s.slots[id]) &&
        s.slots[id - 1]?.label &&
        sweep.every((p) => p.seen.has(id - 1) && !p.seen.has(id))
      if (canLook && !blocked && (!sweep || adjacent) && dest && !dest.turn && !dest.far)
        sight = m
      // Don't make a sweep or a close pour turn into a trip across the room.
      if (
        dest &&
        !sight &&
        canOrient &&
        !short &&
        wanted == null &&
        (dest.turn || (dest.far && dest.arrow))
      ) {
        bearing = m
        card.classList.add('orient')
      }
      dot.classList.toggle('aligned', aimed)
      card.classList.toggle('aligned', aimed)
      walkKey =
        dest?.far && !dest.turn && !s.moving && !s.hands.some((c) => c?.dose)
          ? approachKey(
              cam,
              m.getWorldPosition(walkPoint),
              walkTarget === m ? walkKey : null,
              obstacles?.(),
            )
          : null
      walkTarget = m
      if (dest?.turn) {
        direction = holdingStrip
          ? dest.turn === 'left'
            ? '↶ 往左转 · '
            : '往右转 ↷ · '
          : '转身 · '
        turn.hidden = holdingStrip
        turn.className = dest.turn
        turn.textContent = dest.turn === 'left' ? '↶ 往左转' : '往右转 ↷'
      } else if (dest) {
        direction = walkKey
          ? '走近 · 按 ' +
            walkKey +
            ' ' +
            { A: '左移', D: '右移', W: '向前', S: '后退' }[walkKey] +
            ' · '
          : dest.arrow === '▼'
            ? '低头 · '
            : dest.arrow === '▲'
              ? '抬头 · '
              : dest.far
                ? '走近 · '
                : dest.arrow
                  ? '看这里 · '
                  : pouring
                    ? '对准框内杯口 · '
                    : ''
        if (
          !direction &&
          !sweep &&
          !aimed &&
          Math.abs(dest.x - 50) < 1.6 &&
          Math.abs(dest.y - 50) < 2
        )
          direction =
            alternateFace && sight ? '按 T 对准 · ' : '没对上 · 往旁边挪一步 · '
        // Separate the walking direction from the object to aim at.
        const key = walkKey || ''
        if (marker.dataset.walk !== key) marker.dataset.walk = key
        const badge = !dest.arrow ? key || (sight ? 'T' : '') : ''
        const top = dest.y * innerHeight / 100 - dest.height / 2
        const below = top < 32 ||
          (Math.abs(dest.x - 50) * innerWidth / 100 < 25 &&
            top > innerHeight / 2 - 6 && top < innerHeight / 2 + 44)
        if (marker.dataset.badge !== badge) marker.dataset.badge = badge
        marker.classList.toggle('below', below)
        marker.classList.toggle('patch', !!alternateFace && !!(patch.x || patch.y))
        marker.hidden = false
        marker.style.left = dest.x + '%'
        marker.style.top = dest.y + '%'
        marker.style.width = dest.width + 'px'
        marker.style.height = dest.height + 'px'
        if (marker.textContent !== dest.arrow) marker.textContent = dest.arrow
      }
      const policy =
        continuous &&
        !closing &&
        (!s.book.queue.length ||
          (!earlyFruit && (id === '取杯' || s.hands.every((item) => !item))))
          ? lane
            ? earlyFruit ? '　J 暂缓订货' : '　J 恢复订货'
            : earlyFruit
            ? '　J 关闭提前订瓜、奶、干珠和续煮'
            : '　J 恢复提前订瓜、奶、干珠和续煮'
          : ''
      marker.classList.toggle('glance', !!sight)
      card.classList.toggle('glance', !!sight)
      const content =
        (adjacent && sight
          ? (melonSweep ? '端盆手别松' : '双键别松') +
            ' · 移鼠标或点 T 扫下一杯'
          : wrongLid
            ? '移到取餐牌，等绿圈套住 ' + wanted + ' 号杯'
            : direction + text) +
        policy +
        (continuous &&
        !closing &&
        !online &&
        s.auto &&
        order?.pickupAt != null &&
        order.items &&
        (id === '茶阀' || id === '取杯')
          ? alternate
            ? '　Shift+N 单杯做'
            : '　Shift+N 双手接力'
          : '') +
        (!online && !closing && canChooseRow(selected)
          ? '　N ' +
            (singlePressOrder(s, selected)
              ? singlePress
                ? '散单改手捣'
                : '散单用五杯锤'
              : stage === 'right'
                ? '改左排'
                : stage === 'left'
                  ? '恢复单杯'
                  : '右排连贴')
          : '')
      if (label.textContent !== content) label.textContent = content
    },
  }
}
