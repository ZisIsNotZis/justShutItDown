import { redRush } from './sim/simulate-red.mjs'
export function badgeShift(spout) {
  let s
  const result = redRush({
    delegate: true,
    spout,
    dual: true,
    pads: 5,
    freePad: true,
    paired: true,
    rolling: true,
    badge: true,
    observe(shop) {
      s = shop
    },
  })
  return { s, result }
}
