import { relay } from '../../tools/sim/simulate-relay.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { clearance } from '../../src/aisle.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, relay())
  await enter()
  const path = await p.evaluate(() => {
    point(1.4, 0.495, 0.622)
    click()
    click()
    point(-1.4, 0.495, 0.622)
    click()
    point(0, 1.27, 0.42)
    onkeydown({ code: 'KeyW' })
    step(0.14)
    onkeyup({ code: 'KeyW' })
    const route = []
    for (let i = 0; i < 145; i++) {
      step(0.1)
      const w = read().staff
      if (w.hands[0] && w.hands[1]) {
        route.push([w.x, w.z])
        if (w.x >= 1.099) break
      }
    }
    return route
  })
  const z = 1.54 - 0.14 * 2.25
  assert.ok(path.length > 15)
  assert.ok(path.some(([x, y]) => Math.abs(x) < 0.2 && y > 1.67))
  assert.ok(path.every(([x, y]) => Math.hypot(x, y - z) >= clearance - 1e-7))
  assert.ok(path.at(-1)[0] >= 1.099)
  const s = await p.evaluate(() => {
    step(25)
    return read()
  })
  assert.equal(s.staff.served, 5)
  assert.deepEqual(errors, [])
  console.log('双手首趟', path.length, path[0], path.at(-1), s.staff.walked)
  const points = path.map(([x, y]) => [
    Math.round(338 + x * 146),
    Math.round((y - 0.88) * 146 + 54),
  ])
  await writeFile(
    'aisle.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 310" font-family="sans-serif" font-weight="bold" font-size="19">
 <rect width="600" height="310" rx="12" fill="#f5f0df"/>
 <path d="M0 0H600V54H0Z" fill="#205b43"/>
 <g fill="#fff8df" text-anchor="middle"><text x="87" y="35">左排接杯</text><text x="338" y="35">茶桶</text><text x="499" y="35">冰台</text></g>
 <circle cx="338" cy="${54 + (z - 0.88) * 146}" r="${146 * clearance}" fill="#ef6549" opacity=".18"/>
 <circle cx="338" cy="104" r="33" fill="#ba3c24"/>
 <text x="338" y="111" fill="white" text-anchor="middle">玩家</text>
 <polyline points="${points.join(' ')}" stroke="#205b43" fill="none" stroke-width="6" stroke-linejoin="round"/>
 <g fill="#f1c85a" stroke="#205b43" stroke-width="2">${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g>
 <g fill="#205b43"><text x="36" y="155">阿满取走两杯</text><text x="448" y="155">加冰 →</text><text x="300" y="234" text-anchor="middle">从背后绕过</text></g>
 <path d="M0 260H600V310H0Z" fill="#e1dbc6"/><text x="300" y="292" text-anchor="middle" fill="#494c41">首趟实测轨迹 · 每 0.1 秒采样</text></svg>\n`,
  )
} finally {
  await browser.close()
}
