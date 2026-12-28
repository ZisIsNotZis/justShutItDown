import { cutoff, clock } from './day.js'
// Fictional neighbourhood. Each interval ends at shop seconds since 07:00.
const periods = [
  [240, '早班', 1],
  [540, '上午', 0.8],
  [780, '午休', 1.55],
  [1110, '午后', 0.7],
  [1290, '放学', 1.8],
  [1500, '下班', 1.3],
  [cutoff, '夜场', 0.75],
]
// One week per season. Opening week retains its original demand curve.
const seasons = [
  ['夏', '晴阴热雨晴热阴', 1360],
  ['秋', '晴阴晴雨阴凉晴', 1280],
  ['冬', '凉雨冷阴冷晴凉', 1180],
  ['春', '阴雨晴凉雨晴晴', 1320],
]
const climate = {
  晴: [1, '午休和放学留点余量'],
  热: [1.2, '放学客多，先看冰仓'],
  阴: [0.95, '留意午休和放学'],
  雨: [0.72, '散客少，热饮看好保温垫'],
  凉: [0.91, '少备冰，留个热垫'],
  冷: [0.82, '热饮更吃香，留出热垫'],
}
export function streetDay(day) {
  const index = (day - 1) % 28
  const [season, week, sunset] = seasons[Math.floor(index / 7)]
  const sky = week[index % 7]
  const [multiplier, hint] = climate[sky]
  return { sky, season, sunset, multiplier, hint }
}
export function tomorrow(day) {
  const { season, sky, hint } = streetDay(day + 1)
  return '明天 · ' + season + ' · ' + sky + '　' + hint
}
export function traffic(day, time) {
  const { sky, multiplier } = streetDay(day)
  const i = periods.findIndex(([end]) => time < end)
  if (i < 0) return { sky, name: '截单', rate: 0, end: Infinity }
  const [end, name, base] = periods[i]
  return {
    sky,
    name,
    end,
    rate: base * (i === 0 ? 1 : multiplier),
    next: periods[i + 1]?.[1] ?? '截单',
  }
}
export function forecast(s) {
  const t = traffic(s.day, s.time)
  return (
    streetDay(s.day).season +
    ' · ' +
    t.sky +
    ' · ' +
    t.name +
    (t.next ? ' → ' + clock(t.end) + ' ' + t.next : '')
  )
}
// Carry remaining demand across boundaries rather than rescheduling a whole order.
export function nextArrival(s) {
  let remaining = 26 - 1.5 * s.book.trust,
    time = s.time
  while (time < cutoff) {
    const { end, rate } = traffic(s.day, time)
    const work = (end - time) * rate
    if (remaining <= work) return time + remaining / rate
    remaining -= work
    time = end
  }
  return cutoff
}
