import * as T from 'three'

// Split the fascia around the boiler so the signature stays in view.
export function streetPlaque(scene, box, sign, shape) {
  const face = shape(
    new T.PlaneGeometry(1.5, 0.45),
    0xffffff,
    -1,
    2.23,
    -0.36,
    '街坊作证',
  )
  face.visible = false
  const normal = sign(
    '一 口 瓜 田   /   鲜 果 茶',
    0,
    2.23,
    -0.65,
    3.5,
    0.48,
    '#db382e',
  )
  let board
  return (plaque) => {
    face.visible = !!plaque
    normal.visible = !plaque
    if (board) board.visible = !!plaque
    if (!plaque) return
    if (board) return
    board = new T.Group()
    scene.add(board)
    board.position.set(-1, 2.23, -0.4)
    box(0, 0, 0, 1.54, 0.5, 0.075, 0x411f17, null, board)
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 360
    const c = canvas.getContext('2d')
    const finish = c.createLinearGradient(0, 0, 0, 360)
    finish.addColorStop(0, '#953e24')
    finish.addColorStop(0.5, '#71231b')
    finish.addColorStop(1, '#551d18')
    c.fillStyle = finish
    c.fillRect(0, 0, 1200, 360)
    c.strokeStyle = '#edb559'
    for (const n of [8, 23]) {
      c.lineWidth = n === 8 ? 8 : 3
      c.strokeRect(n, n, 1200 - 2 * n, 360 - 2 * n)
    }
    c.textAlign = 'center'
    c.fillStyle = '#ffe9a0'
    c.font = '900 191px serif'
    c.shadowColor = '#351209'
    c.shadowOffsetY = 8
    for (const [i, ch] of [...'街坊作证'].entries())
      c.fillText(ch, 177 + 216 * i, 269)
    c.shadowOffsetY = 0
    c.font = 'bold 44px serif'
    for (const [i, ch] of [...'梁叔题'].entries())
      c.fillText(ch, 1056, 100 + i * 51)
    c.fillStyle = '#d63920'
    c.fillRect(1014, 224, 84, 74)
    c.fillStyle = '#ffedc4'
    c.font = 'bold 54px serif'
    c.fillText('梁', 1056, 282)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    face.material.dispose()
    face.material = new T.MeshBasicMaterial({ map: texture })
    const shop = sign('一 口 瓜 田', 0.99, 2.27, -0.65, 1.53, 0.38, '#db382e')
    board.attach(shop)
  }
}
