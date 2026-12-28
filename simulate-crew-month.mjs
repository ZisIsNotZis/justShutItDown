// A continuous campaign. No daily money, stock, demand or reputation resets.
import assert from 'node:assert/strict'
import { reopen } from './simulate-crew-days.mjs'
import { rush } from './simulate-crew.mjs'
import { cleanDown } from './simulate-crew-close.mjs'
import { serviceDay } from './simulate-crew-group.mjs'

export function crewMonth(report = () => {}, observe) {
  const close = s => {
    const next = cleanDown(s, { restore: true, observe }).s
    observe?.(next)
    return next
  }
  let morning = close(serviceDay({ auto: true, cleanup: true }).s)
  const rows = []
  for (let day = 7; day <= 36; day++) {
    assert.equal(morning.day, day)
    const { s, walk } = reopen(morning, { restore: true, observe })
    const office = s.book.queue.find(o => o.admin)
    const result = rush({
      startState: s, walk, throughClose: true, observe, pace: [0.45, 0.45], cleanup: true,
    })
    assert.equal(s.book.accepting, false, '接单未停 ' + day)
    assert.equal(s.book.queue.length, 0, '余单未清 ' + day)
    morning = close(s)
    const row = {
      day, served: s.served, missed: s.ledger.missed, errors: s.ledger.errors,
      order: office?.qty ?? 0, left: office?.left ?? 0,
      returned: result.log.filter(x => x[3] === '茶包放回架上').length,
      net: morning.history[0].net,
    }
    rows.push(row)
    report(row)
  }
  assert.equal(morning.day, 37)
  assert.deepEqual(morning.history.slice(0, 30).map(d => d.cups), rows.map(r => r.served).reverse())
  return rows
}

if (import.meta.main) {
  const rows = crewMonth(row => console.log(JSON.stringify(row)))
  console.log('合计', Object.fromEntries(['served', 'missed', 'errors', 'returned', 'net'].map(key =>
    [key, rows.reduce((n, row) => n + row[key], 0)])))
}
