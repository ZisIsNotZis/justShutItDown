// Both chutes allow one 4 cm notch of travel along either rail.
export function aligned(name, key, cm = 0, depth = 0) {
  return (
    key === (name === '加瓜' ? '左一' : '右一') &&
    Math.abs(cm) <= 4 &&
    Math.abs(depth) <= 4
  )
}
export function docked(s, name) {
  return (
    s.moving !== name &&
    aligned(name, s.layout[name], s.offsets?.[name], s.depths?.[name])
  )
}
export function outletNote(s, key, p) {
  const name = s.moving
  if (name === '加瓜')
    return aligned(name, key, p.cm, p.depth) ? '切瓜直入' : '瓜落接瓜盒'
  if (name === '加冰' && s.maker)
    return aligned(name, key, p.cm, p.depth) ? '制冰口对齐' : '制冰会暂停'
  return ''
}
