// Paired shift replay. Use --csv to inspect individual timings and rejects.
import assert from 'node:assert/strict'
import { festivalMorning, runFestival } from './simulate-festival.mjs'
import { prepReport } from '../../src/prep-screen.js'
import { act } from '../../src/shop.js'
const start = festivalMorning()
for (const id of ['计件器', '撑袋架', '装备料屏', '货架感应', '算缺口'])
  act(start, id, 0)
const cupPlan = prepReport(start).quote.cups
const csv = process.argv.includes('--csv')
if (csv)
  console.log(
    '提前毫升,按提示排茶,交付杯数,投茶升数,手阀多接毫升,弃茶毫升,退杯原因',
  )
for (const drain of [false, true]) {
  const counts = {}
  for (let i = 0; i <= 112; i++) {
    const leadMl = i / 10
    const { s, rejected } = runFestival(
      structuredClone(start),
      true,
      1,
      false,
      'paid',
      { cupPlan, leadMl, drain, stopAtReject: true },
    )
    if (!rejected) assert.equal(s.served, 100)
    const litres = -s.ledger.flows.茶底 / 100
    const outcome = rejected || litres + ' 升交齐'
    counts[outcome] = (counts[outcome] ?? 0) + 1
    if (csv)
      console.log(
        [
          leadMl,
          Number(drain),
          s.served,
          litres,
          Math.round(s.ledger.machineLog.manual.over),
          Math.round(s.ledger.wasteTea),
          rejected,
        ].join(','),
      )
  }
  if (!csv) console.log(drain ? '按提示排茶' : '始终续接', counts)
}
