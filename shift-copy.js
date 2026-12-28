import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { claimShop } from './coop-lock.js'
import { parseRoom } from './coop-store.js'
import { room } from './coop.js'
import { packSave, unpackSave } from './saves.js'
import { stance } from './stance.js'
import { newWalk, splitBand } from './bands.js'

// Never take a partially held station away from a body. room() normally
// returns it on host restart, so check the raw movement before restoring.
function settled(s) {
  if (s.moving || s.slide) throw Error('先把设备放回台面，保存后再转档。')
}
function together(text) {
  const s = unpackSave(text)
  settled(s)
  const pos = stance(s)
  delete s.stance
  delete s.dosePose
  delete s.positions
  const world = room(s)
  if (pos) {
    const { x, z, yaw, pitch } = pos
    world.positions[0] = { x, z, yaw, pitch }
    world.positions[1].x = x < 0 ? 0.85 : -0.85
  }
  if (s.bands?.length === 1) {
    const band = s.awayBand ?? { current: newWalk(s.day) }
    if (band.current.day !== s.day) splitBand(band, s.day)
    s.bands.push(band)
  }
  delete s.awayBand
  const raw = JSON.stringify(world)
  parseRoom(raw)
  return { world, raw }
}
function alone(text) {
  const saved = JSON.parse(text)
  if (!saved?.partner || !saved.positions)
    throw Error('需要双人主档，请先关掉主机。')
  settled(saved)
  const world = parseRoom(text)
  const other = world.partner
  if (other.hands.some(Boolean) || other.dirty.some(Boolean))
    throw Error(
      '二号位先放下手中物、洗净双手。搭档离线时，一号位可空手洗净走近蓝牌，按 Shift+Y 接班后再保存。',
    )
  const { x, z, yaw } = world.positions[0]
  const pitch = world.positions[0].pitch ?? -0.43
  delete world.partner
  delete world.positions
  delete world.mover
  delete world.stance
  delete world.dosePose
  world[world.hands.some((c) => c?.dose) ? 'dosePose' : 'stance'] = {
    x,
    z,
    yaw,
    pitch,
  }
  if (world.bands?.length === 2) {
    world.awayBand = world.bands.pop()
    if (world.monitor?.channel === 2) world.monitor.channel = 1
  }
  const raw = packSave(world)
  if (Buffer.byteLength(raw) > 5000000)
    throw Error('超过单机导入上限 5 MB，原档保留。')
  unpackSave(raw)
  return { world, raw }
}
export function copyShift(options) {
  const join = options['to-coop']
  const solo = options['to-solo']
  if (
    (!join && !solo) ||
    (join && solo) ||
    !options.out ||
    options.resume !== undefined ||
    options.lan
  )
    throw Error(
      '转档单独运行。指定 --to-coop 或 --to-solo 的来源，再用 --out 指定新文件。',
    )
  const from = resolve(join || solo),
    to = resolve(options.out)
  if (
    !to.endsWith('.json') ||
    from === to ||
    existsSync(to) ||
    existsSync(to + '.bak')
  )
    throw Error('请给副本另取一个未使用的 .json 文件名，原档和备份不会被替换。')
  const unlock = claimShop(to)
  let releaseSource
  try {
    if (solo) releaseSource = claimShop(from)
    const { world, raw } = (join ? together : alone)(readFileSync(from, 'utf8'))
    writeFileSync(to, raw, { flag: 'wx', mode: 0o600, flush: true })
    return (
      '第 ' +
      world.day +
      ' 天 · 已交 ' +
      world.served +
      ' 杯 · 余额 ¥' +
      world.money.toFixed(2) +
      '\n' +
      (join
        ? '双人副本，启动主机时带上 --resume '
        : '单机副本，进店前点「载入备份」选择 ') +
      '"' +
      to +
      '"'
    )
  } finally {
    releaseSource?.()
    unlock()
  }
}
