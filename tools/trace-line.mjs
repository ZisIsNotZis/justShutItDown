import { line } from './sim/simulate-line.mjs'
export function trace(options = {}) {
  const metres = {}
  let prior = 0,
    pairs = 0,
    pair = false,
    trips = 0,
    loaded = false,
    bagTrips = 0,
    bag = false
  const { s, ...result } = line({
    ...options,
    observe(s, d) {
      options.observe?.(s, d)
      const w = s.staff
      if (!w) return
      metres[w.task] = (metres[w.task] ?? 0) + w.walked - prior
      prior = w.walked
      const hasCup = w.hands.some((c) => c?.label)
      const both = w.hands.every((c) => c?.label)
      if (both && !pair) pairs++
      if (hasCup && !loaded) trips++
      if (!hasCup && w.hands.some((c) => c?.tool === '打包袋') && !bag)
        bagTrips++
      bag = !hasCup && w.hands.some((c) => c?.tool === '打包袋')
      pair = both
      loaded = hasCup
    },
  })
  return {
    ...result,
    pairs,
    trips,
    bagTrips,
    metres: Object.fromEntries(
      Object.entries(metres).map(([k, v]) => [k, +v.toFixed(1)]),
    ),
    cost: s.ledger.flows.打包袋,
  }
}
