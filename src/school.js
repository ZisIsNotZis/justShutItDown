import { helpDesk } from './counter-help.js'
import { lessons, stationLesson } from './lessons.js'
const clips = import.meta.glob('../training/*.webm', {
  eager: true,
  import: 'default',
  query: '?url',
})
export function training(online, resumeShop) {
  const panel = document.querySelector('#school')
  const open = document.querySelector('#study')
  const video = panel.querySelector('video')
  const list = panel.querySelector('nav')
  const notice = panel.querySelector('output')
  let current = -1,
    station
  panel.querySelector('small').textContent =
    '一口瓜田  /  总部实操课　·　' +
    (online ? '联机双方都退出操作才停表' : '单机已停表')
  const buttons = lessons.map((item, i) => {
    if (!clips['../training/' + item.id + '.webm'])
      throw Error('缺少实操课 ' + item.id)
    if (!i || lessons[i - 1].chapter !== item.chapter) {
      const heading = document.createElement('h3')
      heading.textContent = item.chapter
      list.append(heading)
    }
    const button = document.createElement('button')
    button.textContent = String(i + 1).padStart(2, '0') + '　' + item.title
    button.onclick = () => select(i)
    list.append(button)
    return button
  })
  function select(i) {
    current = (i + lessons.length) % lessons.length
    const item = lessons[current]
    buttons.forEach((b, j) =>
      b.setAttribute('aria-pressed', String(j === current)),
    )
    const active = buttons[current]
    list.scrollTop = active.offsetTop - list.clientHeight * 0.36
    panel.querySelector('h2').textContent = item.title
    panel.querySelector('p').textContent = item.detail
    notice.textContent = ''
    video.src = clips['../training/' + item.id + '.webm']
    video.playbackRate = panel.querySelector('input[type=checkbox]').checked
      ? 0.5
      : 1
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      video.play().catch((e) => {
        if (e.name !== 'AbortError' && panel.open)
          notice.textContent = '点播放键继续，或看下方操作说明。'
      })
  }
  const search = helpDesk(panel, select)
  video.onerror = () => {
    if (panel.open)
      notice.textContent = '这台浏览器未能播放录像。操作步骤见下方。'
  }
  panel.querySelector('input[type=checkbox]').onchange = (e) =>
    (video.playbackRate = e.target.checked ? 0.5 : 1)
  panel.querySelector('[data-back]').onclick = () => select(current - 1)
  panel.querySelector('[data-forward]').onclick = () => select(current + 1)
  const back = panel.querySelector('[data-return]')
  const cue = panel.querySelector('#lessonCue')
  let quick = false
  back.onclick = () => {
    panel.close()
    if (quick) resumeShop()
  }
  panel.onclose = () => {
    if (panel.open) return
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  open.onmousedown = panel.onmousedown = (e) => e.stopPropagation()
  panel.onkeydown = (e) => {
    if (quick && e.code === 'KeyK' && e.repeat) e.preventDefault()
    e.stopPropagation()
  }
  open.onclick = () => {
    quick = false
    back.textContent = '返回门店 ×'
    cue.hidden = true
    panel.showModal()
    const topic = stationLesson(station)
    select(topic ? lessons.indexOf(topic) : current < 0 ? 0 : current)
  }
  function quickLesson({ station: target, text }) {
    quick = true
    back.textContent = '继续操作 →'
    cue.hidden = !text
    cue.textContent = (online ? '离手时 · ' : '回店先看 · ') + text
    panel.showModal()
    const topic = stationLesson(target)
    if (topic) select(lessons.indexOf(topic))
    else {
      select(current < 0 ? 0 : current)
      search(target)
    }
  }
  function suggestLesson(target) {
    station = target
    const topic = stationLesson(target)
    open.textContent = topic
      ? '▶ 学这一手 · ' + topic.title
      : '▶ 总部实操课 · ' + lessons.length + ' 节'
  }
  return { suggestLesson, quickLesson }
}
