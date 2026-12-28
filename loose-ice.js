import { cubeLife, scoopMl } from './cup-ice.js'

// A portion moves as a unit. It keeps the original open-container clock,
// including water already present around its three remaining pieces.
export function flightTime(j) {
  const v = 1.12 + j * .32
  return (v + Math.sqrt(v * v + 2 * 9.81 * .27)) / 9.81
}

export function iceFraction(portion, now) {
  return Math.max(0, Math.min(1, 1 - (now - portion.born) / cubeLife))
}

export function looseVolume(stain) {
  return stain.ml + (stain.ice?.length ?? 0) * scoopMl
}

export function loseTopIce(s, c, spot) {
  const i = Number(c.ice) - 1
  const born = c.iceAt?.[i] ?? s.time
  c.iceAt?.pop()
  c.iceFalls?.pop()
  c.ice = i === 1 ? true : i
  const stains = (s.clean.splashes ??= {})
  const stain = (stains[spot] ??= { ml: 0, at: s.time, latest: 0 })
  ;(stain.ice ??= []).push({ born, at: s.time })
  s.ledger.wasteIce = (s.ledger.wasteIce ?? 0) + 1
  s.ledger.flyingIce = (s.ledger.flyingIce ?? 0) + 1
}

export function clearSplash(a, id) {
  const stain = a.splashes[id]
  if (stain.ice?.length) stain.ice.shift()
  else stain.ml = Math.max(0, stain.ml - 150)
  if (looseVolume(stain) <= 1e-6) delete a.splashes[id]
}
