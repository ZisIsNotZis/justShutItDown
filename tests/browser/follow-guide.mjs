import { cutoff } from '../../src/day.js'
export async function followGuide(
  p,
  closing,
  resume = false,
  limit = 780,
  targetOrder,
  acceptedGoal,
  servedGoal,
) {
  return p.evaluate(
    async ({
      closing,
      resume,
      limit,
      targetOrder,
      acceptedGoal,
      servedGoal,
      stopAt,
    }) => {
      const trail = []
      let carried,
        blocked = 0
      let lastWalk,
        walkFrames = 0
      let tried = false,
        baseYaw = null
      const marker = document.querySelector('#marker'),
        text = document.querySelector('#coach strong')
      for (let i = 0; i < limit; i++) {
        step(0.06)
        if (window.reloadAfter && window.lastWork?.served >= window.reloadAfter) return trail
        const line = text.textContent
        if (window.studyRecovery && line.includes('已混料，茶超过')) {
          await window.studyRecovery()
          step(0.06)
        }
        if (servedGoal) {
          const state = read()
          if (
            state.served >= servedGoal ||
            (state.time >= stopAt && !state.book.queue.length)
          )
            return trail
          if (window.observeService) await window.observeService(state)
        }
        // When framing the cup keeps failing, follow the walk cue before
        // trying to centre it again. The aisle may need a detour.
        walkFrames = line === lastWalk ? walkFrames + 1 : 0
        lastWalk = line
        if (
          line.startsWith('走近 · 按 ') &&
          (line.includes('等小禾') || walkFrames >= 4)
        ) {
          const code = 'Key' + line.split('按 ')[1][0]
          onkeydown({ code })
          step(0.115)
          onkeyup({ code })
          continue
        }
        if (acceptedGoal) {
          const state = read()
          if (state.phase === 'service') {
            if (!state.book.accepting) throw Error('提前停单')
            window.peakQueue = Math.max(
              window.peakQueue || 0,
              state.book.queue.length,
            )
            if (
              state.served + state.book.queue.reduce((n, o) => n + o.left, 0) >=
              acceptedGoal
            )
              return trail
          }
        }
        if (window.lookTest != null) {
          if (
            !marker.hidden &&
            !tried &&
            !line.includes('边排边贴') &&
            marker.classList.contains('glance') &&
            Math.abs(parseFloat(marker.style.left) - 50) >= window.lookTest
          ) {
            tried = true
            baseYaw ??= window.yaw
            onkeydown({ code: 'KeyT' })
            onkeyup({ code: 'KeyT' })
            step(0.22)
            if (marker.hidden) window.glances = (window.glances || 0) + 1
            continue
          }
          if (baseYaw != null && (!marker.hidden || line.includes('转身'))) {
            onmousemove({
              movementX: (window.yaw - baseYaw) / 0.002,
              movementY: 0,
            })
            baseYaw = null
            continue
          }
          if (marker.hidden) tried = false
          if (
            baseYaw != null &&
            (line.includes('卖出去') || line.includes('今天截单了'))
          ) {
            onmousemove({
              movementX: (window.yaw - baseYaw) / 0.002,
              movementY: 0,
            })
            baseYaw = null
            step(0.02)
          }
        }
        if (targetOrder && !read().book.queue.some((o) => o.id === targetOrder))
          return trail
        if (
          closing
            ? !document.querySelector('#balance').hidden
            : !servedGoal &&
              !resume &&
              (line.includes('卖出去') || line.includes('今天截单了'))
        )
          return trail
        if (trail.at(-1) !== line) trail.push(line)
        if (window.tryLever && line.includes('松开空格')) {
          if (line.includes('Shift 收小')) {
            onkeydown({ code: 'ShiftLeft' })
            onkeyup({ code: 'ShiftLeft' })
          }
          if (line.includes('现在松开空格')) {
            step(0.12)
            onkeyup({ code: 'Space' })
            window.tryLever = false
          }
          continue
        }
        if (window.followTurns && walkFrames > 28 && !marker.hidden)
          throw Error(
            JSON.stringify([
              line,
              marker.style.cssText,
              read().stance,
              document.querySelector('#tips').innerText,
            ]),
          )
        if (window.followTurns && walkFrames < 3) {
          const card = text.closest('#coach')
          const heading = card.classList.contains('orient')
          if (heading || card.classList.contains('glance')) {
            const key = heading ? 'orient' : 'glance'
            window.followTurns[key]++
            onkeydown({ code: 'KeyT' })
            onkeyup({ code: 'KeyT' })
            step(heading ? 0.46 : 0.31)
            continue
          }
          if (line.startsWith('走近 · 按 ')) {
            const code = 'Key' + line.split('按 ')[1][0]
            onkeydown({ code })
            step(0.1)
            onkeyup({ code })
            continue
          }
        }
        // A second reachable face can be off the centre of the sign.
        // Follow the explicit alignment hint once before trying a sidestep.
        if (line.startsWith('按 T 对准') && walkFrames === 0 && window.lookTest == null) {
          onkeydown({ code: 'KeyT' })
          onkeyup({ code: 'KeyT' })
          step(0.22)
          continue
        }
        if (window.capturePress && !window.shownPress && line.includes('等锤头抬起')) {
          window.shownPress = true
          await window.capturePress()
        }
        if (
          /小禾清皮中|小禾正在搬茶盒|等小禾|Tab 看订单|等奶糖出料|等夹具松开|定量阀会自停|等备茶|浸泡中|等绿灯|等三格|杯垫升温中|杯垫保温中|盯住|等满壶自停|等锤头移开|等锤头抬起|等偏心锤头|等电切入盘|等洗棒|等滤篮|等冰盒|等珍珠|等干珠|等瓜到|等茶盒|等鲜奶|冲洗中|等瓜勺|等纸签|等骑手|等冰摇开做|等预订加冰|等预订客核单|等团单核单/.test(
            line,
          )
        ) {
          if (
            line.includes('旋杯混奶，杯垫升温中') &&
            window.captureMilkHeat &&
            !window.milkHeatSeen
          ) {
            window.milkHeatSeen = true
            step(1.35)
            await window.captureMilkHeat(read().slots[1])
          }
          if (
            line.includes('等预订客核单') &&
            window.captureCheck &&
            !window.seenCheck
          ) {
            window.seenCheck = true
            window.skipFrame = false
            step(0.01)
            await window.captureCheck()
            window.skipFrame = true
          }
          if (
            line.includes('盯住杯壁') &&
            read().slots[1]?.tea > 225 &&
            !window.seenLine &&
            window.captureLine
          ) {
            window.seenLine = true
            window.skipFrame = false
            step(0.01)
            await window.captureLine(read().slots[1])
            window.skipFrame = true
          }
          step(0.18)
          continue
        }
        if (marker.hidden) blocked = 0
        if (marker.hidden) {
          if (line.includes('转身')) {
            onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
            continue
          }
          if (line.includes('对准左机座按空格') || (line.includes('对准奶柜按空格') && text.closest('#coach').classList.contains('aligned'))) {
            onkeydown({ code: 'Space' })
            onkeyup({ code: 'Space' })
            step(0.2)
            continue
          }
          if (line.includes('不用点，给小禾让出红壶') || line.includes('等阿满交完') || line.includes('等小禾备瓜')) {
            step(0.18)
            continue
          }
          if (window.capturePair && line.includes('号加一份冰')) {
            await window.capturePair()
            delete window.capturePair
          }
          if (line.includes('按签加瓜') && line.includes('Shift +')) {
            onkeydown({ code: 'ShiftLeft' })
            onmousedown({ button: line.includes('右键') ? 2 : 0 })
            onkeyup({ code: 'ShiftLeft' })
            step(0.05)
            onkeydown({ code: 'KeyD' })
            step(0.58)
            onkeyup({ code: 'KeyD' })
            onmouseup()
            continue
          }
          if (line.includes('按住切柠檬')) {
            onmousedown({ button: line.includes('右键') ? 2 : 0 })
            step(1.35)
            onmouseup()
            continue
          }
          if (line.includes('边排边贴')) {
            onmousedown({ button: 0 })
            onmousedown({ button: 2 })
            step(0.02)
            onkeydown({ code: 'KeyD' })
            step(0.58)
            onkeyup({ code: 'KeyD' })
            // A coworker can block strafing. Keep both buttons down and
            // follow the same next-pad prompt available to a player.
            const yaw = window.yaw
            for (
              let n = 0;
              n < 4 && text.textContent.includes('点 T 扫下一杯');
              n++
            ) {
              onkeydown({ code: 'KeyT' })
              onkeyup({ code: 'KeyT' })
              step(0.22)
              window.rowTurns = (window.rowTurns ?? 0) + 1
            }
            onmouseup()
            if (Number.isFinite(yaw) && yaw !== window.yaw)
              onmousemove({
                movementX: (window.yaw - yaw) / 0.002,
                movementY: 0,
              })
            step(0.04)
            const slots = read().slots
            const start = line.startsWith('左排') ? 3 : 8
            const cups = slots.slice(start, start + 5)
            window.rowOrders ??= []
            window.rowOrders.push(cups.map((c) => c?.label?.id))
            window.rows ??= []
            window.rows.push(cups.map((c) => c?.label?.n || 0))
            if (
              window.captureRow &&
              !window.seenRow &&
              cups.every((c) => c?.label)
            ) {
              window.seenRow = true
              window.paintRow()
              await window.captureRow()
            }
            continue
          }
          if (/按 [QE] (取出第|抽 [0-9]+ 号杯)/.test(line)) {
            const code = line.includes('按 Q') ? 'KeyQ' : 'KeyE'
            onkeydown({ code })
            onkeyup({ code })
            step(0.2)
            continue
          }
          const split = line.match(/Shift \+ ([QEXZ]) 细倒/)
          if (split) {
            const code = 'Key' + split[1]
            onkeydown({ code: 'ShiftLeft' })
            onkeydown({ code })
            step(0.1)
            onkeyup({ code })
            onkeyup({ code: 'ShiftLeft' })
            continue
          }
          if (line.includes('按住 Q 和 E')) {
            for (const code of ['KeyQ', 'KeyE']) onkeydown({ code })
            step(1.2)
            for (const code of ['KeyQ', 'KeyE']) onkeyup({ code })
            continue
          }
          if (/按住 [QE]/.test(line)) {
            const code = line.includes('按住 Q') ? 'KeyQ' : 'KeyE'
            onkeydown({ code })
            step(line.includes('沿冰缓倒') ? 0.1 : 1.2)
            onkeyup({ code })
            continue
          }
          // An invisible marker can mean either a green target or a hands-off
          // instruction. After handling keyboard gestures, never click through
          // a wait message into whatever control was previously under the dot.
          if (!text.closest('#coach').classList.contains('aligned')) {
            step(0.18)
            continue
          }
          if (
            line.includes('左键放下一杯瓜底') &&
            window.captureRelay &&
            !window.capturedRelay
          ) {
            window.capturedRelay = true
            await window.captureRelay()
          }
          if (
            line.includes('右键按住捣第二杯') &&
            window.capturePair &&
            !window.pairSeen
          ) {
            window.pairSeen = true
            await window.capturePair()
          }
          if (
            line.includes('阿满接第2杯') &&
            window.captureHandoff &&
            !window.handoffSeen
          ) {
            window.handoffSeen = true
            await window.captureHandoff()
          }
          if (line.includes('空柜赊')) await window.captureMilkCredit?.()
          if (line.includes('奶盒点后场')) await window.captureCarton?.()
          if (line.includes('空架应急')) await window.captureCredit?.()
          if (line.includes('干珠盒搬到')) await window.captureDry?.()
          if (line.includes('舀珍珠') && line.includes('2 勺'))
            await window.capturePearls?.()
          if (
            line.includes('封杯装进') &&
            document.querySelector('#coach small').textContent.includes('2/2')
          )
            await window.captureBay?.()
          if (
            line.includes('把桶里的冰倒进') &&
            window.captureIce &&
            !window.iceSeen
          ) {
            window.iceSeen = true
            await window.captureIce()
          }
          if (line.includes('后门有一箱瓜')) await window.captureCrate?.()
          if (line.includes('送到后场厨余桶')) await window.captureWaste?.()
          if (line.includes('打烊结账')) await window.captureCheckout?.()
          if (line.includes('卖出去')) resume = false
          if (window.captureCarry && line.startsWith('左键装第一杯')) {
            const before = read()
            const bay = window.stationAtAim()
            carried = {
              bay,
              numbers: before.hands.map((c) => c.label.n),
              offset: before.bays[bay]?.cups.length ?? 0,
            }
            if (!window.bagTrips) {
              window.bagTrips = []
              window.paintRow()
              await window.captureCarry()
            }
          }
          if (window.tryLever && line.includes('点红阀') &&
              document.querySelector('#tips').textContent.includes('按住空格放茶')) {
            onkeydown({ code: 'Space' })
            continue
          }
          if (window.reactionTime && line.includes('现在点红阀关水'))
            step(window.reactionTime)
          if (window.delayValve && line.includes('现在点红阀关水')) {
            step(window.delayValve)
            window.delayValve = 0
            window.lateCup = read().slots[1]
          }
          const shifted = line.includes('Shift +') && /揭盖|电切|点红阀收小/.test(line)
          if (shifted) onkeydown({ code: 'ShiftLeft' })
          click(line.includes('右键') ? 2 : 0)
          if (shifted) onkeyup({ code: 'ShiftLeft' })
          if (window.captureRetry && line.includes('点红阀收小')) {
            step(0.2)
            const state = read()
            await window.captureRetry({ fine: state.trickle, tea: state.slots[1].tea })
          }
          if (carried && line.startsWith('右键把封杯装进')) {
            const { bay, numbers, offset } = carried
            const after = read()
              .bays[bay]?.cups.slice(offset)
              .map((c) => c.label.n)
            window.bagTrips.push({ numbers, after })
            carried = null
          }
          step(0.21)
          // A crate turn can stop short on contact. Face the counter again
          // after unloading so the A/D walker stays parallel to the aisle.
          if (!window.followTurns && line.includes('拆箱放进') && Number.isFinite(window.yaw)) {
            const offset = window.yaw % (2 * Math.PI)
            onmousemove({
              movementX: Math.atan2(Math.sin(offset), Math.cos(offset)) / 0.002,
              movementY: 0,
            })
          }
          continue
        }
        const dx = parseFloat(marker.style.left) - 50,
          dy = parseFloat(marker.style.top) - 50
        // After looking diagonally across the room, strafing alone can never
        // centre the basket. Follow the edge arrow with the mouse. Let the
        // normal crate collision and turning limits settle before correcting.
        if (window.followTurns && !line.startsWith('走近') &&
            (Math.abs(dx) >= 1.6 || Math.abs(dy) >= 2)) {
          const tan = Math.tan(35 * Math.PI / 180)
          onmousemove({
            movementX: Math.atan(dx / 50 * innerWidth / innerHeight * tan) / 0.002,
            movementY: Math.atan(dy / 50 * tan) / 0.002,
          })
          step(line.includes('拆箱放进') ? 0.28 : 0.05)
          continue
        }
        // If sight is blocked even at the marker centre, step back and re-aim.
        if (
          Math.abs(dx) < 1.6 &&
          Math.abs(dy) < 2 &&
          !line.startsWith('走近')
        ) {
          if (++blocked >= 4) {
            const code = 'KeyS'
            onkeydown({ code })
            step(0.14)
            onkeyup({ code })
            blocked = 0
            continue
          }
        } else blocked = 0
        // A saved observer position can be across the aisle from an aligned target.
        if (line.startsWith('走近') && Math.abs(dx) < 1.6 && Math.abs(dy) < 2) {
          const code = 'Key' + (line.match(/按 ([WASD])/)?.[1] ?? 'W')
          onkeydown({ code })
          step(0.115)
          onkeyup({ code })
          continue
        }
        // At checkout the sign can already be in reach across a coworker.
        // Turn toward it instead of repeatedly walking into the coworker.
        if (
          line.includes('打烊结账') &&
          !line.startsWith('走近') &&
          Math.abs(dx) > 1.6
        ) {
          const x = (dx / 50) * (innerWidth / innerHeight)
          const angle = Math.atan(x * Math.tan((35 * Math.PI) / 180))
          onmousemove({ movementX: angle / 0.002, movementY: 0 })
          continue
        }
        if (Math.abs(dx) > 1.6) {
          const code = dx > 0 ? 'KeyD' : 'KeyA'
          onkeydown({ code })
          step(Math.min(0.41, Math.abs(dx) * 0.012))
          onkeyup({ code })
        }
        const delta = Math.atan((dy / 50) * Math.tan((35 * Math.PI) / 180))
        onmousemove({ movementX: 0, movementY: delta / 0.002 })
      }
      throw Error(
        JSON.stringify([
          trail.slice(-12),
          document.querySelector('#tips').textContent,
          marker.style.cssText,
        ]),
      )
    },
    {
      closing,
      resume,
      limit,
      targetOrder,
      acceptedGoal,
      servedGoal,
      stopAt: cutoff,
    },
  )
}
