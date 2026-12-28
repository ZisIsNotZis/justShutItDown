import { week } from './simulate-velvet.mjs'
function run(seed, suggest) {
  const { history } = week('both', 540, suggest, seed)
  const sum = (f) => history.reduce((n, d) => n + f(d), 0)
  return {
    cups: sum((d) => d.cups),
    net: sum((d) => d.net),
    missed: sum((d) => d.missed),
    errors: sum((d) => d.errors),
    sold: sum((d) => d.suggestions?.['sunset>pink']?.sold ?? 0),
    refused: sum((d) => d.suggestions?.['sunset>pink']?.taste ?? 0),
  }
}
const rows = []
for (let seed = 0; seed < 32; seed++) {
  const a = run(seed, false),
    b = run(seed, true)
  rows.push({
    seed,
    cups: a.cups,
    withSuggestion: b.cups,
    gain: b.cups - a.cups,
    netChange: (b.net - a.net) / 100,
    sold: b.sold,
    refused: b.refused,
    missed: a.missed,
    withMisses: b.missed,
    errors: a.errors + b.errors,
  })
}
console.table(rows)
for (const key of [
  'gain',
  'netChange',
  'sold',
  'refused',
  'missed',
  'withMisses',
  'errors',
]) {
  const list = rows.map((r) => r[key]).sort((a, b) => a - b)
  console.log(
    'metric, min, median, max, sum, positive pairs',
    key,
    list[0],
    (list[15] + list[16]) / 2,
    list.at(-1),
    list.reduce((a, b) => a + b),
    list.filter((n) => n > 0).length,
  )
}
console.log(rows.map((r) => r.gain).join(','))
