import { redPotsFor, redPackCents } from './black-pot-state.js'
import { pumpCents, syrupExpired, syrupPlan, freightCents } from './syrup.js'
import { teaCentsPerLitre } from './brew.js'
import { centsPerLitre, secondsPerLitre, waterBill } from './boiler.js'
import { yieldOf } from './melon-lots.js'
import { nextCarton } from './milk-lots.js'
import { cartonVolume, milkOpeningCost } from './milk-stock.js'
import { pearlOpeningCost } from './pearl-stock.js'
import { melonOpeningCost } from './supply.js'

// Plan from unopened stock, not hypothetical sales. Follow the milk clip
// on equal dates. Use the front melon shelf first when dates tie.
export function prepCost(s, demand, day, fruit, teaLitres, pearlBags) {
  let milk = 0,
    melon = 0
  let ml = demand.milk
  const shelf = s.dairy.shelf.filter((c) => c.through >= day)
  while (ml > 0 && shelf.length) {
    const carton = nextCarton(shelf)
    shelf.splice(shelf.indexOf(carton), 1)
    if (carton.consigned) milk += milkOpeningCost
    ml -= cartonVolume(carton)
  }
  let portions = demand.fruit
  for (const lot of fruit
    .filter((c) => c.through >= day)
    .sort((a, b) => a.through - b.through)) {
    if (!(portions > 0)) break
    if (lot.due) melon += melonOpeningCost
    portions -= yieldOf(lot)
  }
  const pearls = Math.min(pearlBags, s.dry.consigned) * pearlOpeningCost
  const sugar = (demand.sugar ?? 0) * pumpCents
  const staleSugar =
    sugar && syrupExpired(s, day) ? s.syrup.left * pumpCents : 0
  const freight = sugar
    ? syrupPlan(s, demand.sugar, day).trips * freightCents
    : 0
  const red = redPotsFor(demand)
  const tea = teaLitres * teaCentsPerLitre + red * redPackCents
  // Tomorrow starts cold. Today, credit completed litres and only the
  // part of the current heating cycle already included in the bill.
  const today = day === s.day
  const litres = Math.max(
    0,
    teaLitres + red + pearlBags - (today ? s.boiler.litres : 0),
  )
  const seconds = Math.max(
    0,
    litres * secondsPerLitre - (today ? s.boiler.progress : 0),
  )
  const water = today
    ? waterBill({ ledger: { heating: (s.ledger.heating ?? 0) + seconds } }) -
      waterBill(s)
    : litres * centsPerLitre
  return {
    milk,
    melon,
    pearls,
    tea,
    sugar,
    water,
    ...(freight ? { freight } : {}),
    ...(staleSugar ? { staleSugar } : {}),
    total: milk + melon + pearls + tea + sugar + staleSugar + freight + water,
  }
}
