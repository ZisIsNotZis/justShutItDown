import { redSummary } from './red-route.js'
import { ticketPrice } from './ticket-value.js'
import { recordDeadline } from './deadline-readings.js'
import { tableEvent, keepRegular, finishTable } from './regular-table.js'
import { markOpening } from './opening-notes.js'
import { markSaleWalk } from './after-sale-walk.js'
import { schoolParty } from './school-party.js'
import { soldTrace } from './machine-log.js'
import { waitDeadline } from './wait-deadline.js'
import { recordReturn, resolveReturn } from './return-slips.js'
import { meltedAt } from './cup-ice.js'
import { needsSeal } from './bag-seal.js'
import { missingStraws } from './straws.js'
import { countAtFirstSlip } from './first-slip.js'
import { overDaily, reserveDaily, remainingFor } from './daily-limit.js'
import { changeover, reconcile, lostAccount } from './renewal.js'
import { markPayment } from './century.js'
import { packedContents, packedCaps } from './bag-pocket.js'
import { witness, rindAge, flyDelay, noticeDelay } from './waste.js'
import { visitorAt, asksNoIce, asksLessSyrup } from './visitors.js'
import {
  consider,
  wantsPhoto,
  recommendationNote,
  availableSuggestion,
} from './suggestions.js'
import { hostName, reunion, finishReunion, rememberTaste } from './reunion.js'
import { streetSale } from './neighborhood.js'
import {
  timedReceipt,
  recordDelivery,
  counterCapacity,
  divert,
  walkAway,
  admitSide,
} from './intake.js'
import { rate, impact, lateMessage } from './reputation.js'
import { applyAdvance } from './cash.js'
import {
  orderPlan,
  officeTake,
  retryFrom,
  officeName,
  officeItems,
  patience,
  followUp,
  visitOutcome,
} from './office.js'
import { schedule, bulk, capacity } from './pickup.js'
import { arrival, leaveWithTea, receivedItem, clearRunners, sendRunner } from './guests.js'
import { traffic, nextArrival } from './traffic.js'
import { cupExpired } from './freshness.js'
import {
  description,
  recipe,
  adjustableSyrup,
  menu,
  errorFor,
  coldTea,
  weakInfusion,
  flatFoam,
  itemFor,
  officeSet,
} from './drinks.js'
import { post, cutoff } from './day.js'
import { enqueue, expire } from './labels.js'
// All time here is simulated service time in seconds.
const design = '隔壁设计部'
const pharmacy = '街口药房'
const locals = ['小区保安', '一中小周', '楼上会计', '跑团老秦']
// Named regulars keep their affordable preference across shifts. Walk-ins are
// distinct and intentionally never added to the persistent customer book.
// One entry per settled order, never per bag or refund. Older saves have
// no reliable order sizes beyond the review window, so start recording now.
function recordVisit(s, o, good) {
  if (
    !o.admin &&
    !locals.includes(o.guest) &&
    o.guest !== design &&
    o.guest !== pharmacy
  ) return
  const name = o.admin ? '行政小叶' : o.guest
  const history = (s.book.historyByGuest ??= {})
  const visits = (history[name] ??= [])
  visits.push({
    day: s.day,
    id: o.id,
    qty: o.qty,
    paid: o.qty - o.left,
    outcome: visitOutcome(o, good),
  })
  if (visits.length > 6) visits.shift()
}
export function guestHistory(b) {
  return Object.entries(b.historyByGuest ?? {})
    .sort((a, c) => c[1].at(-1).id - a[1].at(-1).id)
    .flatMap(([name, visits]) => {
      const last = visits.at(-1)
      const usual = b.people?.[name]
      const trail = visits
        .map(
          (v) =>
            (v.paid === v.qty ? v.qty : v.paid + '/' + v.qty) +
            '杯' +
            v.outcome,
        )
        .join(' → ')
      return [
        name +
          (usual
            ? (usual.lastDeal ? ' · 原想点 ' : ' · 常点 ') + description(usual)
            : '') +
          (usual?.lastDeal
            ? ' · 上回改点' +
              recipe(usual.lastDeal).name +
              ' ¥' +
              usual.lastDeal.paid / 100
            : '') +
          ' · 第' +
          last.day +
          '天 #' +
          last.id,
        trail,
      ]
    })
}
function latteOrder({ drink, sugar, ice, extraPearls }) {
  return { drink, sugar, ice, ...(extraPearls && { extraPearls: true }) }
}
function drumBag() {
  // Adjacent copies print together. Two 300s and two 200s empty a pot.
  return ['blackFoam', 'blackCloud'].map(drink => ({ drink, ice: true, sugar: 1 }))
}
function remember(s, o, good) {
  recordVisit(s, o, good)
  if (o.event === tableEvent) return finishTable(s, o, good)
  if (locals.includes(o.guest)) keepRegular(s, o, good)
  if (o.guest === pharmacy && good) {
    if (o.qty === 2) return '吸管一人一根。收银的小杜问下回能不能捎杯奶茶。'
    if (o.qty === 3) return '小杜把店铺发群里了。夜班的也要跟着点。'
    return o.items?.some((line) => recipe(line).hot)
      ? '冰的给小杜，热的给夜班。袋子一拆，分得明明白白。'
      : '凑齐四个人了。再来一个得开第二袋。'
  }
  if (o.event === reunion) return finishReunion(s,o,good)
  if (o.guest === design && good) {
    if (o.pickupAt != null) return '分层那两杯拍完了。能摇了吧？'
    if (!s.book.photo) {
      const pair = ['pearlSunset', 'pearlPink']
      const withPearls = pair.every((key) => s.book.off?.[key] === false)
      const fruitPair = withPearls ? pair : ['sunset', 'pink']
      s.book.photo = {
        reservedFrom: o.id,
        back: s.day + 1,
        party: [...fruitPair, 'snow', 'latte'].map((drink) => ({
          drink,
          ice: true,
          sugar: 2,
        })),
      }
      if (withPearls)
        return '明早拍海报，两杯西瓜都加珠。一杯留雪线，一杯摇匀。另两杯照旧。'
      return '明早拍海报，订两杯雪线、两杯奶茶。雪线别摇啊。'
    }
  }
  if (
    !locals.includes(o.guest) ||
    (o.suggestion && !good && !s.book.people?.[o.guest])
  )
    return
  const people = (s.book.people ??= {})
  const p = (people[o.guest] ??= {
    drink: o.drink,
    ice: o.ice,
    sugar: o.sugar,
    extraPearls: !!o.extraPearls,
    visits: 0,
    streak: 0,
  })
  // A temporary markdown can make an otherwise unaffordable cup possible.
  // Keep the original ice and sugar, even if the substitute forced a change.
  if (good && o.suggestion?.original) {
    Object.assign(p, o.suggestion.original)
    p.lastDeal = {
      drink: o.drink,
      paid: ticketPrice(o),
      budget: o.suggestion.budget,
    }
  } else if (good && p.lastDeal) {
    if (o.suggestion)
      Object.assign(p, { ...latteOrder(o), extraPearls: !!o.extraPearls })
    delete p.lastDeal
  }
  p.last = s.day
  p.visits++
  p.streak = good ? p.streak + 1 : 0
  p.back = s.day + (good ? 1 : 3)
  const renewal =
    changeover(s, o, p, good, Math.round(s.time - arrival(o))) ??
    reconcile(s, o, p, good)
  if (renewal) return renewal
  if (
    good &&
    o.guest === '一中小周' &&
    o.qty === 12 &&
    o.pickupAt != null
  ) {
    // A missed event expires. A new paid class booking earns a new invitation.
    const returning = p.sportsInvited
    p.sportsInvited = true
    p.reservedFrom = o.id
    p.event = '运动会'
    p.party = [
      { drink: 'boba', ice: true, sugar: 1 },
      { drink: 'boba', ice: true, sugar: 2, extraPearls: true },
    ]
    if (returning)
      return '班群这十二杯又齐了。明天运动会还找你，二十四杯。跑得快的还是要双份珠。'
    return '明天运动会订二十四杯。跑接力的要双份珍珠，说是跑完得嚼点东西。'
  }
  if (
    good &&
    o.guest === '跑团老秦' &&
    o.qty === 12 &&
    o.pickupAt != null &&
    ((o.items?.[0]?.drink === 'latte' && o.items[4]?.drink === 'latte') ||
      (o.items?.[0]?.drink === 'warmLatte' &&
        !s.book.off?.latte &&
        !s.book.off?.jasmine)) &&
    !p.runInvited
  ) {
    p.runInvited = true
    p.reservedFrom = o.id
    p.event = '晨跑集合'
    p.party = [
      { drink: 'latte', sugar: 0, ice: false },
      latteOrder(o.items[0]),
      o.items[0].drink === 'warmLatte'
        ? { drink: 'latte', sugar: 1, ice: true }
        : latteOrder(o.items[4]),
      { drink: 'jasmine', sugar: 0, ice: false },
    ]
    if (o.items[0].drink === 'warmLatte')
      return '明早十六杯。四个看包的要热奶茶，跑完的四个要加冰。你这柜台比起点还忙。'
    return '明早集合十六杯。新来的四个要奶茶，不另加糖。说跑一圈才把昨天那两泵跑完。'
  }
  if (good && o.event === '晨跑集合')
    return '十六杯都对。人还差三个，刚发消息说闹钟没响。'
  if (good && o.event === '运动会') {
    p.event = '校庆'
    p.reservedFrom = o.id
    p.copies = 20
    p.confirmed = false
    p.party = [
      { drink: 'jasmine', ice: false, sugar: 0 },
      { drink: 'jasmine', ice: true, sugar: 0 },
      { drink: 'latte', ice: true, sugar: 1 },
      { drink: 'boba', ice: true, sugar: 1 },
      { drink: 'boba', ice: true, sugar: 2, extraPearls: true },
    ]
    return '接力队没拿第一，抢双份倒挺快。明天校庆一百杯，接吗？Shift 点接单屏回复。'
  }
  if (good && o.event === '校庆') {
    p.event = '撤场班组'
    p.reservedFrom = o.id
    p.copies = 20
    p.confirmed = false
    p.party = [
      { drink: 'latte', ice: true, sugar: 2 },
      { drink: 'latte', ice: false, sugar: 2 },
      { drink: 'boba', ice: true, sugar: 2 },
      { drink: 'boba', ice: false, sugar: 2 },
      { drink: 'boba', ice: true, sugar: 2, extraPearls: true },
    ]
    return '一百杯，全校五个摊位都分到了。明天撤场的师傅也订一百杯，全糖。Shift 点接单屏回复。'
  }
  if (good && o.event === '撤场班组')
    return '最后一袋到了。师傅说台子都拆完了，给你留了张桌子放空瓶。'
  if (good && o.event === '隔壁录音棚') {
    if (s.book.off.blackLemon || s.book.off.hotBlackLemon)
      return '录音师把你捶柠檬那段剪成片头了。两款都卖的时候，剧组还想来。'
    p.event = '广播剧连录'
    p.reservedFrom = o.id
    p.copies = 1
    p.party = Array.from({ length: 12 }, (_, i) => latteOrder(o.items[i % 3]))
    return '片头就用你捶柠檬那声了。明天连录四集，照今天这样来四轮。十二杯，满袋先送上楼。'
  }
  if (good && o.event === '广播剧连录')
    return '收工了。片尾特别鸣谢写的是你店名，还是“音效老师”？'
  if (good && o.event === '九人接龙') {
    if (['blackMilk', 'jasmine', 'latte'].some((drink) => s.book.off?.[drink]))
      return '九个人都拿对了。下次想拼三袋，你家能做红茶鲜奶、纯茶和茉莉鲜奶吗？'
    p.reservedFrom = o.id
    p.event = '三袋分茶'
    p.party = [
      { drink: 'blackMilk', ice: false, sugar: 1 },
      { drink: 'jasmine', ice: false, sugar: 0 },
      { drink: 'latte', ice: true, sugar: 1 },
    ]
    return '九个人都拿对了。明天十二杯，红茶鲜奶、纯茶、冰茉莉鲜奶各四杯。这回按袋认亲。'
  }
  if (good && o.event === '鼓手排练') {
    if (s.book.off.blackFoam || s.book.off.blackCloud)
      return '鼓手问你哪天再卖齐这两款，他要带学生来。'
    p.reservedFrom = o.id
    p.event = '打击乐小课'
    p.copies = 2
    p.party = [...drumBag(), ...drumBag()]
    return '学生都来了。照今天的翻倍，四杯一袋，摇好就送。别等最后一杯，头一杯的泡可等不了。'
  }
  if (good && o.event === '打击乐小课')
    return '鼓手说今天没人抢拍。倒是你一停手，全班都停了。'
  if (good && o.qty === 4 && o.pickupAt != null) {
    p.reservedFrom = o.id
    if (o.guest === '跑团老秦' && o.items && o.drink === 'latte') {
      p.party = [
        latteOrder(o.items[0]),
        latteOrder(o.items[2]),
        { drink: 'jasmine', ice: false, sugar: 0 },
      ]
      return '接龙凑齐十二杯了。两种奶茶各四杯，还有四个说跑完只想喝纯茶。'
    }
    if (
      recipe(p)?.black && recipe(p)?.milk &&
      s.book.off?.blackMilk === false &&
      s.book.off?.blackPearl === false
    ) {
      p.event = '九人接龙'
      p.copies = 1
      p.party = Array.from('MPMPMPMPP', (key) => ({
        drink: key === 'M' ? 'blackMilk' : 'blackPearl',
        sugar: 1,
        ice: false,
      }))
      if (p.drink === 'blackPearl' && p.extraPearls) {
        p.party[8] = latteOrder(p)
        return '八个人报完了，我还没报。九号给我照旧做双珠。你可别把我那勺平摊了。'
      }
      return '群里报了九杯红茶鲜奶，五杯加珠。最后一个说随便，看到没珠又不随便了。明早按号拿。'
    }
    p.party = partyMenu(o.guest, p)
    return {
      小区保安: '这班交完，隔壁两栋也想订。下回十二杯。',
      一中小周: '同桌把照片发班群了。明天十二杯，分三袋！',
      楼上会计: '楼上又凑了两个科。明天十二杯，别把我这袋给出纳。',
      跑团老秦: '群里接龙了十二杯。这回我找俩人陪跑。',
    }[o.guest]
  }
  if (good && o.qty === 2 && p.streak % 3 === 0) {
    p.reservedFrom = o.id
    if (['blackFoam', 'blackCloud'].includes(p.drink) &&
        !s.book.off.blackFoam && !s.book.off.blackCloud) {
      p.event = '鼓手排练'
      p.copies = 2
      p.party = drumBag()
      return '明早排练，四杯红茶。两个四拍，两个八拍。忘了，你管八拍叫加奶。'
    }
    if (recipe(p)?.black && recipe(p)?.lemon &&
        s.book.off?.blackLemon === false && s.book.off?.hotBlackLemon === false) {
      p.event = '隔壁录音棚'
      p.copies = 1
      p.party = [
        { drink: 'hotBlackLemon', ice: false, sugar: 0 },
        { drink: 'hotBlackLemon', ice: false, sugar: 0 },
        { drink: 'blackLemon', ice: true, sugar: 1 },
      ]
      return '明早三杯柠檬红茶。两个配音的喝热的，录音师要冰的，他说想收一下你捶柠檬的声儿。'
    }
    if (recipe(p)?.hot && !s.book.off?.jasmine) {
      p.event = '空调之争'
      p.party = [{ drink: 'jasmine', ice: true, sugar: 0 }, latteOrder(p)]
      p.copies = 2
      return '明早四杯。空调底下坐的要两杯热的，靠窗那俩要加冰。'
    }
    if (
      o.guest === '小区保安' &&
      p.drink === 'pearlVelvet' &&
      p.extraPearls &&
      s.blender &&
      s.book.off?.pearlCloud === false &&
      s.book.off?.pearlVelvet === false
    ) {
      p.event = '夜班拼单'
      p.copies = 1
      const velvet = { ...latteOrder(p), extraPearls: true }
      const cloud = { drink: 'pearlCloud', ice: true, sugar: 1 }
      p.party = [velvet, cloud, { ...velvet }, { ...cloud }]
      return '明早下夜班，两个岗亭各捎一套。绵瓜双份珠，云顶一勺就够。别给俩岗亭都装成我的。'
    }
    if (o.guest === '跑团老秦' && o.items && o.drink === 'latte') {
      p.party = o.items.map(latteOrder)
      p.copies = 2
      return '跑友又拉来俩。明天四杯，这两种各来两杯，谁跑得慢谁拎。'
    }
    return {
      小区保安: '夜班那俩也要。下回四杯，我交班来拿。',
      一中小周: '同桌又问了两个人。下回四杯，照旧！',
      楼上会计: '下回四杯。我们科正好一袋装完。',
      跑团老秦: '下回四杯。跑得最慢的负责拎，我来。',
    }[o.guest]
  }
}
// Repeat business follows the last successful handoff. The two original
// customers still want plain tea. Extra colleagues join only when listed.
function pharmacyOrder(s) {
  const b = s.book
  const last = b.historyByGuest?.[pharmacy]?.at(-1)
  const returning = last && !last.outcome && last.paid === last.qty
  const items = [
    { drink: 'jasmine', sugar: 0, ice: false },
    { drink: 'jasmine', sugar: 0, ice: false },
  ]
  if (returning && !b.off?.latte && remainingFor(b, 'latte') !== 0) {
    items.push({ drink: 'latte', sugar: 1, ice: true })
    if (last.qty >= 3) {
      const hot = ['warm', 'warmLatte'].find(
        (k) => b.off?.[k] === false && remainingFor(b, k) !== 0 && (!menu[k].milk || b.milkLimit !== 1),
      )
      if (hot || (b.remaining?.jasmine ?? Infinity) >= 3)
        items.push({ drink: hot ?? 'jasmine', sugar: 0, ice: !hot })
    }
  }
  const qty = items.length
  const mixed = qty > 2
  const order = issue(
    s,
    pharmacy,
    qty,
    false,
    155 + (qty - 2) * 32,
    false,
    mixed ? null : 'jasmine',
    0,
    mixed ? items : null,
    s.time + 42,
  )
  if (!order || !mixed) return
  order.note = qty === 3
    ? '半糖加冰那杯给收银的小杜。三支吸管，别落下她的。'
    : items[3].ice
      ? '夜班也拼一杯。两杯纯茶去冰，第三杯奶茶和第四杯纯茶加冰。'
      : '小杜的奶茶加冰，夜班的四号要热的。别把杯签挡住了。'
}
function deliveryVisit(b, visitor) {
  return visitor.rider && !b.queue.some((o) => o.riderAt != null)
}
function designVisit(b, visitor) {
  return (
    visitor.design &&
    !b.photo &&
    !b.queue.some((o) => o.guest === design) &&
    b.waiting?.guest !== design
  )
}
// Resolve only the face. The sale, menu choice and admission are evaluated
// at the door, even if the counter fills up during the approach.
export const walkInLead = 3.4
export function approachingGuest(s) {
  const b = s.book
  if (
    s.phase !== 'service' ||
    !b.accepting ||
    b.next >= cutoff ||
    b.next <= s.time ||
    b.next - s.time > walkInLead
  )
    return
  const visitor = visitorAt({ ...s, time: b.next }, b.locals)
  if (deliveryVisit(b, visitor)) return
  return {
    start: b.next,
    guest: designVisit(b, visitor) ? design : localIdentity(s, visitor).guest,
  }
}
function regularQty(p) {
  return p?.streak >= 2 ? 2 : 1
}
function returnAvailable(s, name) {
  const p = s.book.people[name]
  if (s.ledger.passed?.[name]) return false
  if (s.book.off?.[p.drink])
    return p.lastDeal && !!availableSuggestion(s, p.drink)
  return (remainingFor(s.book, p.drink, p.extraPearls) ?? Infinity) >= regularQty(p)
}
function localIdentity(s, { person, passing }) {
  const b = s.book
  const available = (name) =>
    b.waiting?.guest !== name && !b.queue.some((o) => o.guest === name)
  const repeat = locals
    .filter(
      (name) =>
        available(name) &&
        b.people?.[name]?.back <= s.day &&
        !b.people[name].reservedFrom &&
        returnAvailable(s, name),
    )
    .sort(
      (a, c) =>
        b.people[a].back - b.people[c].back ||
        b.people[c].streak - b.people[a].streak,
    )[0]
  const candidate = locals[person]
  const name =
    repeat ??
    (!b.people?.[candidate] &&
    !s.ledger.passed?.[candidate] &&
    available(candidate)
      ? candidate
      : null)
  const p = b.people?.[name]
  const guest =
    name ??
    ['赶车的', '逛街的', '附近住户', '路过的'][passing] + '·' + (b.serial + 1)
  return { name, guest, p }
}
function localOrder(s, visitor) {
  const { drink, ice, sugar, extraPearls } = visitor
  const { name, guest, p } = localIdentity(s, visitor)
  const b = s.book
  const askingAgain = p?.lastDeal && b.off?.[p.drink]
  // They check the sign before promising a second cup to a friend.
  const qty = askingAgain ? 1 : regularQty(p)
  const choice = askingAgain
    ? consider(s, guest, p, p.lastDeal)
    : !p && consider(s, guest, visitor)
  if (name && (askingAgain || (!p && availableSuggestion(s, drink))) && !choice)
    (s.ledger.passed ??= {})[name] = true
  // The old unseeded route keeps its identical four-cup booking.
  const pair =
    b.seed != null && name === '跑团老秦' && qty === 2 && p.drink === 'latte'
      ? [
          latteOrder(p),
          { drink: p.drink, sugar: p.sugar === 1 ? 2 : 1, ice: !p.ice },
        ]
      : null
  const order = issue(
    s,
    guest,
    qty,
    choice?.ice ?? p?.ice ?? ice,
    95 + (qty - 1) * 30,
    false,
    choice?.drink ?? p?.drink ?? drink,
    choice?.sugar ?? p?.sugar ?? sugar,
    pair,
    null,
    p ? !!p.extraPearls : (choice?.extraPearls ?? extraPearls),
    false,
    choice,
  )
  if (
    order &&
    !choice &&
    !p &&
    order.ice &&
    ['jasmine', 'latte', 'boba'].includes(order.drink) &&
    asksNoIce(s, b.locals - 1)
  )
    order.askIce = true
  else if (
    order &&
    !p &&
    !choice &&
    order.qty === 1 &&
    order.sugar > 0 &&
    adjustableSyrup(recipe(order)) &&
    asksLessSyrup(s, b.locals - 1)
  )
    order.askSugar = order.sugar - 1
  if (order && choice) return
  if (order && p?.lastDeal && !pair && qty === 1) {
    order.note = '今天有' + recipe(p).name + '了？那我还喝这个。'
    return
  }
  if (order && pair) {
    order.note = '一号我的，二号跑友的。说好了跟我点一样的，糖和冰除外。'
    return
  }
  if (order && !p && order.sugar === 0 && recipe(order).milk) {
    order.note = recipe(order).pearls
      ? '珍珠照放，糖浆别加。上回我一说不加糖，珍珠也给省了。'
      : '奶照常，糖泵就别按了。'
    return
  }
  if (!p && order?.drink === 'warmBlackMilk') {
    order.note = '红茶底，热的。办公室的空调还以为现在是八月。'
    return
  }
  if (!p && order?.drink === 'warmBlackPearl') {
    order.note = order.extraPearls
      ? '暖红茶，多一勺珠。赶早会，早饭也麻烦装里头。'
      : '热的，红茶底。珍珠照放，我自己等它凉。'
    return
  }
  if (order?.drink === 'warmBoba' && !p) {
    order.note = order.extraPearls
      ? '多来一勺珍珠，茶少点。早饭在这杯里了。'
      : '热的，带珍珠。上次光顾着暖手，地铁坐过两站。'
    return
  }
  if (order?.drink === 'warmLatte' && !p) {
    order.note = '奶茶要热的。办公室饮水机今天也只出凉水。'
    return
  }
  if (order?.drink === 'hotPearl' && !p) {
    order.note = '两勺珍珠，不加奶。上次说要双份，给我套了俩杯套。'
    return
  }
  if (order?.drink === 'hotBlackLemon' && !p) {
    order.note = '热的，不捶。昨天你捶柠檬，楼上以为我又装修。'
    return
  }
  if (order?.drink === 'blackLemon' && !p) {
    order.note = '红茶底。麻烦捶响点，我想录个上班铃。'
    return
  }
  if (order?.drink === 'warmLemon' && !p) {
    order.note = '柠檬片泡热茶就行，别锤。我在隔壁录课。'
    return
  }
  if (order?.drink === 'warm' && !p) {
    order.note = '热的啊。公司空调开到十六度，我鼠标都快握不住了。'
    return
  }
  if (order?.drink === 'pearlSlush') {
    order.note = order.extraPearls
      ? '两勺珠，三份冰。我拿吸管数过的。'
      : '冰打碎，珍珠留整颗。上回一口下去全是黑芝麻。'
    return
  }
  if (order?.drink === 'slush') {
    order.note = '冰沙做好喊我，别等我走过来变成西瓜汁。'
    return
  }
  if (order?.drink === 'pearlVelvet') {
    order.note = order.extraPearls
      ? '两勺珠子都留整的啊，上次我喝了杯芝麻糊。'
      : '瓜打细点，珍珠留整的。我牙还挺好。'
    return
  }
  if (order?.drink === 'velvet') {
    order.note = '细一点。上次喝完一杯，瓜还在杯里。'
    return
  }
  if (order?.drink === 'pink') {
    order.note = '瓜捣碎点儿，别让我拿吸管当筷子使。'
    return
  }
  if (recipe(order)?.foam) {
    order.note = '泡沫厚点，我就爱喝头一口。'
    return
  }
  if (
    order &&
    s.book.seed != null &&
    recipe(order).layered &&
    !wantsPhoto(guest, visitor)
  ) {
    order.note = '先别摇。我想从底下喝一口，再尝尝上面的茶。'
    return
  }
  if (order?.drink === 'pearlSunset' || order?.drink === 'pearlPink') {
    order.note =
      order.drink === 'pearlSunset'
        ? '茶浮上头，珠子留底下。我拍完再搅。'
        : '瓜给我锤碎，珍珠就不用了，我自己嚼。'
    return
  }
  if (order?.drink === 'sunset') {
    order.note = '上面是茶，下面是瓜。我拍完自己摇。'
    return
  }
  if (order?.drink === 'pearlSnow') {
    order.note = order.extraPearls
      ? '珍珠给我铺两层。杯子别摇，我拍完自己摇。'
      : '底下黑的，中间白的，上面茶色。我要拍三层。'
    return
  }
  if (order?.drink === 'snow') {
    order.note = '我先拍个照，千万别摇。'
    return
  }
  if (p && order)
    order.note =
      p.streak >= 2
        ? ({ 一中小周: '帮同桌也带一杯', 跑团老秦: '帮跑友也带一杯' }[name] ??
          '帮同事也带一杯')
        : p.streak
          ? '还按上次的来'
          : '这回别让我白等了'
}
export function customerBook() {
  return {
    serial: 0,
    trust: 0,
    visits: 0,
    contracts: 0,
    reviews: [],
    queue: [],
    accepting: true,
    next: 0,
    locals: 0,
  }
}
function unlisted(book, order) {
  return order.items
    ? order.items.some((item) => book.off?.[item.drink])
    : book.off?.[order.drink]
}
function issue(
  s,
  guest,
  qty,
  ice,
  patience,
  admin = false,
  drink = 'melon',
  sugar = 0,
  items = null,
  riderAt = null,
  extraPearls = false,
  promised = false,
  choice,
  groupRed = false,
) {
  const b = s.book
  b.next = nextArrival(s)
  if (unlisted(b, { items, drink })) {
    s.ledger.unlisted = (s.ledger.unlisted ?? 0) + qty
    return
  }
  if (!admin && !promised && overDaily(s, { items, drink, qty, extraPearls })) return
  if (!admin && !promised && divert(s, qty, s.time + patience)) {
    return
  }
  const candidate = {
    ...(groupRed && { groupRed: true }),
    riderAt,
    ...(riderAt != null && {
      straws: qty,
      sealRequired: true,
      note: '一人一支吸管，上次我俩石头剪刀布，输的揭盖喝。',
    }),
    ...(extraPearls && { extraPearls }),
    guest,
    drink,
    sugar,
    items,
    qty,
    left: qty,
    ice,
    admin,
    start: s.time,
    due: s.time + patience,
    rejected: false,
  }
  if (choice) {
    candidate.suggestion = {
      from: choice.from,
      budget: choice.budget,
      ...(choice.discount && { discount: choice.discount }),
      ...(choice.original && { original: choice.original }),
    }
    candidate.note = recommendationNote(choice)
  }
  if (!admin && !promised && b.queue.length >= counterCapacity) {
    if (riderAt != null || b.waiting) {
      walkAway(s, qty)
      return
    }
    candidate.leaveAt = Math.min(cutoff, s.time + 18)
    b.waiting = candidate
    return candidate
  }
  return admit(s, candidate, promised)
}
function admit(s, issued, promised = false) {
  const b = s.book
  if (issued.suggestion)
    s.ledger.suggestions[issued.suggestion.from + '>' + issued.drink].ordered++
  if (!promised) admitSide(s, issued)
  if (issued.qty === 1 && !issued.items && b.remaining?.[issued.drink] > 0 &&
      ['blackMilk', 'blackPearl'].includes(issued.drink)) issued.heldTeaLimit = true
  reserveDaily(b, issued)
  if (issued.qty > 1) issued.salesAtEntry = s.served
  issued.id = ++b.serial
  b.queue.push(issued)
  enqueue(s, issued)
  b.queue.sort((a, b) => a.due - b.due || a.id - b.id)
  const counts = (s.ledger.arrivals ??= {})
  const period = traffic(s.day, s.time).name
  counts[period] = (counts[period] ?? 0) + 1
  return issued
}
// A walk-in has not been promised a drink yet. Keep the original clock
// and recipe, but allocate a ticket only once the counter can take the order.
function checkWaiting(s) {
  const b = s.book,
    w = b.waiting
  if (!w) return
  if (!b.accepting || s.time >= w.leaveAt) {
    walkAway(s, w.qty)
  } else if (b.queue.length >= counterCapacity) return
  else if (unlisted(b, w)) s.ledger.unlisted = (s.ledger.unlisted ?? 0) + w.qty
  else if (!overDaily(s, w) && !divert(s, w.qty, w.due, w.start)) {
    delete w.leaveAt
    admit(s, w)
    s.ledger.fromTail = (s.ledger.fromTail ?? 0) + 1
  }
  delete b.waiting
}
// Keep the promised flavours even if the shop changes its listings overnight.
function partyMenu(guest, p) {
  const { drink, ice, sugar, extraPearls } = p
  const preferences = {
    小区保安: ['jasmine', 'latte', 'melon'],
    一中小周: ['boba', 'snow', 'melon'],
    楼上会计: ['latte', 'boba', 'jasmine'],
    跑团老秦: ['jasmine', 'melon', 'latte'],
  }
  const extras = preferences[guest].filter((key) => key !== drink).slice(0, 2)
  return [
    { drink, ice, sugar, extraPearls: !!extraPearls },
    ...extras.map((key) => ({
      drink: key,
      ice: key !== 'jasmine',
      sugar: key === 'snow' ? 2 : recipe({ drink: key }).milk ? 1 : 0,
    })),
  ]
}
export function festival(s) {
  const p = s.book.people?.一中小周
  if (
    schoolParty(p) &&
    p.reservedFrom &&
    (s.day < p.back ||
      (s.day === p.back && s.phase === 'prep' && s.time < cutoff))
  )
    return p
}
export function confirmFestival(s, accept) {
  const p = festival(s)
  if (!p) return '校庆询单已结束'
  p.confirmed = accept
  if (p.event === '撤场班组')
    return accept ? '撤场接百杯 · 鲜奶茶和珍珠鲜奶茶要上架，备两百泵糖' : '撤场暂不接 · 开门前还能改'
  return accept
    ? '校庆接一百杯 · 开门前上架纯茶、鲜奶茶和珍珠鲜奶茶'
    : '校庆暂不接 · 开门前还能改'
}
export function reservations(s) {
  return [...locals, design, hostName].flatMap((guest) => {
    const p = guest === hostName ? s.book.host : guest === design ? s.book.photo : s.book.people?.[guest]
    if (!p?.reservedFrom) return []
    const flavours = p.party ?? [p]
    return [
      {
        guest,
        p,
        flavours,
        copies:
          p.copies ?? (p.event === '运动会' ? 12 : guest === design ? 1 : 4),
        off: flavours.some((line) => s.book.off?.[line.drink]),
      },
    ]
  })
}
function clearBooking(p) {
  delete p.confirmed
  delete p.event
  delete p.groupRed
  delete p.copies
  delete p.party
  delete p.reservedFrom
  delete p.shiftWait
}
export function closeReservations(s) {
  delete s.book.host
  for (const { p } of reservations(s)) {
    if (p.event && p.back <= s.day) clearBooking(p)
  }
}
export function openingBookings(s, occupied, day = s.day) {
  return reservations(s)
    .filter(
      ({ p, off }) =>
        p.confirmed !== false &&
        !off &&
        p.back <= day &&
        (!p.event || p.back === day),
    )
    .slice(0, Math.max(0, counterCapacity - occupied))
}
export function hostOverflow(s) {
  const host = s.book.host
  return host && s.phase === 'prep' &&
    !host.party.some(l => s.book.off?.[l.drink]) &&
    !openingBookings(s, officeTake(s) ? 1 : 0).some(({p})=>p===host)
}
export function openingSchedule(s, occupied, day = s.day) {
  return openingBookings(s, occupied, day).map((entry, index) => {
    const { p, flavours, copies } = entry
    const qty = p.party ? flavours.length * copies : 4
    // Flexible neighbourhood group chats can choose the later pickup round.
    // School events, shifts and individual bookings keep their original time.
    const regular = 60 + 30 * index
    const later = index && locals.includes(entry.guest) && !p.event && p.party && qty >= 12
      ? regular + index * 90 : regular
    const wait = s.book.staggerDay === day ? later : regular
    const due = wait +
        (schoolParty(p)
          ? 2800
          : p.event === tableEvent ? 105 * (qty / 4)
          : p.event === '运动会'
            ? 660
            : p.event === '晨跑集合' || p.event === '广播剧连录'
              ? 450
              : copies === 1
                ? 210
                : qty > 4
                  ? 330
                  : 125)
    return { ...entry, qty, wait, due, regular, later }
  })
}
function openReservations(s) {
  for (const { guest, p, flavours, copies, qty, wait, due, regular, later } of openingSchedule(
    s, s.book.queue.length,
  )) {
    const items = p.party
      ? flavours.flatMap((line) =>
          Array.from({ length: copies }, () => ({ ...line })),
        )
      : null
    const o = issue(
      s,
      guest,
      qty,
      flavours[0].ice,
      due,
      false,
      p.drink ?? null,
      p.sugar ?? 0,
      items,
      null,
      p.extraPearls,
      true,
      undefined,
      p.groupRed,
    )
    o.pickupAt = s.time + wait
    if (p.event) o.event = p.event
    if (o.event === '交班' && p.shiftWait != null) o.previousWait = p.shiftWait
    o.note =
      '上次 #' +
      p.reservedFrom +
      (o.event === '交班'
        ? ' 交班。前四杯给下夜班的，后四杯给白班。凑齐一袋先拿。'
        : o.event === '校庆'
          ? ' 运动会带来的校庆单。五摊各二十杯，最后一摊全糖双份珠，四杯一袋。'
          : o.event === '运动会'
            ? ' 班群接龙带来的运动会单。前十二杯半糖，后十二杯全糖双份珍珠，满袋先取。'
            : o.event === '晨跑集合'
              ? ' 晨跑集合。前四杯奶茶不另加糖，后面照旧。每种四杯，满袋先取。'
              : o.event === '对账日'
                ? ' 对账日，三个科各四杯，照上次的单。'
                : guest === design
                  ? ' 那单喝着不错。奇数杯留分层，偶数杯摇匀。'
                  : copies === 2
                    ? ' 两种口味各两杯。前两杯照我的，后两杯照跑友的。'
                    : items
                      ? ' 那四杯带来的接龙，满袋先取。'
                      : ' 带了两杯，这回要四杯。整袋可放甲乙位')
    if (o.event === '撤场班组')
      o.note = '上次 #' + p.reservedFrom + ' 校庆介绍的撤场单。五队各二十杯，全糖。空瓶先归架，趁还有糖叫加急。'
    if (o.event === '晨跑集合' && items?.[4]?.drink === 'warmLatte')
      o.note =
        '上次 #' +
        p.reservedFrom +
        ' 晨跑集合。每种四杯，不另加糖鲜奶茶、暖奶茶、半糖加冰鲜奶茶、去冰纯茶。'
    if (o.event === '空调之争')
      o.note =
        '上次 #' +
        p.reservedFrom +
        ' · 头两杯加冰，后两杯热的。空调遥控器还没找着。'
    if (o.event === '鼓手排练' || o.event === '打击乐小课')
      o.note = '上次 #' + p.reservedFrom + ' ' + o.event +
        '。每袋两杯冰摇红茶、两杯红茶云顶，刚好一壶。满袋先拿，别让泡消了。'
    if (o.event === '广播剧连录')
      o.note = '上次 #' + p.reservedFrom + ' 录音棚续单。每轮两热一冰，共四轮。三杯用一壶，四杯装一袋，别按袋泡。'
    if (o.event === '隔壁录音棚')
      o.note = '上次 #' + p.reservedFrom + ' 介绍的录音棚。头两杯暖浸，最后一杯暴锤。捶之前喊一声，给我按录音的时间。'
    if (o.event === '三袋分茶')
      o.note = '上次 #' + p.reservedFrom + ' 九人接龙又来了三位。红茶鲜奶、茉莉纯茶、冰茉莉鲜奶各四杯，满袋先拿。'
    if (o.event === '九人接龙')
      o.note = '上次 #' + p.reservedFrom + ' 带来的九人接龙。' + redSummary(items) + '。' +
        (o.groupRed ? '先印不加珠的四杯，按原杯号认领。' : '照接龙顺序出签。')
    if (o.event === '夜班拼单')
      o.note =
        '上次 #' +
        p.reservedFrom +
        ' · 两个岗亭各一套。单号杯双份珍珠绵瓜，双号杯单份珍珠云顶。'
    if (o.event === tableEvent) {
      o.guests = p.guests
      o.note =
        '梁叔攒的局。' +
        p.guests
          .map(
            ({ guest }, i) =>
              guest + '看' + (4 * i + 1) + '至' + (4 * i + 4) + '号',
          )
          .join('，') +
        '。四杯先取。'
      delete s.book.host
    } else if (guest === hostName) {
      const [a, b] = s.calls.plaque.bags
      o.note =
        '梁叔请街坊。前四杯照第' +
        a.day +
        '天的票，后四杯照第' +
        b.day +
        '天的票。满袋先拿，别给我上酒。'
      delete s.book.host
    }
    if (later > regular) o.flexSeconds = later - regular
    if (wait > regular) {
      o.note += ' 已约错峰，开门后第 ' + wait + ' 秒来取。'
      o.stagger = wait - regular
    }
    if (guest === design) delete s.book.photo
    clearBooking(p)
  }
}
export function morning(s) {
  const b = s.book
  s.phase = 'service'
  s.ledger.opened = s.time
  markOpening(s, 'open')
  delete b.deliveries
  recordDelivery(s, 0)
  b.accepting = true
  const plan = orderPlan(s)
  const retry = retryFrom(s, plan)
  if (plan.take) {
    const o = issue(
      s,
      officeName(plan.qty, plan.catering),
      plan.take,
      !plan.catering,
      patience(plan.take, plan.catering),
      true,
      'melon',
      0,
      officeItems(plan),
    )
    if (o && retry) o.retry = retry
    if (o && plan.qty > 1) {
      o.requested = plan.qty
      if (plan.hallFrom) o.hallFrom = plan.hallFrom
      if (plan.catering) o.catering = true
      if (o.items) o.noIce = plan.noIce
      o.note =
        (plan.from ? '上次 #' + plan.from + ' · ' : '') +
        (plan.take < plan.qty
          ? '分给你 ' + plan.take + ' 杯，其余另订'
          : '满四杯先取一袋')
      if (o.catering) o.note += ' · 随盒饭配送，全去冰'
      if (o.noIce)
        o.note +=
          ' · #' +
          b.department.from +
          ' 那位同事要去冰，留在 ' +
          o.noIce +
          ' 号'
    }
  } else b.next = nextArrival(s)
  openReservations(s)
  delete b.staggerDay
  for (const booking of reservations(s)) lostAccount(s, booking)
  const host = s.book.host
  if (host) {
    const missing = new Set(
      host.party
        .filter((l) => s.book.off?.[l.drink])
        .map((l) => recipe(l).name),
    )
    s.ledger.hostMissed =
      host.event +
      '没接到 · ' +
      (missing.size ? '开门时下架了' + [...missing].join('、') : '开门预订已满')
    delete s.book.host
  }
}
function complaint(c, line, error) {
  const r = recipe(line)
  if (error === '糖量不对' && r.milk && line.sugar === 0)
    return '我这杯说好不另加糖的，麻烦重做。'
  if (error === '糖量不对')
    return (c.sugar || 0) > (line.sugar || 0)
      ? '太甜了，帮我按签上的糖量重做。'
      : '这杯没尝出我点的甜度。'
  if (error === '茶量不对')
    return c.tea < r.tea ? '茶是不是少给了？' : '茶加多了，味儿不对。'
  if (error === '鲜奶量不对')
    return (c.milk || 0) < r.milk ? '奶味儿太淡了。' : '奶放多了，茶味都没了。'
  if (error === '珍珠分量不对')
    return (c.pearls || 0) < r.pearls
      ? '我点的珍珠呢？'
      : '珍珠给多了，吸半天都是料。'
  return error
}
function rejectCup(s, o, c, line, error) {
  const n = c.label.n
  const pending = (o.remakes ??= {})
  const first = pending[n]?.at ?? s.time
  const reason = complaint(c, line, error)
  const name = description(line)
  recordReturn(s, o, n, name, reason)
  pending[n] = { at: first, name, reason }
  if (o.admin) o.firstReturn ??= { n, reason }
  if (!o.rejected) s.ledger.errors++
  review(s, o, '退杯', o.rejected ? 0 : -1, reason, { n, name })
  o.rejected = true
}
function finishRemake(s, o, n, cancelled = false) {
  const entry = o.remakes?.[n]
  if (!entry) return
  const seconds = Math.round(s.time - entry.at)
  resolveReturn(s, o, n, seconds, cancelled)
  for (const v of s.book.reviews) {
    if (v.id === o.id && v.n === n && v.outcome == null)
      v.outcome = cancelled ? '超时未补' : '已补交 · 多等 ' + seconds + ' 秒'
  }
  if (!cancelled) s.ledger.remade = (s.ledger.remade ?? 0) + 1
  delete o.remakes[n]
}
export function pendingRemakes(book) {
  return book.queue.flatMap((o) =>
    Object.entries(o.remakes ?? {}).map(
      ([n, r]) => '待补 #' + o.id + '-' + n + ' ' + r.name + ' · ' + r.reason,
    ),
  )
}
export function reviewText(v) {
  return (
    '第' +
    v.day +
    '天 #' +
    v.id +
    (v.n ? '-' + v.n + ' ' + v.name : '') +
    ' ' +
    v.guest +
    ' · 等了' +
    v.wait +
    '秒' +
    (v.kind ? ' · ' + impact(v) : '') +
    '\n' +
    v.reason +
    (v.outcome ? '　' + v.outcome : '')
  )
}
function review(s, o, kind, score, reason, detail) {
  const b = s.book

  b.reviews.unshift({
    ...rate(s, kind, score),
    day: s.day,
    id: o.id,
    guest: o.guest,
    wait: Math.round(s.time - arrival(o)),
    reason,
    ...detail,
  })
  b.reviews.length = Math.min(20, b.reviews.length)
}
// Once a guest has seen the flies, taking out the trash helps the next guest.
function observeCounter(s) {
  if (rindAge(s) < flyDelay + noticeDelay) return
  for (const o of s.book.queue) {
    if (o.riderAt == null && s.time - arrival(o) >= noticeDelay) witness(s, o)
  }
}
// A missing deadline gives Math.min NaN and the event loop can never advance.
export function checkOrderTimes(book) {
  const valid = (o) => Number.isFinite(o?.due)
  if (!Array.isArray(book.queue) || !book.queue.every(valid) ||
      (book.waiting && (!valid(book.waiting) || !Number.isFinite(book.waiting.leaveAt))))
    throw Error('订单时间缺失，无法恢复班次')
}
export function demand(s, dt = 0) {
  const b = s.book
  const end = s.time + dt
  // Jump between arrivals/departures, even during long simulation steps.
  for (;;) {
    const { at, key, order } = schedule(s)[0] ?? { at: Infinity }
    const next = Math.min(
      at,
      b.accepting && b.next < cutoff ? b.next : Infinity,
      b.waiting?.leaveAt ?? Infinity,
      ...b.queue.map((o) => o.due),
    )
    if (next > end) break
    if (!Number.isFinite(next)) throw Error('订单事件时间无效')
    s.time = Math.max(s.time, next)
    observeCounter(s)
    for (let i = b.queue.length - 1; i >= 0; i--) {
      const o = b.queue[i]
      if (s.time >= o.due) {
        recordDeadline(s,o)
        b.queue.splice(i, 1)
        applyAdvance(s, o, true)
        if (o.admin && o.qty > 1) {
          const payment = s.ledger.advance
          s.ledger.cancelledGroup = {
            id: o.id,
            name: o.guest,
            paid: o.qty - o.left,
            missed: o.left,
            refund: payment?.id === o.id ? payment.refunded : 0,
            discarded: 0,
            peeled: 0,
          }
        }
        remember(s, o, false)
        followUp(s, o, false)
        s.ledger.missed += o.left
        const kind = o.pickupAt != null ? '预订' : o.admin ? '公司团单' : '散单'
        const late = (s.ledger.lateByKind ??= {})
        late[kind] = (late[kind] ?? 0) + o.left
        const side = s.ledger.pacing?.[o.paceAtEntry]
        if (side) side.cancelled += o.left
        const timed = timedReceipt(s, o)
        if (timed) timed.cancelled += o.left
        for (const n of Object.keys(o.remakes ?? {}))
          finishRemake(s, o, Number(n), true)
        expire(s, o.id)
        const last = o.left === 1 && o.items
          ? o.items.findIndex((line, i) => !line.done && itemFor(o, i + 1))
          : -1
        const ownCup = o.event === '九人接龙' && last === 8 && o.items[last].extraPearls
        review(s, o, '取消', -2,
          ownCup ? '我替八个人下的单，怎么就我没喝上？九号退了吧。' :
          (o.stagger ? '我都晚来 ' + o.stagger + ' 秒了，剩下 ' : '等不及了，剩下 ') +
          o.left + ' 杯不要了',
          last >= 0 ? { n: last + 1, name: recipe(o.items[last]).name } : undefined,
        )
      }
    }
    checkWaiting(s)
    if (key && s.time >= at && b.queue.includes(order)) {
      if (bulk(order)) order.checkedAt = s.time
      const bag = s.bays[key]
      const result = deliver(s, bag, key, s.bays)
      if (s.bays[key]) bag.problem = result
    }
    if (b.accepting && s.time < cutoff && s.time >= b.next) {
      const n = b.locals++
      const visitor = visitorAt(s, n)
      if (deliveryVisit(b, visitor)) {
        pharmacyOrder(s)
        continue
      }
      if (designVisit(b, visitor)) {
        const items = officeSet()
        issue(s, design, items.length, true, 210, false, null, 0, items)
        continue
      }
      localOrder(s, visitor)
    }
  }
  s.time = end
  observeCounter(s)
  clearRunners(b, end)
  if (b.departures?.length && end - b.departures.at(-1).at >= 3)
    delete b.departures
  if (end >= cutoff) s.book.accepting = false
}
export function toggle(s) {
  const b = s.book
  b.accepting = !b.accepting
  checkWaiting(s)
  if (b.accepting) {
    demand(s)
  }
  return b.accepting ? '已恢复接单' : '已停新单，手里的单还得做'
}
export function deliver(s, held, h, source = s.hands, atWindow = false) {
  const b = s.book
  const cups = held.tool === '打包袋' ? held.cups : [held]
  if (!cups.length) return '袋里还没装茶'
  if (!b.queue.length)
    return b.accepting ? '还没人点单' : '去出餐口上方恢复接单'
  if (!cups[0].label) return '没贴签，拿杯点上方的标签机'
  const i = b.queue.findIndex((o) => o.id === cups[0].label.id)
  if (i < 0) return '这单已取消，去标签机揭签'
  const o = b.queue[i]
  if (o.pickupAt > s.time) return '预订客还没到 · 可先整袋放甲位或乙位'
  if (o.riderAt != null && source !== s.bays)
    return '骑手单 · 整袋放窗口下甲位或乙位'
  if (missingStraws(o, held)) return '骑手单还缺吸管'
  if (needsSeal(o, held)) return '先压封签再交给骑手'
  const seen = new Set()
  const lines = []
  // Validate the whole handoff before changing any cup, balance or order.
  for (const c of cups) {
    if (!c.lid) return '先盖好盖子'
    const l = c.label
    if (!l || l.void || l.id !== o.id) return '检查杯签，订单不符或已取消'
    if (cupExpired(s, c) || c.tainted || c.stale)
      return '第 ' + l.n + ' 杯得回收'
    const line = itemFor(o, l.n)
    if (!line || line.done || seen.has(l.n) || cups.length > o.left)
      return '这张签已交过，核对杯序'
    seen.add(l.n)
    const error = errorFor(c, line, s.time)
    if (error) {
      if (error === flatFoam || error === coldTea || error === weakInfusion) {
        if (source === s.bays)
          held.rework = {
            number: l.n,
            kind: error === flatFoam ? 'foam' : 'heat',
          }
        return '第 ' + l.n + ' 杯 · ' + error
      }
      rejectCup(s, o, c, line, error)
      // Only the disputed cup crosses the counter. The other cups stay on our side.
      c.tainted = '退杯'
      o.rejected = true
      return (
        (cups.length > 1 ? '第 ' + l.n + ' 杯 · ' : '') +
        o.guest +
        '退杯：' +
        error +
        (/[。？！]$/.test(error) ? ' 请回收' : '，请回收')
      )
    }
    lines.push(line)
  }
  if (bulk(o)) {
    const handoff = {
      at: s.time,
      via: source === s.bays ? h : held.tool === '打包袋' ? '手递袋' : '手递杯',
      numbers: [...seen],
    }
    ;(o.handoffs ??= []).push(handoff)
    const groups = (s.ledger.groups ??= {})
    const d = (groups[o.id] ??= { qty: o.qty, paid: o.qty - o.left, bags: 0 })
    d.paid += cups.length
    markPayment(s, o, d.paid, cups.length)
    if (held.tool === '打包袋') d.bags++
    if (o.left > cups.length) sendRunner(s, o, held, atWindow, handoff, d.paid)
    delete d.single
    delete d.firstSingle
    d.last = handoff
    if (held.tool === '打包袋') {
      d.contents = packedContents(held)
      d.caps = packedCaps(held)
    }
    if (source !== s.bays && o.left - cups.length < capacity)
      o.checkedAt = s.time
  }
  // Record only accepted cups, at each handoff. Cups already in the
  // customer's hands must not age again while the rest are being made.
  for (const [j, c] of cups.entries()) {
    if (c.milk) {
      const flow = (s.ledger.milkFlow ??= { partial: true })
      flow.sent = (flow.sent || 0) + c.milk
    }
    if (c.pearls) {
      const flow = s.ledger.pearlFlow ??= { partial: true }
      flow.sent = (flow.sent || 0) + c.pearls
    }
    soldTrace(s, c, recipe(lines[j]).tea)
    if (lines[j].ice && meltedAt(c) <= s.time) {
      o.melted ??= { n: c.label.n, name: description(lines[j]), at: s.time }
      s.ledger.meltedCups = (s.ledger.meltedCups || 0) + 1
    }
  }
  for (const n of seen) finishRemake(s, o, n)
  for (const line of lines) {
    if (o.items) line.done = true
    const { name, blended } = recipe(line)
    const discount = o.suggestion?.discount ?? 0
    const price = ticketPrice(o, line)
    if (o.event === tableEvent) line.tableCents = price
    const sales = (s.ledger.sales ??= {})
    const row = (sales[name] ??= { cups: 0, cents: 0 })
    if (o.suggestion) {
      const suggested = s.ledger.suggestions[o.suggestion.from + '>' + o.drink]
      suggested.sold++
      suggested.sales += price
      if (discount) suggested.discount = (suggested.discount ?? 0) + discount
    }
    row.cups++
    row.cents += price
    const side = s.ledger.pacing?.[o.paceAtEntry]
    const timed = timedReceipt(s, o)
    if (timed) {
      timed.sold++
      timed.cents += price
    }
    if (side) {
      side.sold++
      side.cents += price
    }
    if (blended && s.blender?.register) {
      if (recipe(line).icePortions) s.blender.register.hasSlush = true
      s.blender.register.sold++
      s.blender.register.sales += price
      s.ledger.blenderSales = (s.ledger.blenderSales ?? 0) + 1
    }
    if (!o.admin) {
      streetSale(s.ledger, line, price)
      if(o.event!==reunion) rememberTaste(s,line)
    }
    post(s, '售茶', price, applyAdvance(s, o))
    if (o.changedTea) s.ledger.swapsSold = (s.ledger.swapsSold || 0) + 1
  }
  if (!s.served && s.ledger.morningSteps && !s.ledger.legacy)
    s.ledger.firstHandoff = {
      count: cups.length,
      start: o.start,
      ...(o.pickupAt != null && { pickupAt: o.pickupAt }),
    }
  countAtFirstSlip(s, o.guest, recipe(lines[0]).name, cups.length)
  if (o.left === o.qty && cups.length < o.qty) o.firstPaidAt = s.time
  s.served += cups.length
  markSaleWalk(s)
  recordDelivery(s, cups.length)
  s.repeat += cups.length
  source[h] = null
  o.left -= cups.length
  if (o.colleague && o.left)
    o.firstCarry = { ...receivedItem(held, atWindow), at: s.time, id: o.id }
  if (o.left)
    return o.guest + ' 收到' + cups.length + '杯，还差 ' + o.left + ' 杯'
  leaveWithTea(s, o, held, source === s.bays ? h : null, atWindow)
  b.queue.splice(i, 1)
  checkWaiting(s)
  if (o.qty > 1) s.ledger.contracts = Math.max(s.ledger.contracts, o.qty)
  if (o.items && !o.admin && bulk(o)) {
    s.ledger.partyGuest = o.guest
    s.ledger.partyEvent = o.event
    s.ledger.partyQty = o.qty
    s.ledger.partyBags = s.ledger.groups[o.id].bags
  }
  const timely = s.time <= waitDeadline(o)
  const good = !o.rejected && timely && !o.sawFlies && !o.melted
  const invitation = remember(s, o, good)
  if (o.sawFlies && !o.rejected) {
    review(
      s,
      o,
      '卫生',
      -1,
      timely
        ? '茶没问题。厨余旁那几只小飞虫也在排队？'
        : '等了半天，光看小飞虫绕着厨余转了。',
    )
  } else if (o.melted && !o.rejected) {
    review(
      s,
      o,
      '化冰',
      -1,
      timely
        ? '签上写正常冰。晃了两下，一声没响。'
        : '等到冰都化了，最后喝了一杯淡茶。',
      o.melted,
    )
  } else if (good) {
    review(
      s,
      o,
      '好评',
      1,
      invitation ??
        (o.colleague
          ? '她那杯没冰，我这杯有。没拿反。'
          : o.changedSugar
            ? o.sugar
              ? '改成半糖正好，谢啦。'
              : '奶还在，糖浆没加。记性真好。'
            : o.changedTea
              ? '红茶没好，换了茉莉。说少一块，真少一块。'
            : o.amended
              ? '我都看见签打出来了，还给我改了去冰。谢谢啊！'
              : o.qty > 1
                ? '都齐了，下次还找你'
                : '挺快，茶也正好'),
    )
    if (o.admin) {
      b.visits++
      if (o.qty > 1 && !o.colleague) b.contracts++
    }
  } else if (!timely) review(s, o, '久等', -1, lateMessage(o))
  followUp(s, o, good)
  return s.repeat === 1
    ? '梁叔：这 ' +
        ticketPrice(o, lines[0]) / 100 +
        ' 块是流水。你再算算利润。'
    : '#' + o.id + ' 交齐 · 累计 ' + s.repeat + ' 杯'
}
