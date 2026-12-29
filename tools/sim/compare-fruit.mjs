import { continuous } from './simulate-continuous.mjs'
// Paired initial states, not fixed arrivals. Changes in service affect later demand.
const shifts = Array.from({ length: 128 }, (_, seed) =>
  [false, true].map((early) => continuous(seed, 2, true, undefined, early)),
)
const results = {}
for (const key of [
  'cups',
  'net',
  'wasteFruit',
  'fruitWait',
  'missed',
  'errors',
  'orders',
]) {
  const total = (i) =>
    +shifts.reduce((n, pair) => n + pair[i][key], 0).toFixed(1)
  results[key] = {
    late: total(0),
    early: total(1),
    lower: shifts.filter(([a, b]) => a[key] > b[key]).length,
    higher: shifts.filter(([a, b]) => a[key] < b[key]).length,
  }
}
console.table(results)
