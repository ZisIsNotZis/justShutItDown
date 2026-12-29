import { docked } from './dock-alignment.js'
// One task per badge sample (10 Hz). Count only the selected employee's
// work, never estimate a time saving from a job that could run in parallel.
export function newServiceLog() {
  return { bucket: 0, rear: 0, detour: 0, dry: 0, bag: 0, press: 0 }
}
export function serviceTask(w, bin) {
  switch (w.task) {
    case '取废杯':
    case '倒废杯':
      return 'scrap'
    case '提保冷冰':
    case '瓜台铺冰':
      return 'fruitCooling'
    case '滤掉融水':
    case '弃多余冰':
    case '提冰桶':
    case '补冰':
    case '退回余冰':
      return 'bucket'
    case '去后门加冰':
      return bin ? 'detour' : 'rear'
    case '没冰了！':
      return 'dry'
    case '取袋':
    case '放袋':
    case '退袋':
      return 'bag'
    case '等压盖松夹':
      return 'press'
  }
}
function duration(ticks) {
  return (ticks / 10).toFixed(1) + ' 秒'
}
export function iceTime(log) {
  return duration(log.bucket + log.rear + log.detour)
}
export function bagTime(log) {
  return duration(log.bag)
}
export function serviceSpan(log) {
  if (
    log?.partial ||
    log?.carried ||
    log?.first == null ||
    log.last == null ||
    log.last < log.first
  )
    return
  return (log.last - log.first).toFixed(1) + ' 秒'
}
export function recordService(s, log, task, picked, finished) {
  if (picked) log.first ??= s.time
  if (finished) {
    if (log.first == null) log.carried = true
    log.last = s.time
  }
  if (!task) return
  log[task] = (log[task] ?? 0) + 1
  if (task !== 'bucket' && task !== 'dry' && task !== 'rear') return
  const mode = !s.maker
    ? 'absent'
    : !s.maker.on
      ? 'off'
      : !docked(s, '加冰')
        ? 'misaligned'
        : 'on'
  const modes = (log.modes ??= {})
  modes[mode] = (modes[mode] ?? 0) + 1
}
function iceAdvice(log) {
  const sample = Object.entries(log.modes ?? {}).sort((a, b) => b[1] - a[1])[0]
  if (!sample) return '下批先备冰，再比较补冰时间。'
  const [mode, ticks] = sample
  const [state, tip] = {
    absent: ['未装台上制冰机', '想试台上制冰，先留样再跑同款单。'],
    off: ['台上制冰机关着', '下批查开关和定量余数。'],
    misaligned: ['加冰台没对准右一', '先对齐，再看补冰时间。'],
    on: ['台上制冰机已开且对齐', '下批先备足一槽，别等第一杯来催。'],
  }[mode]
  return '补冰、空槽取冰和等冰时，有' + duration(ticks) + state + '。' + tip
}
export function showService(log, add, line) {
  if (!log) return
  const fields = [
    ['scrap', '取废杯和送回收口'],
    ['fruitCooling', '瓜台保冷 · 取冰和铺冰'],
    ['bucket', '提桶、补冰和退余冰'],
    ['rear', '前台空槽 · 去后门加冰'],
    ['detour', '前台有冰 · 改去后门'],
    ['dry', '两处缺冰 · 持杯等冰'],
    ['bag', '取放空袋和退袋'],
    ['press', '移到机座等松夹'],
  ]
  const rows = fields.filter(([key]) => log[key])
  const span = serviceSpan(log)
  if (span) line('阿满 · 首接至末次装袋或直交', span)
  if (!rows.length) return
  add(
    'small',
    '阿满工牌 · ' +
      (log.partial ? '续录部分' : '当班记录') +
      '，含走动。其他人和机器可以同时干活。',
  )
  for (const [key, title] of rows) line(title, duration(log[key]))
  const [longest] = rows.sort(([a], [b]) => log[b] - log[a])[0]
  const tip = {
    scrap: '查回收明细，看看是隔夜余杯多，还是出杯前就到期了。',
    fruitCooling: '要是这批切完就用，下一趟冰可以留给饮料。',
    detour: '槽里还有冰。先把加冰台放稳，给阿满留条路。',
    bag: '下批试试预摆袋或给撑袋架补一摞，再比取袋时间。',
    press: '阿满等的是夹头松开。试一批就地手扣，看看哪边先交齐。',
  }[longest]
  add('small', tip ?? iceAdvice(log))
}
