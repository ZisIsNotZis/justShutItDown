import WebSocket from 'ws'
import { chromium } from 'playwright'
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../..', import.meta.url))
const dir = await mkdtemp(join(tmpdir(), 'tea-join-'))
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const freeSecond = process.argv.includes('--free-look')
const contest = process.argv.includes('--contest')
const recovery = process.argv.includes('--recovery')
const file = join(dir, 'shop.json')
if (recovery) {
  const { coopStore } = await import('../../src/coop-store.js')
  const store = coopStore(file)
  store.world.money = 47.25
  assert.ok(store.save())
  await writeFile(file, '{"day":')
  await mkdir(file + '.tmp')
}
const host = spawn(process.execPath, ['serve.mjs'], {
  cwd: root,
  env: {
    ...process.env,
    PORT: '0',
    TEA_HOST: '127.0.0.1',
    TEA_SAVE: file,
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  let text = '',
    urls = []
  for await (const chunk of host.stdout) {
    text += chunk
    urls = text.match(/http:\/\/[^\s]+/g) || []
    if (urls.length === 2) break
  }
  assert.equal(urls.length, 2)
  const errors = []
  if (contest) {
    const duplicate = spawnSync(process.execPath, ['serve.mjs'], {
      cwd: root,
      env: { ...process.env, PORT: '0', TEA_HOST: '127.0.0.1', TEA_SAVE: file },
      encoding: 'utf8',
      timeout: 5000,
    })
    assert.equal(duplicate.status, 1)
    assert.match(duplicate.stderr, /已有主机/)
    assert.ok(!duplicate.stdout.includes('#coop='))
    // Keep answering native pings like a frozen page, without processing
    // the application's seat probe. This client must never start the clock.
    const { host, origin, hash } = new URL(urls[0])
    const sleeping = new WebSocket('ws://' + host + '/play', { origin })
    await once(sleeping, 'open')
    sleeping.send(JSON.stringify({ key: hash.slice(6), idlePulse: 1 }))
    await once(sleeping, 'message')
  }
  async function arrive(seat) {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } })
    p.on('pageerror', (e) => errors.push(e.stack))
    if (freeSecond && seat === 1) await p.addInitScript(() => {
      HTMLCanvasElement.prototype.requestPointerLock = undefined
      localStorage.teaFreeLook = 'on'
    })
    if (contest && seat === 1) {
      // The first connection opens but not one snapshot gets through.
      let count = 0
      await p.routeWebSocket('**/play', (socket) => {
        const server = socket.connectToServer()
        if (++count === 1) server.onMessage(() => {})
      })
      await p.goto(urls[seat])
      await p.waitForSelector('#start:enabled')
      assert.equal(count, 2)
    } else if (seat === 1) {
      // Hold the handshake until the first animation frame has run.
      let release
      const ready = new Promise((resolve) => {
        release = resolve
      })
      await p.routeWebSocket('**/play', async (socket) => {
        await ready
        socket.connectToServer()
      })
      await p.goto(urls[seat])
      await p.waitForSelector('#link')
      await p.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => done())),
      )
      assert.ok(await p.isDisabled('#start'))
      release()
    } else await p.goto(urls[seat])
    await p.waitForSelector('#link')
    await p.waitForSelector('#start:enabled')
    return p
  }
  const [a, b] = contest
    ? await Promise.all([arrive(0), arrive(1)])
    : [await arrive(0), await arrive(1)]
  let next
  if (contest) {
    assert.match(await a.locator('#shiftDesk').innerText(), /已停表/)
    next = await browser.newPage({
      viewport: { width: 640, height: 360 },
    })
    next.on('pageerror', (e) => errors.push(e.stack))
    await next.goto(urls[0])
    await next.waitForSelector('#retrySeat')
    assert.ok(await next.isDisabled('#start'))
    assert.ok(await a.isEnabled('#start'))
    await next.screenshot({ path: 'crew-occupied.jpg', quality: 94 })
  }
  await a.bringToFront()
  if (recovery) {
    for (const p of [a, b]) {
      await p.waitForSelector('#shiftRecovery')
      await p.waitForSelector('#saveWarning')
      assert.match(await p.locator('#saveWarning').innerText(), /未能保存/)
    }
    await a.screenshot({ path: 'crew-recovery.jpg', quality: 94 })
    await rm(file + '.tmp', { recursive: true })
    for (const p of [a, b])
      await p.waitForSelector('#saveWarning', { state: 'hidden' })
    assert.equal(JSON.parse(await readFile(file, 'utf8')).money, 47.25)
  } else await a.screenshot({ path: 'crew-entry.jpg', quality: 94 })
  const enter = async (p, keyboard) => {
    await p.bringToFront()
    const pos = await p.locator('#start').boundingBox({ timeout: 2000 })
    assert.ok(pos && pos.y >= 0 && pos.y + pos.height <= 360)
    if (keyboard) {
      await p.keyboard.press('Tab')
      assert.equal(await p.evaluate(() => document.activeElement.id), 'start')
      await p.keyboard.press('Enter')
    } else await p.click('#start')
    await p.waitForFunction(
      free => !!document.querySelector('#entryError:not([hidden])') ||
        (!!document.pointerLockElement === !free &&
          document.querySelector('#intro').style.display === 'none'),
      freeSecond && p === b,
    )
    assert.deepEqual(await p.locator('#entryError:visible').allTextContents(), [])
  }
  const pause = async (p) => {
    if (freeSecond && p === b) await p.keyboard.press('Escape')
    else await p.evaluate(() => document.exitPointerLock())
    await p.waitForSelector('#shiftDesk')
    assert.ok(await p.locator('#shiftDesk').innerText())
    assert.ok(await p.isEnabled('#start'))
  }
  await enter(a, false)
  await a.keyboard.press('h')
  await a.waitForSelector('#coach strong')
  assert.match(await a.locator('#coach').innerText(), /烧水|茶盒|锅|茶桶/)
  await b.waitForFunction(() =>
    document.querySelector('#link').textContent.includes('搭档上工'),
  )
  await pause(a)
  await enter(b, true)
  await b.keyboard.press('h')
  await b.waitForSelector('#coach strong')
  assert.ok(await b.locator('#coach strong').innerText())
  await a.waitForFunction(() =>
    document.querySelector('#link').textContent.includes('搭档上工'),
  )
  await pause(b)
  await enter(a, false)
  await pause(a)
  if (contest) {
    await a.close()
    await b.waitForFunction(() =>
      document.querySelector('#link').textContent.includes('搭档离线'),
    )
    await next.click('#retrySeat')
    await next.waitForSelector('#start:enabled')
    assert.ok(!(await next.isVisible('#retrySeat')))
    assert.match(await next.locator('#shiftDesk').innerText(), /已停表/)
    await enter(next, false)
    await pause(next)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  if (host.exitCode == null && host.signalCode == null) {
    const end = once(host, 'exit')
    host.kill()
    await end
  }
  await rm(dir, { recursive: true, force: true })
}
