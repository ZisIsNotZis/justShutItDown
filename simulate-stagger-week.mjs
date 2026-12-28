import { aisleWalk } from './simulate-aisle.mjs'
import assert from 'node:assert/strict'
import { financed } from './simulate-finance.mjs'
import { openRush } from './simulate-open.mjs'

const crew = process.argv.includes('--crew')
const fixed = process.argv.includes('--fixed')
const walking = process.argv.includes('--walk')
// Same previous night, no resets or forced customer lists after day 7.
const start = financed(false).s
const rows = []
for (const cleanup of crew ? [false] : [false, true])
  for (const stagger of [false, true]) {
    for (const overlap of [false, true]) {
      let s = start
      for (let day = 7; day <= 14; day++) {
        const moved = new Set()
        const walk = walking ? aisleWalk() : undefined
        let wait = 0,
          orders = 0
        const r = openRush(s, true, Infinity, 300, null, true, {
          walk,
          rehire: day > 7,
          duties:
            day === 7
              ? [['店员订瓜'], ['店员订奶'], ...(crew ? [['店员清皮']] : [])]
              : [],
          equipment: [
            ...(day === 7
              ? ['装备料屏', ...(fixed ? ['回订单', '固定合算'] : [])]
              : []),
            ...(stagger ? ['错峰取餐'] : []),
          ],
          earlyCleanup: cleanup,
          prepare: overlap,
          alternate: overlap,
          observe(shop, id, line) {
            if (line.includes('等干珠送到')) wait++
            if (id === '订干珠') orders++
            for (const o of shop.book.queue) if (o.stagger) moved.add(o.id)
          },
        })
        s = r.closed
        assert.equal(s.day, day)
        assert.equal(s.phase, 'closed', JSON.stringify(r.stuck))
        assert.ok(s.prepPage)
        if (fixed) assert.ok(s.queuePrep)
        rows.push({
          stagger,
          cleanup,
          office: s.ledger.reply,
          ...(walk ? { metres: walk.metres() } : {}),
          ...(fixed
            ? { fixed, wait, orders, dryCost: s.ledger.flows.订干珠 ?? 0 }
            : {}),
          ...(crew
            ? {
                witness: s.ledger.witness,
                bags: s.prepper?.trashBags ?? s.history[0].prepper?.bags,
                issued: s.history[0].roster.prepper.autoClean,
              }
            : {}),
          overlap,
          day,
          moved: [...moved],
          served: r.served,
          missed: r.missed,
          errors: r.errors,
          time: r.time,
          net: r.net,
          cancellations: s.history[0].lostGroups ?? [],
        })
      }
    }
  }
console.log(JSON.stringify(rows, null, 2))
