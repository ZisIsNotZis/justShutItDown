import { recipe, itemFor, ingredientError, volume } from './drinks.js'
import { flagged } from './freshness.js'
import { allHands } from './hands.js'

// A transfer in progress takes precedence over the original sticker.
// Emptying a labelled cup records its line, not a copy of its contents.
function receivers(s, b) {
  const hands = allHands(s)
  return b.cup
    ? [b.cup]
    : b.flow?.out
      ? hands.filter((c) => c?.atBlender)
      : [...hands, ...s.slots].filter(
          (c) =>
            !b.source ||
            (c?.label?.id === b.source.id && c.label.n === b.source.n),
        )
}

export function mixReceiver(s) {
  const b = s.blender,
    mix = b?.mix
  if (!mix || flagged(s, mix) || mix.slushUntil <= s.time) return
  const candidates = receivers(s, b)
  for (const order of s.book.queue) {
    const receiver = candidates.find((c) => {
      if (
        !c?.label ||
        c.tool ||
        c.lid ||
        flagged(s, c) ||
        volume(c) !== (c.pearls || 0) * 45
      )
        return false
      if (order.id !== c.label.id) return false
      const line = itemFor(order, c.label.n)
      if (!line || line.done) return false
      const r = recipe(line)
      if (!r.blended || (c.pearls || 0) > (r.pearls || 0)) return false
      if (volume(mix) + (r.pearls || 0) * 45 > 500 + 1e-6) return false
      // Pearls can be added to the base cup separately before dispensing.
      return !ingredientError(
        { ...mix, blended: true, hits: 4, pearls: r.pearls },
        line,
      )
    })
    if (receiver) return receiver
  }
}

export function reservedReceiver(s, c) {
  const b = s.blender
  if (!b?.mix || !c?.label) return false
  if (b.source) return receivers(s, b).includes(c)
  return mixReceiver(s) === c
}
