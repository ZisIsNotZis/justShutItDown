import { unpackHint } from './unpack.js'
import { openingBookings } from './orders.js'
import { proposal, officeTake } from './office.js'
import { menuBlock } from './daily-limit.js'
import { menu, recipe } from './drinks.js'
import { blackStage } from './black-pot-state.js'
import { bitter } from './brew.js'
import { teaExpired, fruitExpired } from './freshness.js'

const redMenu = Object.keys(menu).filter((key) => menu[key].black)

// Match the seats reserved by morning(). Don't inspect future walk-ins.
export function firstBatch(s) {
  const office = officeTake(s)
  const bookings = openingBookings(s, office ? 1 : 0)
  const fruit =
    !!office ||
    bookings.some(({ flavours }) => flavours.some((l) => recipe(l)?.fruit))
  // The office fruit order never needs syrup. Only send the owner
  // across the aisle for a fitting the first booking actually uses.
  const sugar =
    !office && !!bookings[0]?.flavours.some((line) => line.sugar > 0)
  return { office, fruit, sugar, first: bookings[0]?.guest }
}
export function doorHint(s) {
  const { office, first } = firstBatch(s)
  if (office === 1) return '右边绿屏开门。第一杯先做小叶的西瓜茉莉'
  if (office && proposal(s).catering) return '送餐组全去冰 · 右边绿屏开门，交 ' + office + ' 杯'
  if (office) return '点右边绿屏开门 · 小叶这单接 ' + office + ' 杯'
  if (first) return '点右边绿屏开门 · 先看' + first + '的预订签'
  return '点右边绿屏开门 · 等散客，按 Tab 查单'
}
export function openingNote(s) {
  const water = !s.boiler.on
    ? '待烧水'
    : s.boiler.hold
      ? '停补水'
      : s.boiler.litres
        ? '热水' + s.boiler.litres + 'L'
        : '烧水中'
  const tea = s.brew
    ? '浸泡中'
    : s.steepedAt != null
      ? bitter(s)
        ? '茶已苦'
        : '快提篮'
      : s.tea
        ? teaExpired(s)
          ? '茶到期'
          : '茶已好'
        : '待泡茶'
  const block = menuBlock(s)
  const fruit = fruitExpired(s)
    ? '瓜到期'
    : s.melon
      ? '瓜已切'
      : block
        ? '未上架'
        : firstBatch(s).fruit
          ? '待切瓜'
          : '瓜按单切'
  if (s.blackPot || redMenu.some((key) => !s.book.off?.[key])) {
    const { office } = firstBatch(s)
    const flavours = openingBookings(s, office ? 1 : 0).flatMap(
      (b) => b.flavours,
    )
    const red = flavours.some((l) => recipe(l)?.black)
    if (red || s.blackPot) {
      const both = office || flavours.some((l) => !recipe(l)?.black)
      const main = both ? ['茉莉' + tea] : []
      return [
        water,
        ...main,
        blackStage(s) === '空壶' ? '待泡红茶' : '红壶' + blackStage(s),
        fruit,
      ].join(' · ')
    }
  }
  return [water, tea, fruit].join(' · ')
}

// Advice only. Both clients see their own hands first. Follow the load
// already in transit, even if the players chose the opposite stations.
export function openingLane(s, seat) {
  if (
    seat == null ||
    !s.partner ||
    s.phase !== 'prep' ||
    s.staff ||
    s.prepper ||
    s.open ||
    s.moving ||
    s.loader?.packet ||
    teaExpired(s) ||
    fruitExpired(s) ||
    !firstBatch(s).office
  )
    return
  const tea = ['茶盒', '茶包']
  const fruit = ['瓜箱', '托箱', '整瓜']
  const load = (hands) => {
    const items = hands.filter(Boolean)
    if (!items.length) return
    if (items.every((c) => tea.includes(c.tool))) return '泡茶'
    if (items.every((c) => fruit.includes(c.tool))) return '备瓜'
    return '其他'
  }
  const mine = load(s.hands)
  const peer = load(s.partner.hands)
  if (mine === '其他' || peer === '其他' || (mine && mine === peer)) return
  if (mine) return mine
  if (peer) return peer === '备瓜' ? '泡茶' : '备瓜'
  // Keep the first-day unpacking route. Later mornings start on the same
  // sides of the counter as the continuous service relay.
  const teaSeat = s.day === 1 ? 0 : 1
  return seat === teaSeat ? '泡茶' : '备瓜'
}

// The register can repeat the opening slip and the same checks as H.
// Don't reveal future walk-ins or totals reserved for the prep terminal.
export function openingPanel(s) {
  const {office,first} = firstBatch(s)
  const guest = office
    ? '小叶 · 西瓜茉莉 × ' + office + (proposal(s).catering ? ' · 全去冰' : '')
    : first ? first + ' · 开门后按 Tab 核对杯签' : '没有开门预订 · 先看今日上架'
  const next = unpackHint(s,'烧水机') || openingNote(s)
  return [guest, next, 'H 跟单带路    K 查操作    开门后开始计单']
}
