// Paired counterfactuals at the sign, before capacity, prep or payment.
import { fresh, act } from '../../src/shop.js'
import { visitorAt } from '../../src/visitors.js'
import { consider } from '../../src/suggestions.js'
import { menu } from '../../src/drinks.js'
const cohort = fresh()
cohort.book.seed = 266
const requests = []
for (let i = 4; i < 1204; i++) {
  const v = visitorAt(cohort, i)
  if (v.drink === 'latte' && !v.design && !v.rider) requests.push(v)
}
const rows = []
for (const to of ['boba', 'snow', 'pink']) {
  for (let yuan = 0; yuan <= 2; yuan++) {
    const s = fresh()
    act(s, '下架latte', 0)
    for (let i = 0; i < 3 && s.book.suggest?.latte !== to; i++)
      act(s, '推荐latte', 0)
    const route = 'latte>' + to
    for (let i = 0; i < yuan; i++) act(s, '让价' + route, 0)
    let accepted = 0,
      total = 0
    for (const [i, v] of requests.entries()) {
      const quote = consider(s, '路过的·' + i, v)
      if (!quote) continue
      accepted++
      total += menu[quote.drink].price - (quote.discount ?? 0)
    }
    const { price, taste } = s.ledger.suggestions[route]
    rows.push({
      改点: menu[to].name,
      让价: yuan,
      询价: requests.length,
      超预算: price,
      口味不合: taste,
      接受: accepted,
      报价合计: total / 100,
    })
  }
}
console.table(rows)
