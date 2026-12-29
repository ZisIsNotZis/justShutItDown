import { morningBars, morningReply, drawMorningBars } from './morning-call.js'
import { afterStock } from './labor.js'
import { bets } from './day.js'
import { money } from './cash.js'
import { streetGoal } from './neighborhood.js'

function cashReply(d) {
  const flows = d.flows
  const bonus = flows.赌约奖金 || 0
  const gear = -(flows.设备 || 0)
  const costs = Object.entries(flows)
    .filter(([key, value]) => key !== '设备' && value < 0)
    .sort((a, b) => a[1] - b[1])
  const net =
    d.net < 0
      ? '少了 ' + money(-d.net)
      : d.net
        ? '多了 ' + money(d.net)
        : '刚好打平'
  const notes = []
  if (bonus) notes.push('我给的 ' + money(bonus) + '，别算进卖茶的钱。')
  if (gear > 0) notes.push('设备另花了 ' + money(gear) + '。')
  const pack = d.packaging
  if (pack?.change > 0) {
    notes.push(
      '包装付了 ' +
        money(pack.paid) +
        '，今天只用掉 ' +
        money(pack.expense) +
        '。剩下的能装茶，交不了房租。',
    )
  } else if (pack?.change < 0) {
    notes.push(
      '包装用掉 ' +
        money(pack.expense) +
        '，其中 ' +
        money(-pack.change) +
        ' 是以前付过的。别当供货商请客。',
    )
  }
  const raw = d.ingredients
  if (raw?.change && !raw.partial)
    notes.push(
      '原料买了 ' +
        money(raw.paid) +
        '，领用和报废算 ' +
        money(raw.expense) +
        '。',
    )
  else if (!pack?.change && costs.length) {
    const [key, value] = costs[0]
    notes.push('经营支出里，' + key + '占得最多，' + money(-value) + '。')
  }
  const earned = afterStock([d])
  const extra =
    earned && earned.total !== d.net ? ' · 按耗用 ' + money(earned.total) : ''
  return ['今天这钱，怎么算？', notes.join(''), '经营现金' + net + extra]
}

export function closeReply(s, topic) {
  const d = s.history[0]
  if (topic === 4) return morningReply(s)
  if (topic === 2) return cashReply(d)
  if (topic === 3) {
    if (d.table)
      return [
        '今天这桌还来吗？',
        d.table.quote,
        '街坊拼桌 · 实收 ' + d.table.paid + ' 杯',
      ]
    if (s.calls.plaque?.served && d.day > s.calls.plaque.served.day)
      return [
        '这匾还能招客吗？',
        '匾又不会掏钱。最近七天，找两位各有两天好评的街坊，一人带三位。明早点匾，我帮你攒桌。',
        '按住 B 点 ↑ 看回头票',
      ]
    if (s.calls.plaque?.served)
      return [
        '还劝我关店吗？',
        s.calls.plaque.served.quote,
        '第 ' + s.calls.plaque.served.day + ' 天 · 八杯挂匾酒',
      ]
    if (s.calls.plaque)
      return [
        '匾都挂了，还赌吗？',
        '不赌了。你抬头看看招牌底下，那四个字我可是一笔一画写的。开门前点匾，我请街坊喝八杯。',
        '街坊作证 · 梁叔题',
      ]
    const next = bets[s.wins]
    if (!next)
      return [
        '明天还来吗？',
        streetGoal,
        d.visit?.passed ? '回访已过一天' : '梁叔回访 · 赢块匾',
      ]
    const gap =
      !d.won && !d.legacy && d.goal === next.goal
        ? next.gaps({ served: d.cups, ledger: d }, d.net).join('、')
        : ''
    return [
      d.won ? '下一局，赌什么？' : '明天再试一回？',
      next.goal + '。' + (next.detail ?? '') + (gap ? '今天' + gap + '。' : ''),
      '第 ' + (s.wins + 1) + ' 局 · 奖金 ' + money(next.bonus),
    ]
  }
  return [
    d.plaque ? '匾上写的什么？' : d.won ? '梁叔，这回怎么算？' : '账单发你了。',
    d.quote,
    d.plaque
      ? '街坊作证'
      : d.won
        ? '赌约达成 · 到账 ' + money(d.flows.赌约奖金)
        : '第 ' + d.day + ' 天 · 交付 ' + d.cups + ' 杯',
  ]
}

export function closingCall(s) {
  const panel = document.querySelector('#closingCall')
  const receipt = document.querySelector('#balance')
  const face = document.querySelector('#call svg').cloneNode(true)
  panel.querySelector('header').after(face)
  const tabs = panel.querySelectorAll('span')
  let topic = 1,
    day,
    last
  function select(code) {
    if (panel.hidden || !/^(Digit|Numpad)[1234]$/.test(code)) return false
    topic = Number(code.at(-1))
    if (!wide.matches) receipt.scrollTop = 0
    return true
  }
  const wide = matchMedia('(min-width: 820px) and (min-height: 580px)')
  function draw(active) {
    const d = s.history[0]
    if (!active || !d?.quote) {
      panel.hidden = true
      receipt.classList.remove('onAir')
      last = null
      return
    }
    if (day !== d.day) {
      topic = 1
      day = d.day
    }
    panel.hidden = false
    receipt.classList.toggle('onAir', wide.matches)
    if (wide.matches) {
      if (panel.parentElement !== document.body) document.body.append(panel)
    } else if (!receipt.contains(panel)) {
      receipt.prepend(panel)
      receipt.scrollTop = 0
    }
    const key = day + '-' + topic
    if (last === key) return
    last = key
    drawMorningBars(panel.querySelector('.morning-bars'), topic === 4 ? morningBars(s) : [])
    const [question, answer, result] = closeReply(s, topic)
    panel.querySelector('small').textContent = '我　' + question
    panel.querySelector('p').textContent = answer
    panel.querySelector('strong').textContent = result
    tabs.forEach((el, i) => el.classList.toggle('selected', topic === i + 1))
    panel.classList.toggle('won', !!(d.won || d.plaque))
    const mouth = face.querySelector('.mouth')
    mouth.setAttribute(
      'd',
      d.plaque || (d.won && topic === 1)
        ? 'M83 123 Q99 140 116 122'
        : 'M85 128l31-5',
    )
    for (const node of [face, mouth])
      for (const animation of node.getAnimations()) animation.cancel()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mouth.animate(
        [
          { transform: 'scaleX(1)' },
          { transform: 'scaleX(.6) translateY(3px)' },
          { transform: 'scaleX(1)' },
        ],
        {
          duration: 260,
          iterations: Math.min(10, Math.ceil(answer.length / 3)),
        },
      )
      face.animate(
        [
          { transform: 'rotate(-4deg)' },
          { transform: 'translateY(4px) rotate(2deg)' },
          { transform: 'none' },
        ],
        { duration: 420 },
      )
    }
  }
  return { draw, select }
}
