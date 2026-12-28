import { remainingFor } from './daily-limit.js'
import { menu, recipe, adjustableSyrup, doublePages } from './drinks.js'

// Adjacent styles only. Never suggest dairy to someone ordering a dairy-free tea.
export const alternatives = {
  blackLemon: [],
  hotBlackLemon: [],
  blackFoam: ['foam'],
  blackCloud: ['cloud'],
  blackMilk: [],
  blackPearl: [],
  warmBlackMilk: [],
  warmBlackPearl: [],
  warm: [],
  warmLemon: [],
  warmBoba: [],
  warmLatte: [],
  hotPearl: [],
  melonLemon: ['lemon', 'melonFoam'],
  lemon: ['foam', 'jasmine'],
  pearlCloud: ['boba', 'cloud'],
  cloud: ['latte', 'boba'],
  melonFoam: ['melon', 'foam'],
  melon: ['jasmine', 'foam'],
  jasmine: ['foam', 'melon'],
  foam: ['jasmine', 'melon'],
  latte: ['boba', 'snow', 'pink'],
  boba: ['latte', 'pearlSnow'],
  snow: ['latte', 'pearlSnow', 'sunset'],
  pearlSnow: ['boba', 'snow'],
  pearlSunset: ['sunset', 'pearlPink', 'pearlSnow'],
  pearlPink: ['pink', 'pearlSunset', 'boba'],
  sunset: ['pink', 'snow', 'velvet'],
  pink: ['velvet', 'sunset', 'latte'],
  pearlVelvet: ['velvet', 'boba'],
  velvet: ['pink', 'sunset', 'pearlVelvet'],
  slush: ['melon', 'jasmine'],
  pearlSlush: ['slush', 'melon'],
}
export function availableSuggestion(s, from) {
  const to = s.book.suggest?.[from]
  if (
    !s.book.off?.[from] ||
    !alternatives[from]?.includes(to) ||
    s.book.off?.[to] ||
    remainingFor(s.book, to) === 0 ||
    (menu[to].blended && !s.blender)
  )
    return
  return to
}
// A concession belongs to one red sign and its current replacement.
// Orders snapshot the quote so editing either sign cannot reprice a ticket.
export function concession(s, from) {
  const cents = s.book.concessions?.[from]
  return cents === 100 || cents === 200 ? cents : 0
}
function extraQuote(from, to, discount = 0) {
  if (!Object.hasOwn(doublePages, from) || !Object.hasOwn(doublePages, to))
    return ''
  return (
    ' · 双珠 ¥' +
    (recipe({ drink: to, extraPearls: true }).price - discount) / 100
  )
}
export function adjustQuote(s, route) {
  const [from, to] = route.split('>')
  if (
    !to ||
    !Object.hasOwn(alternatives, from) ||
    availableSuggestion(s, from) !== to
  )
    return '推荐已变，请重新看牌'
  const table = (s.book.concessions ??= {})
  const cents = (concession(s, from) + 100) % 300
  if (cents) table[from] = cents
  else delete table[from]
  return (
    menu[from].name +
    '改点' +
    menu[to].name +
    (cents ? ' · 今日让 ¥' + cents / 100 : ' · 恢复原价') +
    ' · 实收 ¥' +
    (menu[to].price - cents) / 100 +
    extraQuote(from, to, cents)
  )
}
export function clearSuggestion(s, key) {
  if (s.book.suggest) delete s.book.suggest[key]
  if (s.book.concessions) delete s.book.concessions[key]
}
export function cycleSuggestion(s, from) {
  if (!Object.hasOwn(alternatives, from) || !s.book.off?.[from])
    return '空手按 Shift 点已下架的牌子'
  const table = (s.book.suggest ??= {})
  const options = alternatives[from].filter(
    (key) =>
      !s.book.off[key] &&
      remainingFor(s.book, key) !== 0 &&
      (!menu[key].blended || s.blender),
  )
  const next = options[options.indexOf(table[from]) + 1]
  clearSuggestion(s, from)
  if (!next) {
    return options.length ? '撤下推荐' : '没有在售的相近口味'
  }
  table[from] = next
  return (
    menu[from].name +
    '售罄 · 推荐' +
    menu[next].name +
    ' ¥' +
    menu[next].price / 100 +
    extraQuote(from, next)
  )
}
export function signHint(s, key) {
  const next = availableSuggestion(s, key)
  return (
    '点击恢复' +
    menu[key].name +
    ' · Shift 左键换推荐' +
    (next
      ? '\n改点' +
        menu[next].name +
        ' ¥' +
        (menu[next].price - concession(s, key)) / 100 +
        extraQuote(key, next, concession(s, key)) +
        ' · Shift 右键今日让价 1 / 2 / 0 元'
      : '')
  )
}
// A stated maximum and non-negotiable preferences, fixed at arrival.
export function wantsPhoto(guest, request) {
  return guest === '一中小周' || (guest.includes('·') && request.photo)
}
export function consider(s, guest, request, lastDeal) {
  const from = request.drink,
    to = availableSuggestion(s, from)
  if (!to) return
  const base = recipe(request),
    extraPearls = !!request.extraPearls,
    target = recipe({ drink: to, extraPearls })
  if (remainingFor(s.book, to, extraPearls) === 0) return
  const spare =
    { 小区保安: 0, 一中小周: 0, 楼上会计: 200, 跑团老秦: 100 }[guest] ??
    100 * request.budget
  const budget = lastDeal?.budget ?? base.price + spare
  const log = (s.ledger.suggestions ??= {})
  const row = (log[from + '>' + to] ??= {
    from,
    to,
    ordered: 0,
    sold: 0,
    sales: 0,
    price: 0,
    taste: 0,
  })
  function decline(kind, words) {
    row[kind]++
    s.ledger.declined = {
      at: s.time,
      text: guest + '：' + target.name + '？' + words,
    }
  }
  const discount = concession(s, from)
  if (target.price - discount > budget)
    return decline(
      'price',
      lastDeal?.drink === to
        ? '上回' +
            lastDeal.paid / 100 +
            '块，今天要' +
            (target.price - discount) / 100 +
            '块？我只带了' +
            budget / 100 +
            '块。'
        : '我就带了' + budget / 100 + '块，下回吧。',
    )
  if (!request.ice && (target.layered || target.foam || target.blended))
    return decline('taste', '我今天想喝去冰的。')
  if (request.sugar === 0 && adjustableSyrup(base) && !adjustableSyrup(target))
    return decline('taste', '我不要另加糖浆，换杯也一样。')
  if (base.layered && !target.layered && wantsPhoto(guest, request))
    return decline('taste', '我想拍个分层的，今天先算了。')
  if (extraPearls && target.pearls !== 2)
    return decline('taste', '我冲着双份珍珠来的。')
  if (base.pearls && !target.pearls && guest === '小区保安')
    return decline('taste', '没珍珠我就不排了。')
  if (base.fruit && !target.fruit && guest === '一中小周')
    return decline('taste', '我同桌说了，得有西瓜。')
  const sugar = target.layered
    ? 2
    : target.foam || target.blended
      ? 1
      : target.milk
        ? request.sugar
        : 0
  return {
    ...(discount && { discount }),
    ...(target.price > budget && {
      original: {
        drink: from,
        ice: request.ice,
        sugar: request.sugar,
        extraPearls: !!request.extraPearls,
      },
    }),
    drink: to,
    ice: request.ice,
    sugar,
    extraPearls,
    from,
    budget,
  }
}
export function declinedNote(s) {
  const reply = s.ledger.declined
  return reply && s.time < reply.at + 12 ? reply.text : ''
}
export function recommendationNote(choice) {
  const { from, budget, extraPearls } = choice
  const original = recipe({ drink: from, extraPearls })
  const target = recipe(choice)
  if (choice.discount)
    return (
      original.name +
      '没了？那就' +
      target.name +
      '，说好' +
      (target.price - choice.discount) / 100 +
      '块啊。'
    )
  return (
    original.name +
    '没了？那换' +
    target.name +
    '吧，别超' +
    budget / 100 +
    '块。'
  )
}
