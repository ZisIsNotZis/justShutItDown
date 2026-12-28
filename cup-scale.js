import * as T from 'three'

// Printed on the clear wall. The lines follow settled liquid height,
// not an order, the tea dose, foam or floating ice.
let print, edge
export function cupScale(parent, hand) {
  if (!print) {
    edge = new T.Mesh(
      new T.CylinderGeometry(0.089, 0.089, 0.005, 32, 1, true),
      new T.MeshBasicMaterial({ color: 0xfff3cc }),
    )
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 560
    const ctx = canvas.getContext('2d')
    ctx.font = 'bold 42px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    // 20 ml per tick. Align the inner ends with the numbered marks.
    for (let ml = 20; ml < 500; ml += 20) {
      if (ml % 100 === 0) continue
      const y = 560 - ml * 0.8
      for (const side of [-1, 1]) {
        const x = 320 + side * 116
        ctx.fillStyle = '#173a3d'
        ctx.fillRect(x - 23, y - 5, 46, 10)
        ctx.fillStyle = '#fff7d6'
        ctx.fillRect(x - 20, y - 2.5, 40, 5)
      }
    }
    for (let ml = 100; ml <= 500; ml += 100) {
      const y = 560 - ml * 0.8
      for (const side of [-1, 1]) {
        const x = 320 + side * 142
        const w = ml === 400 ? 154 : 94
        ctx.fillStyle = '#173a3d'
        ctx.fillRect(x - w / 2 - 3, y - 9, w + 6, 18)
        ctx.fillStyle = ml === 400 ? '#ffce46' : '#fff7d6'
        ctx.fillRect(x - w / 2, y - 5, w, 10)
      }
      ctx.strokeStyle = '#173a3d'
      ctx.lineWidth = 9
      ctx.strokeText(String(ml), 320, y)
      ctx.fillText(String(ml), 320, y)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    print = new T.Mesh(
      new T.CylinderGeometry(0.099, 0.099, 0.28, 32, 1, true, -1.6, 3.2),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    )
  }
  const mesh = print.clone()
  mesh.renderOrder = 2
  parent.add(mesh)
  mesh.position.y = 0.14
  // From above the far edge can appear a whole division higher.
  // Keep a visible highlight at the near edge of the settled surface.
  if (!hand) {
    const highlight = edge.clone()
    parent.add(highlight)
    return highlight
  }
}
