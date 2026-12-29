// Generate representative joining points once. Never read a player's save.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { crewMonth } from './simulate-crew-month.mjs'
import { department } from './simulate-crew-group.mjs'
import { room } from '../../src/coop.js'
import assert from 'node:assert/strict'

const dir = process.argv[2]
assert.ok(dir, '请指定空的临时目录')
function capture(s, label) {
  const data = JSON.stringify(s)
  writeFileSync(join(dir, label + '.json'), data, { flag: 'wx' })
  console.log(label, s.day, s.served, s.history.length, Buffer.byteLength(data))
}
capture(room(), 'fresh')
capture(department(100, { auto: true }), 'hundred')
const days = new Set([7, 14, 21, 28, 36])
crewMonth(undefined, (s) => {
  if (s.phase === 'service' && s.served >= 10 && days.delete(s.day))
    capture(s, 'day' + s.day)
})
assert.equal(days.size, 0)
