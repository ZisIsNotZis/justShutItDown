import { teaDay } from './simulate-tea-day.mjs'
import { pathToFileURL } from 'node:url'

// Pace models other work per ticket. Both policies receive identical
// equipment, a paid shift, the same clock and the same customer generator.
export function crewDays() {
  return [0.35, 12, 20, 23, 26, 32].flatMap((pace) =>
    [1, 3, 4].flatMap((day) =>
      [false, true].map((queue) => teaDay(day, null, true, { pace, queue })),
    ),
  )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.table(crewDays())
