import * as T from 'three'
import { officePayment } from './cash.js'
import { summary, offerNote, replyTitle, officeChoices } from './office.js'
export function officeView(scene, sign) {
  const canvas = document.createElement('canvas')
  canvas.width = 1100
  canvas.height = 198
  const ctx = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const panel = new T.Mesh(
    new T.PlaneGeometry(1.58, 0.285),
    new T.MeshBasicMaterial({ map }),
  )
  scene.add(panel)
  panel.position.set(2.34, 2.397, -0.18)
  const options = officeChoices.map((n, i) => {
    const label = n ? '接 ' + n + ' 杯' : '这回不接'
    const button = (bg, fg) =>
      sign(
        label,
        1.755 + i * 0.39,
        2.155,
        -0.18,
        0.375,
        0.158,
        bg,
        fg,
        '小叶接' + n,
      )
    return {
      n,
      normal: button(n ? '#115750' : '#993831', '#fff6db'),
      selected: button('#ffcd47', '#293e3a'),
    }
  })
  const collect = sign(
    '收备料款',
    2.34,
    2.155,
    -0.18,
    0.75,
    0.158,
    '#115750',
    '#fff6db',
    '收备料款',
  )
  let last
  function draw(s, p, reply, clock) {
    const payment = officePayment(s)
    collect.visible = !!payment?.order
    if (collect.visible) collect.userData.id = '收备料款' + payment.order.id
    panel.visible = !!p || !!payment || !!reply || !!clock
    for (const { n, normal, selected } of options) {
      normal.visible = !!p && !s.book.off?.melon && n <= p.qty && p.take !== n
      selected.visible = !!p && !s.book.off?.melon && p.take === n
    }
    if (!panel.visible) return
    // The cash card stays available in Tab. Don't bury the van clock
    // behind an advance while the remaining cups are still on the counter.
    const title = clock?.catering
      ? clock.title
      : (payment?.title ??
        clock?.title ??
        (p ? summary(s, p) : replyTitle(reply)))
    const note = clock?.catering
      ? clock.note
      : payment
        ? payment.note
        : clock
          ? clock.note
          : !p
            ? reply.text
            : s.book.off?.melon
              ? '重新上架才能接'
              : p.take
                ? offerNote(p)
                : '小叶会另找一家，不算超时'
    if (title + note === last) return
    last = title + note
    ctx.fillStyle = '#ffedbf'
    ctx.fillRect(0, 0, 1100, 198)
    ctx.fillStyle = '#9d351a'
    ctx.textAlign = 'center'
    ctx.font = 'bold 68px sans-serif'
    ctx.fillText(title, 550, 80, 1040)
    ctx.fillStyle = payment?.risk || clock?.risk ? '#ab241a' : '#164039'
    ctx.font = 'bold 57px sans-serif'
    ctx.fillText(note, 550, 166, 1040)
    map.needsUpdate = true
  }
  // The board and its reply keys share a plane. Reserve just the
  // visible part, including the controls only while they are usable.
  const corner = new T.Vector3()
  draw.bounds = (cam, w, h) => {
    if (!panel.visible) return
    const buttons =
      collect.visible ||
      options.some((o) => o.normal.visible || o.selected.visible)
    const { width, height } = panel.geometry.parameters
    const bottom = buttons
      ? collect.position.y - collect.geometry.parameters.height / 2
      : panel.position.y - height / 2
    let x = w,
      y = h,
      right = 0,
      base = 0
    for (const side of [-1, 1]) {
      for (const top of [false, true]) {
        corner
          .set(
            panel.position.x + (side * width) / 2,
            top ? panel.position.y + height / 2 : bottom,
            panel.position.z,
          )
          .project(cam)
        if (corner.z < -1 || corner.z > 1) return
        const u = ((1 + corner.x) * w) / 2,
          v = ((1 - corner.y) * h) / 2
        x = Math.min(x, u)
        y = Math.min(y, v)
        right = Math.max(right, u)
        base = Math.max(base, v)
      }
    }
    x = Math.max(0, x)
    y = Math.max(0, y)
    right = Math.min(w, right)
    base = Math.min(h, base)
    if (right - x < 36 || base - y < 14) return
    return { x, y, width: right - x, height: base - y, priority: 65 }
  }
  return draw
}
