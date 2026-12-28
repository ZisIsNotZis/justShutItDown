import { arrival, line, asking, sugarCup, wantsExtra } from './guests.js'
import { rindHint } from './waste.js'
import { replacePocket, reheatPocket } from './packing.js'
import { schedule } from './pickup.js'
import { missingStraws } from './straws.js'
import { needsSeal } from './bag-seal.js'
import { stationAudio } from './station-audio.js'

// A customer asks once before the long-wait review and once before leaving.
// Recompute against the shop clock so neither a save nor a seat owns the call.
function moment(s, o) {
  const arrived = o.riderAt ?? arrival(o)
  if (s.time < arrived || s.time >= o.due) return
  const early = Math.max(arrived, arrival(o) + 0.6 * (o.due - arrival(o)))
  const last = Math.max(
    arrived,
    o.due - Math.min(10, (o.due - arrival(o)) * 0.2),
  )
  const urgent = s.time >= last
  const at = urgent ? last : early
  if (s.time < at || s.time - at >= 4 || (!urgent && last - early < 8)) return
  return { at, urgent }
}

function route(s, o, front) {
  const bags = Object.entries(s.bays).filter(
    ([, b]) => b?.cups?.[0]?.label?.id === o.id,
  )
  if (bags.length) {
    const jobs = schedule(s).filter((j) => j.order === o)
    for (const [key] of bags) {
      const pick = replacePocket(s, key, jobs)
      if (pick) return key + '查' + pick.number + '号杯'
      const cold = o.riderAt != null && reheatPocket(s, key, jobs)
      if (cold) return key + '回温' + cold.number + '号杯'
    }
    if (
      jobs.reduce((n, j) => n + s.bays[j.key].cups.length, 0) >= o.left &&
      jobs.every((j) => j.at < o.due)
    )
      return
    for (const [key, bag] of bags) {
      if (bag.problem || bag.readings?.some((r) => r.held)) return key + '查袋'
      if (o.riderAt != null) {
        const missing = missingStraws(o, bag)
        if (bag.cups.length < o.left)
          return key + '还缺' + (o.left - bag.cups.length) + '杯'
        if (missing) return key + '补' + missing + '支吸管'
        if (needsSeal(o, bag)) return key + '压封签'
        if (jobs.some((j) => j.key === key)) return key + '核单来不及了'
      }
    }
  }
  if (o.riderAt != null) return '整袋放甲乙位'
  return front ? '排头 · 窗口递' : '队后 · 走出餐口'
}

// The first witness speaks once. Never replace a deadline call, direct a
// delivery to the hatch, or ask for another bag after the liner is tied.
function sanitationCall(s) {
  const seen = s.ledger?.witness
  if (!seen || s.time < seen.at || s.time - seen.at >= 4 || !rindHint(s)) return
  const people = line(s)
  const index = people.findIndex((o) => o.id === seen.id)
  const o = people[index]
  if (
    !o?.sawFlies ||
    o.due <= s.time ||
    asking(s, o) ||
    sugarCup(s, o) ||
    wantsExtra(s, o)
  )
    return
  return {
    at: seen.at,
    id: o.id,
    index,
    who: o.guest,
    sanitation: true,
    words: o.admin ? '同事问我，果蝇也团购？' : '老板，桶边有小飞虫！',
    where: seen.source,
  }
}
export function guestCall(s) {
  // The queue is sorted by deadline, even when the street is not.
  for (const o of s.book.queue) {
    const beat = moment(s, o)
    if (!beat || asking(s, o) || sugarCup(s, o) || wantsExtra(s, o)) continue
    const people = line(s)
    const index = people.indexOf(o)
    const where = route(s, o, index === 0)
    if (!where) continue
    const who = o.riderAt != null ? '骑手' : o.guest
    const words = beat.urgent
      ? '我得走了！'
      : o.riderAt != null
        ? '袋子好了吗？'
        : o.rejected
          ? '重做那杯呢？'
          : o.colleague
            ? '两杯都齐了吗？'
            : o.qty > 1
              ? '还差' + o.left + '杯吧？'
              : o.admin
                ? '楼上催我了。'
                : o.guest === '小区保安'
                  ? '我还得回岗呢。'
                  : '到我了吗？'
    return {
      ...beat,
      id: o.id,
      index,
      who,
      words,
      where,
      seconds: Math.ceil(o.due - s.time),
    }
  }
  return sanitationCall(s)
}

export function callCaption(call) {
  if (!call) return ''
  if (call.sanitation)
    return call.who + '「' + call.words + '」 ' + call.where + '\n'
  return (
    '#' +
    call.id +
    ' ' +
    call.who +
    '「' +
    call.words +
    '」 ' +
    call.where +
    ' · ' +
    call.seconds +
    '秒后走\n'
  )
}

export function callListener() {
  let previous, day, bus
  return (s, call, ctx, cam) => {
    const crossing =
      call && day === s.day && previous < call.at && s.time - call.at < 0.35
    previous = s.time
    day = s.day
    if (!crossing || !ctx) return
    bus ??= stationAudio(ctx)
    bus.locate(cam, 3.75, -1.56)
    const start = ctx.currentTime
    for (let i = 0; i < (call.urgent ? 3 : 2); i++) {
      const t = start + i * (call.urgent ? 0.105 : 0.17)
      const tone = ctx.createOscillator(),
        gain = ctx.createGain()
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(480 + i * 25, t)
      tone.frequency.exponentialRampToValueAtTime(150, t + 0.032)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.2, t + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
      tone.connect(gain).connect(bus.input)
      tone.start(t)
      tone.stop(t + 0.1)
    }
  }
}

// The express hatch can serve an order behind the front customer.
// Leave the regular sign alone for riders and for a cup still in progress.
export function expressNumber(s, call) {
  for (const item of s.hands) {
    const c = item?.cups?.[0] ?? item
    if (!c?.lid || !c.label || c.label.void) continue
    const order = line(s)
      .slice(1)
      .find((o) => o.id === c.label.id)
    if (order) return order.id
  }
  if (!call?.sanitation && call?.index > 0) return call.id
}
