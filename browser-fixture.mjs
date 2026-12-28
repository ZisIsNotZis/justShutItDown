export async function openShop(browser, { freeAim = false } = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  if (freeAim) await p.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = undefined
    localStorage.teaFreeLook = 'on'
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const failures = []
  p.on('requestfailed', (request) => {
    if (!['script', 'document'].includes(request.resourceType())) return
    const uri = new URL(request.url())
    failures.push([uri.pathname.split('/').pop(), request.failure()?.errorText])
  })
  await p.addInitScript(() => {
    window.requestAnimationFrame = (f) => (window.advance = f)
  })
  async function enter(recoverNetwork = true) {
    try {
      await p.waitForSelector('canvas, #entryError:not([hidden])')
      const message = await p.locator('#entryError:visible').allTextContents()
      if (message.length) throw Error(message.join(' '))
    } catch (cause) {
      const status = await p
        .evaluate(() => ({
          ready: document.readyState,
          hidden: document.hidden,
          canvas: !!document.querySelector('canvas'),
          webglLost: document
            .querySelector('canvas')
            ?.getContext('webgl2')
            ?.isContextLost(),
        }))
        .catch(() => null)
      // Only repeat interrupted module loading before any game input.
      if (
        recoverNetwork && status && !status.canvas && !errors.length &&
        failures.some(([, reason]) => reason === 'net::ERR_NETWORK_CHANGED')
      ) {
        console.warn('网络变化中断首屏加载，重新载入一次')
        await p.reload()
        return enter(false)
      }
      throw Error(
        '门店启动失败 ' +
          JSON.stringify({ status, errors, failures: failures.slice(-5) }) +
          ' ' +
          cause.message,
        { cause },
      )
    }
    // A canvas can appear before the game has installed its input handlers.
    await p.bringToFront()
    await p.waitForFunction(
      () =>
        !document.hidden &&
        document.hasFocus() &&
        typeof window.onmousedown === 'function' &&
        typeof document.onpointerlockchange === 'function',
      null,
      { polling: 50 },
    )
    for (let attempt = 0; attempt < 2; attempt++) {
      await p.locator('#start').click()
      await p.waitForFunction(
        () =>
          ((document.pointerLockElement || document.querySelector('#freeLook')?.checked) &&
            document.querySelector('#intro').style.display === 'none') ||
          !!document.querySelector('#entryError:not([hidden])'),
        null,
        { polling: 50 },
      )
      const failure = await p.locator('#entryError:visible').allTextContents()
      if (!failure.length) break
      const reason = failure.join(' ')
      if (attempt || !reason.startsWith('鼠标没锁住')) throw Error(reason)
      console.warn('锁鼠首次失败，按提示稍后再点一次', reason)
      await p.waitForTimeout(1500)
      await p.bringToFront()
    }
    // Translate the replay operator's relative turns to bounded middle
    // drags, and hand presses to the physical comma / period keys.
    if (freeAim) await p.evaluate(() => {
      if (document.pointerLockElement || !document.querySelector('#freeLook').checked)
        throw Error('未进入免锁模式')
      const down = onmousedown, up = onmouseup, move = onmousemove
      window.onmousemove = e => {
        if (e instanceof MouseEvent) return move(e)
        let dx = e.movementX, dy = e.movementY
        while (Math.abs(dx) + Math.abs(dy) > 1e-8) {
          const x = Math.max(-500, Math.min(500, dx))
          const y = Math.max(-300, Math.min(300, dy))
          down({ button: 1, clientX: 600, clientY: 380, preventDefault() {} })
          move({ buttons: 4, clientX: 600 + x, clientY: 380 + y })
          up({ button: 1 })
          dx -= x
          dy -= y
        }
      }
      window.onmousedown = e => e instanceof MouseEvent ? down(e) :
        onkeydown({ code: e.button === 2 ? 'Period' : 'Comma' })
      window.onmouseup = e => {
        if (e instanceof MouseEvent) return up(e)
        if (e?.button !== 2) onkeyup({ code: 'Comma' })
        if (e?.button !== 0) onkeyup({ code: 'Period' })
      }
    })
    await p.evaluate(() => {
      let t = performance.now(),
        x = 0,
        pitch = 0.43
      function step(seconds) {
        while (seconds > 1e-8) {
          const d = Math.min(0.099, seconds)
          advance((t += 1000 * d))
          seconds -= d
        }
      }
      // Synchronize the frame clock before holding a movement key. Browser
      // startup latency must not count toward the first strafe.
      advance(t)
      // After a reload the worker may still be at the last station.
      // Track the saved strafe/pitch origin without moving the player.
      let day
      try {
        const saved = JSON.parse(localStorage.tea1)
        day = saved?.day
        const pose = saved?.hands?.some(c => c?.dose) ? saved.dosePose : saved?.stance
        if (pose) {
          x = pose.x
          pitch = -pose.pitch
        }
      } catch {
        // Recovery tests deliberately enter with corrupt storage.
      }
      function point(where, y, z = 0.27) {
        const current = read()
        // Enter starts tomorrow at the front, even after restoring a
        // closed shift at the far end of the counter.
        if (day != null && current.day !== day) {
          x = 0
          pitch = 0.43
        }
        day = current.day
        const code = where > x ? 'KeyD' : 'KeyA'
        onkeydown({ code })
        step(Math.abs(where - x) / (current.moving ? 1.43 : 2.25))
        onkeyup({ code })
        x = where
        const a = Math.atan2(1.57 - y, 1.54 - z)
        onmousemove({ movementY: (a - pitch) / 0.002, movementX: 0 })
        pitch = a
        step(0.01)
      }
      function click(button = 0) {
        onmousedown({ button })
        onmouseup()
        step(0.01)
      }
      function read() {
        onpagehide()
        return JSON.parse(localStorage.tea1)
      }
      function receiveOpening() {
        function collect(x, y, z) {
          point(x, y, 3.08 - z)
          onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
          step(0.05)
          click()
          onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
          step(0.05)
        }
        collect(-1.52, 1.03, 3.05)
        point(0.625, 1.43, 0.052)
        click()
        collect(-3.82, 1.02, 2.98)
        point(-4.03, 1.06, 0.37)
        click()
        const s = read()
        if (s.supply.stock !== 2 || s.leaves.packets !== 5)
          throw Error(JSON.stringify([s.supply, s.leaves, s.hands]))
      }
      function prep() {
        point(-4.03, 1.06, 0.37)
        click()
        point(-3.53, 1.044, 0.32)
        click()
        step(1.65)
        click()
        point(-3, 1.1)
        onmousedown({ button: 0 })
        step(2.4)
        onmouseup()
      }
      function finishDose(h) {
        for (let i = 0; i < 80; i++) {
          if (!read().hands[h]?.dose) return
          step(0.05)
        }
        throw Error('出口未释放 ' + JSON.stringify(read().hands[h]))
      }
      Object.assign(window, {
        step,
        point,
        click,
        read,
        prep,
        receiveOpening,
        unpackBoiler() {
          const stage = read().cartons?.烧水机
          if (stage === 2) click()
          if (stage) click()
          if (read().cartons?.烧水机) throw Error('烧水机外箱仍在')
        },
        finishDose,
      })
    })
  }
  await p.goto(process.env.TEA_TEST_URL ?? 'http://localhost:5173')
  await enter()
  return { p, enter, errors }
}

// The departing page saves on loss of pointer lock and visibility as well
// as pagehide. Install a fixture only after all those writes have finished.
// Consume it once so subsequent reloads test the game's actual save.
export async function reloadShop(p, seed, coach = 'off', preferences = {}) {
  const setup = await p.addInitScript(({raw, coach, preferences}) => {
    for (const [key, value] of Object.entries(preferences)) localStorage.setItem(key, value)
    localStorage.tea1 = raw
    if (coach !== null) localStorage.coach = coach
  }, {raw: JSON.stringify(seed), coach, preferences})
  try {
    await p.reload()
  } finally {
    await setup.dispose()
  }
}
