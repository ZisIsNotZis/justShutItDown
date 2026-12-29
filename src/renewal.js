import { recipe } from './drinks.js'
// One standing order, tied to the accountant's actual successful pickup.
// Store recipe fields only. A new order must never inherit paid cup flags.
export function reconcile(s, o, p, good) {
  if (o.guest !== '楼上会计' || o.pickupAt == null || o.qty !== 12 || !o.items)
    return
  const count = o.event === '对账日' ? (p.rounds ?? 0) : 0
  const entry = (s.ledger.accounts = { id: o.id, count })
  if (!good) {
    entry.stop = o.left
      ? '超时取消'
      : o.rejected
        ? '退杯'
        : o.sawFlies
          ? '卫生扣分'
          : o.melted
            ? '冰已化完'
            : '久等'
    delete p.rounds
    return
  }
  p.party = [0, 4, 8].map((i) => {
    const { drink, ice, sugar, extraPearls } = o.items[i]
    return { drink, ice, sugar, ...(extraPearls ? { extraPearls: true } : {}) }
  })
  p.rounds = entry.count = count + 1
  p.back = entry.next = s.day + 3
  p.reservedFrom = o.id
  p.event = '对账日'
  return count
    ? '十二杯都齐了。第' + p.back + '天还照这张单，省得我挨个催回复。'
    : '以后每三天对一次账，十二杯照旧。第' +
        p.back +
        '天开门下单，别让我再收一遍接龙。'
}
export function lostAccount(s, { p, off, flavours }) {
  if (p.event !== '对账日' || p.back !== s.day) return
  s.ledger.accounts = {
    count: p.rounds,
    stop: off
      ? '开门时下架了' +
        flavours
          .filter((l) => s.book.off?.[l.drink])
          .map((l) => recipe(l).name)
          .join('、')
      : '开门时接单已满',
  }
  delete p.rounds
}
export function accountLine(a) {
  return (
    '楼上会计 · ' +
    (a.id ? '#' + a.id + ' · ' : '') +
    '连续好评 ' +
    a.count +
    ' 单'
  )
}

// The day and night crews share one pickup. The guard keeps his usual
// personal drink. Only the signed group order repeats on his next rotation.
export function changeover(s, o, p, good, wait) {
  if (!good || o.guest !== '小区保安' || o.pickupAt == null) return
  const repeat = o.event === '交班' && o.qty === 8
  if (!repeat && (o.qty !== 12 || !o.items)) return
  const drink = repeat
    ? o.items[0].drink
    : ['pearlCloud', 'cloud'].find((key) => s.book.off?.[key] === false)
  if (!drink || s.book.off?.[drink] || s.book.off?.latte)
    return repeat
      ? '两班都拿到了。菜单换了，下回我自己来点。'
      : '隔壁两栋都说好。你家要是卖云顶和鲜奶茶，我就把交班那两袋也挪过来。'
  p.party = [drink, 'latte'].map((key) => ({ drink: key, ice: true, sugar: 1 }))
  p.back = s.day + (repeat ? 2 : 1)
  p.event = '交班'
  p.reservedFrom = o.id
  if (repeat) {
    p.shiftWait = wait
    const last = o.previousWait
    const comment =
      last == null
        ? '夜班的把泡沫喝出一圈胡子。'
        : last === wait
          ? '两回都等了' + wait + '秒。你跟我一样打卡啊？'
          : '上回等了' +
            last +
            '秒，这回' +
            wait +
            '秒。' +
            (wait < last
              ? '省下来的归夜班，多睡会儿。'
              : '白班的还以为我偷喝了。')
    return comment + '第' + p.back + '天又轮到我，两袋照旧。'
  }
  return (
    '明早交班订八杯。下夜班的四杯' +
    recipe({ drink }).name +
    '先拿，白班的四杯鲜奶茶随后。'
  )
}
