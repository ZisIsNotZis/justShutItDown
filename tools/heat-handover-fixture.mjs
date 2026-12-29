import { warmRelay } from './sim/simulate-warm-relay.mjs'

// Five real shifts simulated from a new shop. Preserve the active worker,
// pending tickets and warming clocks at both handover decisions.
export function handoverFrames() {
  let pickup, warming
  warmRelay(
    true,
    true,
    0.5,
    (s, id, line) => {
      if (id !== '取杯') return
      if (line.includes('趁阿满来接杯')) pickup ??= structuredClone(s)
      if (line.includes('趁侧垫加热')) warming ??= structuredClone(s)
    },
    true,
    true,
  )
  if (!pickup || !warming) throw Error('十二杯接力没有到达交接工位')
  return { pickup, warming }
}
