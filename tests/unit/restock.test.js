import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { compare } from '../../tools/sim/simulate-restock.mjs'
test('看板的六种补货策略与两批七日回放一致', () => {
  const table = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
    .split('<table id="restock">')[1]
    .split('</table>')[0]
  const rows = [
    ...table.matchAll(
      /<tr><td>[^<]+<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><\/tr>/g,
    ),
  ].map((m) => m.slice(1).map(Number))
  const data = compare(0, 64)
  assert.deepEqual(
    data.map((r) => [r.missed, r.wasteFruit, r.whole]),
    rows,
  )
  assert.equal(data[4].cups - data[0].cups, 4)
  assert.ok(data.every((r) => r.errors === 0))
})
