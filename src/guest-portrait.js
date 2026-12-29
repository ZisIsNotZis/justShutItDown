import * as T from 'three'

// A finite cast, even for numbered walk-ins and a long-running store.
export function character(o) {
  if (o.riderAt != null) return 'rider'
  if (o.helper) return 'helper'
  if (o.admin) return 'admin'
  switch (o.guest) {
    case '小区保安':
      return 'guard'
    case '跑团老秦':
      return 'runner'
    case '一中小周':
      return 'student'
    case '楼上会计':
      return 'clerk'
    default:
      return ['local', 'visitor', 'shopper'][(o.guest?.charCodeAt(0) || 0) % 3]
  }
}

export function reaction(o, calling, impatient, change) {
  if (calling) return 'call'
  if (o.sawFlies || o.rejected || o.melted || impatient) return 'upset'
  if (change) return 'ask'
  return o.amended || o.colleague ? 'smile' : 'wait'
}

const hair = '#382c36'
const ink = '#29212b'
const colours = {
  admin: '#e8583d',
  guard: '#285394',
  student: '#258e82',
  clerk: '#926692',
  runner: '#ee7532',
  rider: '#ffb922',
  helper: '#189789',
  local: '#d69129',
  visitor: '#477da0',
  shopper: '#d66572',
}
function paintFace(ctx, role, mood) {
  const brown = role === 'runner'
  const glasses = role === 'clerk' || role === 'student'
  const skin = brown ? '#dc9564' : '#f5bc8a'
  ctx.fillStyle = skin
  ctx.fillRect(0, 0, 128, 128)
  ctx.lineCap = ctx.lineJoin = 'round'
  const dot = (x, y, w, h, colour) => {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const curve = (x, y, a, b, u, v, width, colour = ink) => {
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(a, b, u, v)
    ctx.stroke()
  }
  const upset = mood === 'upset' || mood === 'call'
  const smile = mood === 'smile' || mood === 'talk'
  const ask = mood === 'ask'
  if (!['runner', 'guard', 'rider'].includes(role)) {
    ctx.fillStyle = hair
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(128, 0)
    ctx.lineTo(128, role === 'admin' ? 64 : 26)
    ctx.quadraticCurveTo(104, 28, 91, 9)
    if (role === 'student' || role === 'visitor') {
      ctx.lineTo(96, 30)
      ctx.lineTo(66, 15)
      ctx.lineTo(68, 27)
    }
    ctx.quadraticCurveTo(44, 30, 14, 27)
    ctx.lineTo(0, role === 'clerk' ? 64 : 40)
    ctx.fill()
  }
  for (const side of [-1, 1]) {
    const x = 64 + side * 30
    const y = 58
    dot(x + side * 9, 78, 11, 5, brown ? '#ca7957' : '#f39a76')
    if (smile) curve(x - 8, y + 1, x, y - 11, x + 8, y + 1, 4)
    else {
      dot(x, y, 6, ask ? 10 : 8, ink)
      dot(x - 2, y - 4, 2, 2, '#ffffff')
    }
    const brow = ask && side < 0 ? 31 : 39
    curve(
      x - side * 11,
      brow + (upset ? 6 : 0),
      x,
      brow - 3,
      x + side * 10,
      brow - (upset ? 5 : 0),
      brown || role === 'guard' ? 5 : 3,
    )
    if (glasses) {
      ctx.strokeStyle = '#4c3642'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(x, y, 20, 16, 0, 0, Math.PI * 2)
      ctx.stroke()
      curve(x + side * 20, y - 2, x + side * 25, y - 4, x + side * 34, y - 5, 3)
    }
  }
  if (glasses) curve(54, 56, 64, 53, 74, 56, 3)
  curve(61, 74, 64, 77, 67, 74, 3, brown ? '#b46243' : '#da835b')
  if (mood === 'call' || mood === 'talk' || ask) {
    dot(64, 94, ask ? 6 : smile ? 17 : 12, ask ? 7 : smile ? 9 : 12, '#742c33')
    if (!ask) dot(64, 100, 9, 4, '#fb8570')
  } else {
    const half = smile ? 17 : 11
    curve(
      64 - half,
      92,
      64,
      upset ? 81 : smile ? 111 : 96,
      64 + half,
      92,
      4,
      '#742c33',
    )
  }
  if (role === 'guard') curve(52, 84, 64, 81, 76, 84, 4, hair)
}

function uniform(ctx, role) {
  ctx.fillStyle = colours[role]
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#fff2d5'
  ctx.beginPath()
  ctx.moveTo(29, 0)
  ctx.lineTo(64, 31)
  ctx.lineTo(99, 0)
  ctx.fill()
  if (role === 'rider' || role === 'runner') {
    ctx.fillStyle = role === 'rider' ? '#353344' : '#ffe598'
    ctx.fillRect(0, 36, 128, 20)
    ctx.fillStyle = '#fff9ec'
    ctx.fillRect(0, 39, 128, 4)
  } else if (role === 'student' || role === 'helper') {
    for (const x of [8, 107]) {
      ctx.fillStyle = '#273942'
      ctx.fillRect(x, 0, 13, 128)
      ctx.fillStyle = '#dfcc95'
      ctx.fillRect(x, 63, 13, 6)
    }
  } else {
    for (const y of [42, 64, 86, 108]) ctx.fillRect(62, y, 4, 3)
    ctx.fillStyle = '#ffffff50'
    ctx.fillRect(18, 48, 25, 3)
  }
}

// Only the front uses the print. The other five faces sample a solid swatch.
// Clone once per shape to leave the shop's shared geometry untouched.
export function portraitStudio(canvas) {
  const shapes = new Map()
  const prints = new Map()
  function prepare(mesh) {
    const source = mesh.geometry
    if (!shapes.has(source)) {
      const geo = source.clone()
      const { normal, uv } = geo.attributes
      for (let i = 0; i < normal.count; i++)
        if (normal.getZ(i) < 0.99) uv.setXY(i, 0.33, 0.12)
      shapes.set(source, geo)
    }
    mesh.geometry = shapes.get(source)
    mesh.material.color.set(0xffffff)
  }
  function print(role, mood) {
    const key = role + '/' + mood
    if (!prints.has(key)) {
      const c = canvas.cloneNode(false)
      c.width = c.height = 128
      const ctx = c.getContext('2d')
      if (mood === 'shirt') uniform(ctx, role)
      else paintFace(ctx, role, mood)
      const map = new T.CanvasTexture(c)
      map.colorSpace = T.SRGBColorSpace
      prints.set(key, map)
    }
    return prints.get(key)
  }
  return (face, shirt, arms) => {
    prepare(face)
    prepare(shirt)
    let role, last
    return (mood, customer) => {
      if (customer) {
        role = character(customer)
        shirt.material.map = print(role, 'shirt')
        for (const arm of arms)
          arm.children[0].material.color.set(colours[role])
      } else if (mood === last) return
      face.material.map = print(role, mood)
      last = mood
    }
  }
}
