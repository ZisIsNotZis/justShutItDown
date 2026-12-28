// Keep each panel's horizontal anchor. Move the smallest distance along
// that column, excluding the crosshair and the actual projected sign.
function column(box, occupied, height) {
  const gap = 5
  const targets = occupied.filter(
    (r) => box.x < r.x + r.width + gap && r.x < box.x + box.width + gap,
  )
  const limit = Math.max(0, height - box.height)
  const positions = [box.y, 0, limit]
  for (const r of targets)
    positions.push(r.y - box.height - gap, r.y + r.height + gap)
  let best,
    cost = Infinity
  for (const y of positions) {
    if (y < 0 || y > limit) continue
    let penalty = Math.abs(y - box.y)
    for (const r of targets) {
      const overlap =
        Math.min(y + box.height, r.y + r.height + gap) - Math.max(y, r.y - gap)
      if (overlap > 0) penalty += overlap * (r.priority ?? 100)
    }
    if (penalty < cost) {
      best = y
      cost = penalty
    }
  }
  return { y: best, cost }
}

export function fitColumn(box, occupied, height) {
  return column(box, occupied, height).y
}

// Last resort for an unusually large target like the order screen. Try
// the opposite side only when the coach cannot fit its original column.
export function fitPanel(box, occupied, w, h, canShift) {
  const preferred = column(box, occupied, h)
  if (canShift && preferred.cost > h) {
    const x = w - box.x - box.width
    const opposite = column({ ...box, x }, occupied, h)
    if (opposite.cost < preferred.cost) return { x, y: opposite.y }
  }
  return { x: box.x, y: preferred.y }
}
// Spend the outer margin before dropping the clock below the lesson.
export function fitClock(box, occupied, h) {
  const home = column(box, occupied, h)
  if (home.cost > box.x && box.x > 6) {
    const edge = column({ ...box, x: 6 }, occupied, h)
    if (edge.cost + box.x - 6 < home.cost) return { x: 6, y: edge.y }
  }
  return { x: box.x, y: home.y }
}
export function panelFit(info, receipt, card, tips, marker, boardBounds) {
  const nodes = [info, receipt, tips, card]
  const sizes = new Map()
  let active = false
  function place() {
    const w = innerWidth,
      h = innerHeight
    const board = boardBounds?.(w, h)
    const visible =
      (!card.hidden || board) && !receipt.classList.contains('expanded')
    if (!visible) {
      if (active) for (const n of nodes) n.style.translate = ''
      active = false
      return
    }
    active = true
    const occupied = [
      { x: w / 2 - 10, y: h / 2 - 10, width: 20, height: 20, priority: 1000 },
    ]
    if (board) occupied.push(board)
    if (!marker.hidden) {
      const width = Math.max(32, parseFloat(marker.style.width) + 6),
        height = parseFloat(marker.style.height) + 6
      const cx = (w * parseFloat(marker.style.left)) / 100
      const cy = (h * parseFloat(marker.style.top)) / 100
      occupied.push({
        x: cx - width / 2,
        y: cy - height / 2,
        width,
        height,
        priority: 500,
      })
      if (marker.dataset.badge && !marker.textContent) {
        const below = marker.classList.contains('below')
        occupied.push({
          x: cx - 15,
          y: below ? cy + height / 2 : cy - height / 2 - 30,
          width: 30,
          height: 30,
          priority: 500,
        })
      }
    }
    for (const n of nodes) {
      const size = sizes.get(n)
      if (!size || n.hidden) continue
      const { width, height } = size
      const middle =
        n.classList.contains('betweenHands') ||
        (n === tips && !n.classList.contains('besideCup'))
      const x = middle
        ? (w - width) / 2
        : n === receipt
          ? w * 0.98 - width
          : w * 0.02
      const y =
        n === info
          ? h * 0.012
          : n === receipt
            ? h * 0.03
            : n === tips
              ? h * 0.97 - height
              : h * (middle ? 0.15 : 0.13)
      const next =
        n === info
          ? fitClock({ x, y, width, height }, occupied, h)
          : fitPanel(
              { x, y, width, height },
              occupied,
              w,
              h,
              n === card && !middle,
            )
      const dx = Math.round(next.x - x)
      const shift = Math.round(next.y - y)
      const translate = shift || dx ? dx + 'px ' + shift + 'px' : ''
      if (n.style.translate !== translate) n.style.translate = translate
      occupied.push({ x: x + dx, y: y + shift, width, height })
    }
  }
  const observer = new ResizeObserver((entries) => {
    for (const e of entries) {
      const b = e.borderBoxSize?.[0]
      if (b?.inlineSize)
        sizes.set(e.target, { width: b.inlineSize, height: b.blockSize })
    }
    place()
  })
  for (const n of nodes) observer.observe(n)
  return place
}
