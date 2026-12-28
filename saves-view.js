import { clock } from './day.js'
import { packSave, unpackSave } from './saves.js'
export function saveMenu(store, tryShop) {
  const menu = document.querySelector('#saves'),
    label = document.querySelector('#saveStatus'),
    warning = document.querySelector('#saveWarning'),
    input = menu.querySelector('input'),
    sample = menu.querySelector('#sampleSave'),
    confirm = menu.querySelector('#acceptSave'),
    cancel = menu.querySelector('#cancelSave'),
    preview = menu.querySelector('output')
  const defaultStatus =
    location.protocol === 'file:'
      ? '离线单机 · 移动文件前请导出存档'
      : '自动存档'
  let pending = null,
    generation = 0
  function clear(message = '') {
    generation++
    pending = null
    sample.onclick = null
    sample.hidden = confirm.hidden = cancel.hidden = true
    preview.textContent = message
  }
  function status(message) {
    if (label.textContent !== (message || defaultStatus))
      label.textContent = message || defaultStatus
    warning.hidden =
      !message ||
      (message === store.notice &&
        message.includes('已恢复') &&
        !message.includes('失败'))
    if (warning.textContent !== message) warning.textContent = message
  }
  status(store.notice)
  menu.onmousedown = (e) => e.stopPropagation()
  menu.querySelector('#exportSave').onclick = () =>
    download(store.world, '一口瓜田')
  function describe(s) {
    const due = s.book.queue.reduce((sum, o) => sum + o.left, 0)
    return `第 ${s.day} 天 ${clock(s.time)} · 已交 ${s.served} 杯 · 待交 ${due} 杯 · ¥${s.money.toFixed(2)}`
  }
  function prepare(text) {
    const s = unpackSave(text)
    pending = text
    preview.textContent =
      '将载入' +
      describe(s) +
      '。当前' +
      describe(store.world) +
      '。只试做可随时回店。确认替换会覆盖当前进度和上次载入前的副本，请先导出留存。'
    sample.onclick = () => {
      const problem = tryShop(s)
      if (problem) clear(problem)
    }
    sample.hidden = confirm.hidden = cancel.hidden = false
  }
  function restoreButton(id, world) {
    const button = menu.querySelector(id)
    button.hidden = false
    button.onclick = () => {
      clear()
      prepare(packSave(world))
      confirm.scrollIntoView({ block: 'nearest' })
    }
  }
  if (store.beforeImport) {
    const old = store.beforeImport
    restoreButton('#restoreBeforeImport', old)
    const button = menu.querySelector('#exportBeforeImport')
    button.hidden = false
    button.textContent =
      '另存载入前进度 · 第 ' + old.day + ' 天 · ¥' + old.money.toFixed(2)
    button.title = '导出上次替换前的门店，继续营业不会覆盖这份副本。'
    button.onclick = () => download(old, '一口瓜田-载入前')
  }
  if (store.alternate) {
    const other = store.alternate
    restoreButton('#restoreAlternate', other)
    const button = menu.querySelector('#exportAlternate')
    button.hidden = false
    button.textContent =
      '另存本页副本 · 第 ' +
      other.day +
      ' 天 · 已交 ' +
      other.served +
      ' 杯 · ¥' +
      other.money.toFixed(2)
    button.title =
      '两份进度不同。此处只导出本页最近冲突的副本，不替换当前进度。'
    button.onclick = () => download(other, '一口瓜田-本页副本')
  }
  menu.querySelector('#loadSave').onclick = () => input.click()
  input.onchange = async () => {
    const file = input.files[0]
    input.value = ''
    if (!file) return
    clear()
    const request = generation
    try {
      if (file.size > 5000000) throw Error()
      const text = await file.text()
      if (request !== generation) return
      prepare(text)
    } catch {
      if (request !== generation) return
      clear('备份无效或已损坏，当前进度未改变。')
    }
  }
  cancel.onclick = () => clear()
  confirm.onclick = () => {
    try {
      store.replace(pending)
      location.reload()
    } catch (e) {
      clear(e.message)
    }
  }
  return Object.assign(() => status(store.save()), { clear })
}

export function download(world, prefix) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([packSave(world)], { type: 'application/json' }),
  )
  link.download = prefix + '-第' + world.day + '天-' + Date.now() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
