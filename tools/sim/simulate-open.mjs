import { budgets, fastBudgets } from '../../src/intake.js'
import { moveStation } from '../../src/layout.js'
import { financed } from './simulate-finance.mjs'
import { closingGuide } from '../../src/closing-guide.js'
import { act, tick, restore } from '../../src/shop.js'
import { rush } from './simulate-guided-rush.mjs'
import { pathToFileURL } from 'node:url'

export function openRush(
  previous,
  early,
  cap = Infinity,
  openUntil = 300,
  onOrder,
  receiveMilk = false,
  team,
) {
  const initial = structuredClone(previous)
  act(initial, '次日', 0)
  if (team?.near && !initial.printerNear) moveStation(initial, '标签机')
  for (const id of team?.equipment ?? []) act(initial, id, 0)
  if (team?.pot) {
    act(initial, '珍珠搅拌器', 0)
    if (team.pot === 'lift') act(initial, '珍珠提篮器', 0)
  }
  if (team?.timed != null) {
    act(initial, '装备料屏', 0)
    const fast = team.timed < 0
    const options = fast ? fastBudgets : budgets
    const target =
      team.timed === 0 ? undefined : options[Math.abs(team.timed) - 1]
    if (team.timed === 0) act(initial, '待交限0', 0)
    else if (!target) throw Error('未知接单档位')
    for (
      let i = 0;
      i < options.length && initial.book.secondsPerCup !== target;
      i++
    )
      act(initial, fast ? '快档接单' : '按时接单', fast ? 1 : 0)
    if (initial.book.secondsPerCup !== target) throw Error('接单档位切换失败')
  }
  if (team?.margin != null) {
    for (let i = 0; i < 4 && (initial.book.margin || 0) !== team.margin; i++)
      act(initial, '预留机动', 1)
    if ((initial.book.margin || 0) !== team.margin)
      throw Error('机动时间设置失败')
  }
  if (team && !team.rehire) {
    act(initial, '代订留款', 0)
    if (team.limit) act(initial, '团交限' + team.limit, 0)
  }
  let last,
    milkAt,
    wait = 0,
    ordered = 0,
    salesAtCut
  const r = rush(100, 'auto', 0.3, true, 0, true, undefined, false, undefined, {
    stage: 'left',
    shortStage: team?.shortStage,
    earlyCleanup: team?.earlyCleanup,
    finishHalf: team?.finishHalf,
    afterAction: team?.afterAction,
    sweepSeconds: 0.22,
    initial,
    walk: team?.walk,
    prepare: team?.prepare,
    alternate: team?.alternate,
    duties: team?.duties,
    receiveMilk: receiveMilk && !team?.rehire,
    delegateCups: !!team,
    rehire: !!team?.rehire,
    cap,
    openUntil,
    early,
    observe(s, id, line) {
      team?.observe?.(s, id, line)
      if (id === '订奶') {
        if (!ordered) onOrder?.(s, line)
        milkAt ??= s.time
        ordered++
      }
      if (line.startsWith('等鲜奶配送')) wait++
      if (s.time >= openUntil + (s.ledger.opened ?? 0)) salesAtCut ??= s.served
      last = s
    },
  })
  const s = restore(JSON.parse(JSON.stringify(last)))
  let lastStep
  for (
    let i = 0;
    i < 600 && !s.book.queue.length && s.phase !== 'closed';
    i++
  ) {
    const [id, text] = closingGuide(s)
    lastStep = [id, text]
    if (id != null) act(s, id, /右键/.test(text) ? 1 : 0)
    tick(s, 0.35)
  }
  const d = s.phase === 'closed' ? s.history[0] : null
  return {
    ...(team
      ? { closed: s, cases: d?.caseOrders?.cups, wages: d?.flows.工资 }
      : {}),
    cartons: d?.prepper?.milkShelved ?? 0,
    net: d ? d.net / 100 : lastStep,
    cap,
    early,
    milkAt: milkAt == null ? null : +milkAt.toFixed(2),
    ordered,
    wait: +(wait * 0.12).toFixed(2),
    salesAtCut,
    served: r.served,
    missed: r.missed,
    time: r.t,
    sales: last.ledger.flows.售茶 / 100,
    errors: r.errors,
    remaining: last.book.queue.length,
    stuck: r.last?.at(-1),
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  for (const buffer of [25, Infinity]) {
    const { s } = financed(false, buffer)
    console.table(
      [1, 2, Infinity].flatMap((cap) =>
        [false, true].map((early) => openRush(s, early, cap)),
      ),
    )
  }
}
