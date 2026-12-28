import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { checkOrderTimes } from './orders.js'
import { room } from './coop.js'
import { deliveredShop } from './shop.js'

function pair(value) {
  return Array.isArray(value) && value.length === 2
}

function validate(s) {
  if (
    !Number.isInteger(s?.day) ||
    s.day < 1 ||
    !Number.isFinite(s.money) ||
    !Number.isFinite(s.time) ||
    s.time < 0 ||
    !Number.isInteger(s.served) ||
    s.served < 0 ||
    !['prep', 'service', 'closed'].includes(s.phase) ||
    !pair(s.hands) ||
    !pair(s.clean?.hands) ||
    !Array.isArray(s.slots) ||
    !Array.isArray(s.history) ||
    !Array.isArray(s.printer?.roll) ||
    !s.kitchen?.pot ||
    (s.partner != null && (!pair(s.partner.hands) || !pair(s.partner.dirty))) ||
    (s.positions != null &&
      (!pair(s.positions) ||
        !s.positions.every(
          (p) =>
            Number.isFinite(p?.x) &&
            Number.isFinite(p.z) &&
            Number.isFinite(p.yaw) &&
            (p.pitch == null || (Number.isFinite(p.pitch) && Math.abs(p.pitch) < 1.6)),
        )))
  )
    throw Error('联机班次或席位记录不完整')
}

export function parseRoom(raw) {
  const saved = JSON.parse(raw)
  validate(saved)
  return room(saved)
}

function read(path) {
  let raw
  try {
    raw = readFileSync(path, 'utf8')
  } catch (e) {
    if (e.code === 'ENOENT') return null
    // Access errors cannot establish corruption. Never roll back past them.
    throw e
  }
  try {
    return { raw, world: parseRoom(raw) }
  } catch {
    return { raw }
  }
}

function replace(path, raw) {
  writeFileSync(path + '.tmp', raw, { mode: 0o600, flush: true })
  renameSync(path + '.tmp', path)
}

export function coopStore(file) {
  const primary = read(file)
  const backup = primary?.world ? null : read(file + '.bak')
  if (!primary?.world && !backup?.world && (primary || backup))
    throw Error('联机主档和备份均无法恢复。原文件已保留，请检查主机存档。')
  if (primary && !primary.world)
    writeFileSync(file + '.damaged-' + Date.now(), primary.raw, {
      flag: 'wx',
      mode: 0o600,
    })
  const world = primary?.world ?? backup?.world ?? room(deliveredShop())
  const recovered = !!backup?.world
  let previous = primary?.world && primary.raw
  let seedBackup = !recovered && !existsSync(file + '.bak')
  let failure
  return {
    world,
    recovered,
    get failure() {
      return failure
    },
    save() {
      try {
        validate(world)
        checkOrderTimes(world.book)
        const raw = JSON.stringify(world)
        // Keep the last distinct snapshot. Repeated idle saves must not
        // replace it, and a damaged primary must never become the backup.
        if (seedBackup || raw !== previous) {
          if (previous || seedBackup) replace(file + '.bak', previous ?? raw)
          seedBackup = false
          replace(file, raw)
          previous = raw
        }
        failure = undefined
        return true
      } catch (e) {
        failure = e.code || '无法保存班次'
        return false
      }
    },
  }
}
