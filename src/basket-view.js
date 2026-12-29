import { basketStage, basketSeconds } from './basket-cycle.js'

// Both panels are mounted on the front of the raised sleeve. The strip
// drains from right to left, so the two cycles can be read side by side.
export function basketPanel(box, sign, x, y, z, id) {
  const title = id === '取茶渣' ? '取茶渣' : '备桶取渣'
  const faces = [
    ['取渣', title, '#8d4226'],
    ['冲洗', '滤篮冲洗', '#236a93'],
    ['消毒', '滤篮消毒', '#635096'],
    ['排水', '滤篮排水', '#14696c'],
  ].map(([stage, text, bg]) => [
    stage,
    sign(text, x, y, z, 0.38, 0.12, bg, '#fff6dc', id),
  ])
  const bar = box(x, y - 0.055, z + 0.006, 0.38, 0.011, 0.009, 0x93f8f2, id)
  const pouch = box(
    x - 0.151,
    y + 0.087,
    z - 0.023,
    0.074,
    0.054,
    0.035,
    0x873815,
    id,
  )
  const seam = box(
    x - 0.151,
    y + 0.114,
    z - 0.023,
    0.077,
    0.012,
    0.04,
    0xe9a64b,
    id,
  )
  return (leaves) => {
    const current = basketStage(leaves)
    for (const [stage, panel] of faces) panel.visible = stage === current
    pouch.visible = seam.visible = current === '取渣'
    bar.visible = !!leaves?.rinse
    if (bar.visible) {
      bar.scale.x = leaves.rinse / basketSeconds
      bar.position.x = x - 0.19 * (1 - bar.scale.x)
    }
  }
}
