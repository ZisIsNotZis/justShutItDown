export const columns = 14
export const badgeRows = 4
export function cellIndex(pos, rows = badgeRows) {
  const x = Math.min(columns - 1, Math.max(0, Math.floor((pos.x + 4.2) / 0.6)))
  const z = Math.min(rows - 1, Math.max(0, Math.floor((pos.z - 0.84) / 0.44)))
  return z * columns + x
}
export function recordCell(grid, pos, amount) {
  grid[cellIndex(pos, grid.length / columns)] += amount
}

// Only count a position when removing that body alone reopened the route.
export function recordYield(log, w, paired) {
  if (w.yieldCell == null || w.task !== '借过一下！') return
  const cells = (log.yields ??= {})
  const key = w.yieldCell + columns * badgeRows * (paired ? w.yieldSeat + 1 : 0)
  cells[key] = (cells[key] ?? 0) + 1
}
export function yieldPeak(log) {
  let peak
  for (const [key, ticks] of Object.entries(log?.yields ?? {})) {
    if (peak && ticks <= peak.ticks) continue
    const cell = key % (columns * badgeRows)
    const x = ((cell % columns) + 0.5) * 0.6 - 4.2
    const row = ['前台边', '过道前侧', '过道后侧', '后场边'][
      Math.floor(cell / columns)
    ]
    const seat = Math.floor(key / (columns * badgeRows))
    const where =
      row + ' · 中线' + (x < 0 ? '左' : '右') + Math.abs(x).toFixed(1) + '米'
    peak = {
      cell,
      ticks,
      label:
        (seat ? seat + '号位' : '店主') +
        '让开可通 · ' +
        where +
        ' · ' +
        (ticks / 10).toFixed(1) +
        '秒',
    }
  }
  return peak
}
