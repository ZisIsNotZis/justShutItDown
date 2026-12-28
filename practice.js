import { deliveredShop } from './shop.js'
import { download } from './saves-view.js'
import { pourPractice, valveRepeats } from './pour-practice.js'
import { practiceLog, describePractice } from './practice-log.js'
import { waterBill } from './boiler.js'
import { isolatePractice, storage } from './saves.js'

// The entry belongs to this history item. Another tab may advance the
// career while we practise, but cannot move our starting line.
export function practiceSnapshot() {
  const raw = history.state?.teaPractice
  if (typeof raw !== 'string') return
  const baseline = JSON.parse(raw)
  isolatePractice(raw)
  return baseline
}

export function practiceMenu(shop, baseline, save, cam) {
  const panel = document.querySelector('#practicePanel')
  const trial = document.querySelector('#trial')
  const back = document.querySelector('#returnShop')
  const note = document.querySelector('#trialNote')
  const retry = document.querySelector('#retryPour')
  const drill = baseline && history.state.pourDrill
  const pour = drill
    ? valveRepeats(shop, cam, drill, history.state.lastTrial?.valveRun)
    : !baseline
      ? pourPractice(shop, cam)
      : null
  panel.hidden = false
  panel.onmousedown = (e) => e.stopPropagation()
  function switchMode(raw, last, pourDrill, source) {
    try {
      const state = { ...history.state }
      // A retry starts before the first pour, but the return point is
      // after it. Reuse the offline checkpoint or the normal trial seed.
      if (!raw) delete state.practiceSource
      else if (source) state.practiceSource = source === raw ? 'seed'
        : source === state.teaRecovery?.raw ? 'checkpoint' : source
      if (pourDrill) state.pourDrill = pourDrill
      else delete state.pourDrill
      if (last) state.lastTrial = last
      else delete state.lastTrial
      if (raw) state.teaPractice = raw
      else delete state.teaPractice
      history.replaceState(state, '')
      location.reload()
    } catch {
      note.textContent = '浏览器未能切换，当前进度仍在本页。'
      return note.textContent
    }
  }
  if (!baseline) {
    const fresh = document.querySelector('#freshTrial')
    fresh.hidden = shop.day === 1 && !shop.served
    fresh.onclick = () => start(null, deliveredShop())
    function start(missed, alternate) {
      save()
      const raw = JSON.stringify(shop)
      try {
        if (storage()?.getItem('tea1') === raw) {
          if (!missed) return switchMode(alternate ? JSON.stringify(alternate) : raw, null, null, raw)
          const { raw: checkpoint, ...info } = missed
          return switchMode(checkpoint, null, info, raw)
        }
      } catch {}
      note.textContent = '没能确认营业存档，已留在店内。请先导出进度。'
      return note.textContent
    }
    trial.onclick = () => start()
    retry.onclick = () => start(pour.missed())
    return {
      startAt(world) {
        return start(null, world)
      },
      before: pour.before,
      sample: pour.sample,
      recap() {
        fresh.hidden = shop.day === 1 && !shop.served
        const missed = pour.missed()
        retry.hidden = !missed
        if (missed)
          retry.textContent =
            '重练 #' + missed.id + ' 第' + missed.n + '杯关阀 · 不改原单'
      },
    }
  }
  document.querySelector('#saves').hidden = true
  document.querySelector('#practiceFlag').hidden = false
  document.querySelector('#saveStatus').textContent = '试做中 · 不写入营业存档'
  trial.textContent = '从原处重练'
  let log = practiceLog(shop, baseline)
  let previous = history.state.lastTrial
  function score() {
    const result = log.read()
    if (result) delete result.review
    if (drill && result) {
      result.pour = pour.result() ?? previous?.pour
      result.valveRun = pour.tally()
    }
    return result
  }
  trial.onclick = () => {
    switchMode(history.state.teaPractice, score(), drill)
  }
  back.hidden = false
  const warning = document.querySelector('#practiceConflict')
  const state = history.state
  const source = state.practiceSource === 'seed' ? state.teaPractice
    : state.practiceSource === 'checkpoint' ? state.teaRecovery?.raw : state.practiceSource
  const unreadable = Symbol()
  let shown
  function checkReturn() {
    if (!source) return false
    let current
    try { current = window.localStorage.getItem('tea1') }
    catch { current = unreadable }
    warning.hidden = current === source
    const changed = !warning.hidden && shown !== current
    shown = current
    return changed
  }
  document.querySelector('#exportPracticeSource').onclick = () =>
    download(JSON.parse(source), '一口瓜田-试做前')
  back.onclick = () => {
    if (!checkReturn()) switchMode(null)
  }
  function recap() {
    checkReturn()
    const delta = shop.money - baseline.money
    note.textContent =
      shop.day === baseline.day
        ? '练了 ' +
          Math.max(0, Math.round(shop.time - baseline.time)) +
          ' 秒 · 交 ' +
          (shop.served - baseline.served) +
          ' 杯 · 余额变化 ' +
          (delta >= 0 ? '+' : '') +
          delta.toFixed(2) +
          ' 元'
        : '试做第 ' +
          (shop.day - baseline.day + 1) +
          ' 天 · 今天交了 ' +
          shop.served +
          ' 杯'
    const heat = waterBill(shop) - waterBill(baseline)
    if (shop.day === baseline.day && heat > 0)
      note.textContent += ' · 新增烧水费 ' + (heat / 100).toFixed(2) + ' 元'
    document.querySelector('#trialLog').textContent = describePractice(
      log.read(),
      previous,
    )
    if (drill) {
      const last = previous?.pour
      document.querySelector('#practiceFlag').textContent =
        '关阀试做 · 关阀后按退格键再练 · Esc 看记录'
      document.querySelector('#trialLog').textContent = [
        '原单接了 ' +
          drill.amount +
          ' ml 茶，目标 ' +
          drill.tea +
          ' ml。按住空格接茶，点 Shift 收小，松空格停。鼠标开阀用 Shift + 点阀收小，再点关阀。',
        pour.summary(),
        pour.result() && '这次 · ' + pour.result(),
        last && '上次 · ' + last,
        document.querySelector('#trialLog').textContent,
      ]
        .filter(Boolean)
        .join('\n')
    }
    document.querySelector('#start').textContent = '进店试做'
  }
  recap()
  return {
    recap,
    repeat:
      drill &&
      (() => {
        if (!pour.available()) return
        const last = score()
        if (!pour.repeat()) return
        previous = last
        log = practiceLog(shop, baseline)
        return '已回到开阀前 · 上次 ' + previous.pour
      }),
    before: pour?.before,
    sample() {
      log.sample()
      const result = pour?.sample()
      if (result && pour.available()) return result + ' · 退格键再练'
      return result
    },
  }
}
