import { signPocket } from '../../src/packing.js'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { career } from './simulate-career.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
export function rush(
  qty,
  mode = qty === 30 ? 'single' : 'auto',
  pace = 0.3,
  meter = false,
  zone,
  prep = false,
  recovery,
  waitForTank = false,
  teaCrew,
  {
    stage = false,
    shortStage = false,
    earlyCleanup = false,
    finishHalf = false,
    observe,
    sweepSeconds,
    beforeAction,
    afterAction,
    atFinish,
    initial,
    openUntil = 0,
    cap = Infinity,
    early = true,
    receiveMilk = false,
    rehire = false,
    delegateCups = false,
    walk,
    prepare = false,
    alternate = false,
    duties = [],
  } = {},
) {
  let s = initial ?? career({ shifts: qty === 30 ? 4 : 5 }).s
  if (!s.reserve && mode !== 'single') act(s, '备茶桶', 0)
  if (!s.autoFeed && mode === 'auto') act(s, '空桶自补', 0)
  if (meter && !s.auto) act(s, '定量阀', 0)
  assert.equal(!!s.auto, meter)
  assert.equal(!!s.reserve, mode !== 'single')
  assert.equal(!!s.autoFeed, mode === 'auto')
  if (zone != null) {
    act(s, '请店员', rehire ? 1 : 0)
    for (let i = 0; i < zone; i++) act(s, '接杯区域', 0)
    if (!s.staff.forecastIce) act(s, '店员补冰', 1)
    assert.ok(s.staff.forecastIce)
  }
  if (prep) {
    act(s, '请备料员', rehire ? 1 : 0)
    if (delegateCups && !rehire) act(s, '店员补杯', 1)
    if (receiveMilk) act(s, '店员收奶', 0)
    if (!s.prepper.receive) act(s, '店员备瓜', 1)
    assert.ok(s.prepper.receive)
    if (recovery) {
      if (recovery.flats != null) s.supply.flats = recovery.flats
      act(s, '店员清皮', 0)
      if (recovery.recycle) act(s, '店员清皮', 1)
    }
  }
  if (teaCrew) {
    act(s, '备桶提篮器', 0)
    if (teaCrew.upper) act(s, '备桶提篮器', 1)
    if (teaCrew.supply) act(s, '店员管茶', 1)
    assert.ok(s.reserve.autoLift)
    if (teaCrew.cups) {
      if (teaCrew.cups === 'twin') act(s, '双列杯架', 0)
      act(s, '店员补杯', 1)
    }
  }
  for (const [key, hand = 0] of duties) act(s, key, hand)
  const events = [],
    waits = {}
  if (prepare) {
    for (let i = 0; i < 800; i++) {
      const [id, line] = guide(s, undefined, undefined, true, true, stage)
      if (id === '接单开关') break
      if (i === 799) throw Error(line)
      if (
        id == null ||
        /等绿灯|等三格|浸泡中|冲洗中|等瓜勺|等茶盒|等瓜到/.test(line)
      ) {
        tick(s, 0.12, walk?.pose)
        continue
      }
      if (walk?.approach(s, id)) continue
      act(s, id, /右键/.test(line) ? 1 : 0)
      tick(s, pace, walk?.pose)
    }
  }
  walk?.approach(s, '接单开关')
  act(s, '接单开关', 0)
  if (openUntil) openUntil += s.time
  if (!openUntil) act(s, '接单开关', 0)
  if (!openUntil) assert.equal(s.book.queue[0].qty, qty)
  const due = s.book.queue[0]?.due
  let saved = false
  for (
    let i = 0;
    i < 16000 && (s.book.queue.length || s.time < openUntil);
    i++
  ) {
    if (
      openUntil &&
      s.book.accepting !==
        (s.time < openUntil &&
          s.book.queue.filter((o) => !o.admin).length < cap)
    ) {
      if (walk?.approach(s, '接单开关')) continue
      const msg = act(s, '接单开关', s.hands[0] ? 1 : 0)
      if (/已停新单|已恢复接单/.test(msg)) {
        tick(s, pace, walk?.pose)
        continue
      }
    }
    if (!s.book.queue.length) {
      tick(s, 0.12, walk?.pose)
      continue
    }
    const [id, line] = guide(
      s,
      undefined,
      undefined,
      !!openUntil,
      true,
      stage,
      early,
      typeof alternate === 'function' ? alternate(s) : alternate,
      shortStage,
      earlyCleanup,
    )
    const purchase = beforeAction?.(s, id)
    if (purchase) {
      const result = act(s, purchase, 0)
      events.push({ n: s.served, id: purchase, result, line: purchase })
      tick(s, pace, walk?.pose)
      continue
    }
    observe?.(s, id, line)
    teaCrew?.observe?.(s, id, line)
    // Control run: same actions, but defer opening the tap until the
    // reserve is empty. An already flowing tap must still be shut on time.
    if (waitForTank && s.reserve?.flow && id === '茶阀' && !s.open) {
      tick(s, 0.12, walk?.pose)
      continue
    }
    if (
      (id == null && !/按住 [QE].*摇/.test(line)) ||
      /小禾清皮中|等小禾|小禾正在搬茶盒|等阿满交完|定量阀会自停|等绿灯|等三格|盯住|浸泡中|冲洗中|等瓜勺|等备茶|等滤篮|等纸签|等满壶自停|等锤头移开|等洗棒|等茶盒|等瓜到|等珍珠焖好|等瓜到/.test(
        line,
      )
    ) {
      const wait = line.split('，')[0].split(' · ')[0]
      waits[wait] = (waits[wait] || 0) + 1
      tick(s, 0.12, walk?.pose)
      continue
    }
    if (walk?.approach(s, id)) continue
    const splitGroup = line.includes('Shift 点绿牌退半升')
    const switchTea = finishHalf === 'hint' || finishHalf === 'split'
      ? line.includes('Shift 点蓝牌可少泡半升') || (finishHalf === 'hint' && splitGroup)
      : finishHalf && id === '小茶包' && !s.book.accepting && !s.leaves.half &&
        s.hands.every((item) => !item || item.tool !== '茶包') && s.hands.includes(null)
    if (switchTea) {
      if (walk?.approach(s, '半升档')) continue
      const result = act(s, '半升档', s.hands.indexOf(null))
      assert.ok(s.leaves.half, result)
      events.push({ n: s.served, id: '半升档', line: '停单后切半升档', result })
      tick(s, pace, walk?.pose)
      continue
    }
    if (line.includes('沿冰缓倒')) {
      act(s, '分茶' + id, line.includes('按住 E') ? 1 : 0, 0.1)
      tick(s, 0.1, walk?.pose)
      continue
    }
    if (line.includes('按住 Q 和 E')) act(s, '摇匀', 1)
    const pull = /对准取餐牌按 ([QE]) .*抽/.exec(line)
    const result = pull
      ? act(s, signPocket(s, id).action, pull[1] === 'E' ? 1 : 0)
      : act(
          s,
          id === '封杯' && line.includes('揭盖') ? '揭盖' : (id ?? '摇匀'),
          /右键|按住 E/.test(line) ? 1 : 0,
        )
    events.push({ n: s.served, id, line, result })
    afterAction?.(s, id, line, result)
    if (events.length > 30 && events.slice(-30).every((e) => e.id === id)) break
    // In a continuous pass the two hands contact each pad together.
    // Keep the ordinary interaction time on pickup and the final pad.
    const inRow =
      (stage || shortStage) && Number.isInteger(id) && id >= 3 && id <= 12
    const contact = inRow && sweepSeconds != null && line.includes('边排边贴')
    const sliding =
      inRow &&
      sweepSeconds != null &&
      ((line.includes('补贴刚放下') &&
        s.hands.some((c) => c?.tool === '标签')) ||
        line.includes('按签加瓜'))
    tick(
      s,
      contact ? 0 : sliding && id !== 7 && id !== 12 ? sweepSeconds : pace,
      walk?.pose,
    )
    if (finishHalf === 'split' && splitGroup) {
      const h = line.includes('右键') ? 1 : 0
      const result = act(s, '退半升', h)
      assert.equal(s.hands[h]?.litres, 2.5, result)
      events.push({ n: s.served, id: '退半升', line, result })
      tick(s, pace, walk?.pose)
    }
    if (!saved && s.served >= qty / 2) {
      s = restore(JSON.parse(JSON.stringify(s)))
      saved = true
    }
  }
  atFinish?.(structuredClone(s))
  return {
    qty,
    mode,
    pace,
    meter,
    due,
    saved,
    spent: s.ledger.flows.订瓜,
    tea: s.ledger.flows.茶底,
    served: s.served,
    ...(recovery
      ? {
          recycled: s.prepper.recycled ?? 0,
          flats: s.supply.flats,
          paper: s.ledger.flows.纸板回收 ?? 0,
          bags: s.prepper.trashBags,
          peels: s.ledger.trash?.peels,
          pendingPeels:
            s.prep.rinds +
            s.bin.peels +
            [...s.hands, ...s.staff.hands, ...s.prepper.hands].reduce(
              (n, c) => n + (c?.tool === '厨余袋' ? c.peels : 0),
              0,
            ),
          walked: s.prepper.walked,
        }
      : {}),
    ...(teaCrew
      ? {
          upper: s.prepper.reserveLitres,
          restock: s.prepper.teaShelved,
          waste: s.prepper.teaWaste,
          manual: events.filter((e) =>
            [
              '茶包',
              '小茶包',
              '泡茶',
              '备茶桶',
              '备桶取渣',
              '取茶渣',
              '收茶',
              '订茶',
            ].includes(e.id),
          ).length,
          teaLeft: s.tea + (s.reserve?.tea ?? 0),
          teaBags: s.leaves.packets * 3 + (s.leaves.singles ?? 0),
        }
      : {}),
    ...(teaCrew?.cups
      ? {
          cupCases: s.prepper.cupCases,
          cupLoads: s.prepper.cupLoads,
          stock: s.cupStock,
          dock: s.cupDock?.packs,
          cupCost: -s.ledger.flows.杯材,
        }
      : {}),
    received: s.prepper?.received,
    loaded: s.prepper?.fruitLoaded,
    staff: s.staff?.served,
    refills: s.staff?.refills,
    t: +s.time.toFixed(2),
    actions: events.length,
    prints: events.filter((e) => e.id === '标签机').length,
    relayCups: events.filter((e) => e.line.includes('趁接茶做下一杯')).length,
    ...(stage
      ? {
          tips: events.filter((e) => e.line.includes('按签加瓜')).length,
          rows: events.filter((e) => e.id === '五连杯').length,
        }
      : {}),
    auto: s.ledger.autoTea,
    spilled: s.ledger.spilled,
    errors: s.ledger.errors,
    missed: s.ledger.missed,
    waits,
    last: s.served < qty ? events.slice(-3) : undefined,
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const qty of [30, 100])
    for (const mode of qty === 30 ? ['single'] : ['single', 'manual', 'auto'])
      console.log(JSON.stringify(rush(qty, mode)))
  console.log(JSON.stringify(rush(100, 'auto', 0.3, true)))
}
