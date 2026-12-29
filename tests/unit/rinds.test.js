import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { serve } from '../../tools/sim/simulate-office.mjs'
import { packSave, unpackSave } from '../../src/saves.js'
import { rindHint, rindWarning, flyDelay, noticeDelay } from '../../src/waste.js'

function exposed() {
  const s = fresh()
  prepareFive(s)
  tick(s, s.prep.rindAt + flyDelay - s.time)
  return s
}
test('旧档从读档时算起，清皮进桶不重置，扎袋隔离，搭档还要送袋洗手', () => {
  let s = room()
  tick(s, 500)
  s.prep.rinds = 1
  s = room(restore(structuredClone(s)))
  assert.equal(rindHint(s), '')
  tick(s, rindWarning)
  assert.match(rindHint(s), /有味/)
  act(s, '清果皮', 0)
  tick(s, flyDelay - rindWarning)
  assert.match(rindHint(s), /果蝇.*扎袋/)
  command(s, 1, { id: '扎袋', h: 1 })
  assert.equal(rindHint(s), '')
  assert.ok(s.partner.dirty[1])
  assert.equal(s.partner.hands[1].peels, 1)
})
test('清走果皮后老顾客还记得，读档交杯照收钱，不影响下一位', () => {
  let s = exposed()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, noticeDelay)
  act(s, '清果皮', 0)
  act(s, '扎袋', 0)
  act(s, '厨余桶', 0)
  act(s, '清洗站', 0)
  s = unpackSave(packSave(s))
  const before = s.money
  serve(s)
  assert.equal(s.book.reviews[0].kind, '卫生')
  assert.equal(s.book.historyByGuest.行政小叶[0].outcome, '卫生')
  assert.equal(s.ledger.reply.outcome, '卫生')
  assert.match(s.ledger.reply.text, /果蝇/)
  assert.equal(s.book.trust, -1)
  assert.equal(s.money, before + 7)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.book.visits, 0)
  act(s, '接单开关', 0)
  tick(s, Math.max(0, s.book.next - s.time) + 12)
  assert.ok(s.book.queue.length)
  assert.ok(!s.book.queue[0].sawFlies)
})
test('未到的预订客、配送订单和刚进店的顾客不会远程看见果蝇', () => {
  const s = exposed()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  o.pickupAt = s.time + 12
  tick(s, 12 + noticeDelay - 0.01)
  assert.ok(!o.sawFlies)
  tick(s, 0.02)
  assert.ok(o.sawFlies)
  const t = exposed()
  act(t, '接单开关', 0)
  t.book.queue[0].riderAt = t.time + 1
  tick(t, 15)
  assert.ok(!t.book.queue[0].sawFlies)
})
test('小禾清皮开关开启后，一颗放久也会主动送去后场再洗手', () => {
  const s = fresh()
  prepareFive(s)
  tick(s, rindWarning - 6)
  act(s, '请备料员', 0)
  act(s, '店员清皮', 0)
  tick(s, 36)
  assert.equal(s.ledger.trash.peels, 1)
  assert.equal(s.prepper.trashBags, 1)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(rindHint(s), '')
})
test('第五天同样交齐三十杯，拖到四颗才清收到卫生评价，次日小叶改订五杯', () => {
  for (const cleanupSeconds of [0, 8, 16])
    for (const cleanEvery of [2, 4]) {
      const { s } = career({ cleanEvery, cleanupSeconds, shifts: 5 })
      assert.equal(s.history[0].cups, 30)
      assert.equal(s.history[0].trash.peels, 6)
      assert.equal(s.history[0].reputation.卫生 ?? 0, cleanEvery === 4 ? 1 : 0)
      act(s, '接单开关', 0)
      assert.equal(s.book.queue[0].qty, cleanEvery === 4 ? 5 : 100)
    }
})

test('首次目击保留最早一批果皮和当时分工，回访要求同等客量并实际清过瓜皮', async () => {
  const { witness, reviewCleanup } = await import('../../src/waste.js')
  const s = exposed()
  s.bin = { tea: 0, peels: 0, lemons: 1, rindAt: s.prep.rindAt - 2 }
  witness(s, { id: 35 })
  s.bin.lemons = 0
  witness(s, { id: 36 })
  const w = s.ledger.witness
  assert.equal(w.id, 35)
  assert.equal(w.source, '厨余桶 · 废柠檬')
  const log = {}
  reviewCleanup(log, { day: 3, cups: 32, witness: w })
  const good = {
    day: 5,
    cups: 32,
    net: 300,
    trash: { peels: 2 },
    prepper: { bags: 1 },
  }
  for (const bad of [
    { cups: 31 },
    { missed: 1 },
    { errors: 1 },
    { net: 0 },
    { spilled: 1 },
    { trash: {} },
    { reputation: { 卫生: 1 } },
  ]) {
    reviewCleanup(log, { ...good, ...bad })
    assert.equal(log.cleanupWin, undefined)
  }
  reviewCleanup(log, good)
  assert.match(log.cleanupWin.quote, /第3天.*小禾送了1袋/)
  assert.equal(log.cleanupDue, undefined)
})

test('不停单也能在两杯之间清运，扎袋后洗手，泡茶中和已派常清不抢活', async () => {
  const { guide } = await import('../../src/guide.js')
  const s = fresh()
  prepareFive(s)
  tick(s, s.prep.rindAt + rindWarning - s.time)
  act(s, '接单开关', 0)
  assert.ok(s.book.accepting && s.book.queue.length)
  assert.notEqual(guide(s, undefined, undefined, true)[0], '清果皮')
  const next = () =>
    guide(
      s,
      undefined,
      undefined,
      true,
      true,
      false,
      true,
      false,
      false,
      true,
    )[0]
  assert.equal(next(), '清果皮')
  s.brew = 4
  assert.notEqual(next(), '清果皮')
  s.brew = 0
  s.reserve = { brew: 2 }
  assert.notEqual(next(), '清果皮')
  delete s.reserve
  act(s, '请备料员', 0)
  act(s, '喊常清', 0)
  assert.notEqual(next(), '清果皮')
  act(s, '喊常清', 0)
  for (const id of ['清果皮', '扎袋', '厨余桶', '清洗站']) {
    assert.equal(next(), id)
    act(s, id, 0)
  }
  assert.equal(rindHint(s), '')
  assert.equal(s.ledger.trash.peels, 1)
  assert.equal(s.clean.hands[0], false)
})
test('目击者当场提醒，读档不重置，不抢出餐口，扎袋消除提醒但顾客记得', async () => {
  const { guestCall, callCaption, expressNumber } =
    await import('../../src/guest-call.js')
  let s = exposed()
  act(s, '接单开关', 0)
  tick(s, noticeDelay + 0.05)
  const caption = callCaption(guestCall(s))
  assert.match(caption, /行政小叶.*果蝇.*皮桶/)
  assert.doesNotMatch(caption, /秒后走/)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(callCaption(guestCall(s)), caption)
  assert.equal(expressNumber(s, guestCall(s)), undefined)
  const later = structuredClone(s)
  tick(later, 5)
  assert.equal(guestCall(later), undefined)
  act(s, '清果皮', 0)
  act(s, '扎袋', 0)
  assert.equal(guestCall(s), undefined)
  assert.ok(s.book.queue[0].sawFlies)
})

test('两位客人先后在场，转桶后辨认小叶看到的那批，报表不重复计单', async () => {
  const { liveAccount, showWitness } = await import('../../src/live-account.js')
  const { witness } = await import('../../src/waste.js')
  const s = exposed()
  const student = { id: 94 },
    office = { admin: true, id: 92 }
  act(s, '请店员', 0)
  act(s, '喊清运', 0)
  witness(s, student)
  const snap = liveAccount(s)
  act(s, '清果皮', 0)
  witness(s, office)
  witness(s, office)
  witness(s, student)
  const log = liveAccount(s).witness
  assert.equal(snap.witness.orders, 1)
  assert.equal(log.orders, 2)
  assert.equal(log.source, '皮桶 · 瓜皮')
  assert.equal(log.office.source, '厨余桶 · 瓜皮')
  assert.equal(log.worker, '阿满')
  const lines = []
  showWitness(
    log,
    (_, x) => lines.push(x),
    (a, b) => lines.push(a + b),
  )
  assert.match(lines.join(' '), /小叶 #92.*厨余桶/)
  assert.doesNotMatch(lines.join(' '), /小禾当时/)
})
