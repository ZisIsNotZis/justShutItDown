import { readFileSync, writeFileSync } from 'node:fs'
import { five } from './simulate-motion.mjs'
import { moveStation, stationPoint } from '../../src/layout.js'
import { act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'

// Hold the same five prepared cups, roster and pickup row fixed. Compare
// one variable at a time against a shopper-free aisle and short obstructions.
function traceDepth(cm, z) {
  const s = five()
  moveStation(s, '加冰')
  for (let i = 0; i < Math.abs(cm); i += 4)
    moveStation(s, '右一', Math.sign(cm), true)
  moveStation(s, '右一')
  assert.equal(stationPoint(s, '加冰')[1], cm / 100)
  act(s, '动线屏', 0)
  act(s, '请店员', 0)
  const start = s.time
  const player = { x: 1.1, z, yaw: 0 }
  const from = s.ice.reserve
  for (let i = 0; i < 450 && s.staff.served < 5; i++)
    tick(s, 0.1, z && i < 180 ? player : undefined)
  const log = s.monitor.current
  assert.equal(log.cups, 5)
  assert.equal(log.directIce ?? 0, from - s.ice.reserve)
  assert.ok((log.iceDetour ?? 0) <= log.metres)
  return {
    cm,
    z,
    divert: +(log.iceDetour ?? 0).toFixed(2),
    served: s.staff.served,
    seconds: +(s.time - start).toFixed(1),
    metres: +s.staff.walked.toFixed(2),
    rear: from - s.ice.reserve,
  }
}
const study = []
for (const z of [null, 1.53, 1.57, 1.61, 1.65, 1.69]) {
  const runs = [-12, -8, -4, 0, 4].map((cm) => traceDepth(cm, z))
  const rows = runs.map((r) => [r.cm, r.seconds, r.metres, r.rear, r.divert])
  study.push(rows)
  console.log(z, rows)
}

if (process.argv.includes('--board')) {
  const path = new URL('../../dashboard.html', import.meta.url)
  const html = readFileSync(path, 'utf8')
  const panel = /<script id="depth-data" type="application\/json">.*?<\/script>/
  assert.match(html, panel)
  writeFileSync(
    path,
    html.replace(
      panel,
      '<script id="depth-data" type="application/json">' +
        JSON.stringify(study) +
        '</script>',
    ),
  )
}
