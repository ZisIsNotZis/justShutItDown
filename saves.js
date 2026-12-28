import { checkOrderTimes } from './orders.js'
import { deliveredShop, restore } from './shop.js'

let scratch
export function isolatePractice(raw) {
  const data = new Map([['tea1', raw]])
  const original = storage()
  scratch = {
    getItem(key) {
      if (data.has(key)) return data.get(key)
      if (key.startsWith('tea1')) return null
      return original?.getItem(key) ?? null
    },
    setItem(key, value) {
      data.set(key, String(value))
    },
  }
}
export function storage() {
  try {
    return scratch ?? window.localStorage
  } catch {
    return null
  }
}
export function preference(key, value) {
  try {
    const db = storage()
    if (value === undefined) return db?.getItem(key)
    db?.setItem(key, value)
  } catch {}
}

function decode(raw) {
  const w = JSON.parse(raw)
  if (
    !w ||
    !Number.isInteger(w.day) ||
    w.day < 1 ||
    !Number.isFinite(w.money) ||
    !Number.isFinite(w.time) ||
    w.time < 0 ||
    !Array.isArray(w.hands) ||
    w.hands.length !== 2 ||
    !Array.isArray(w.slots) ||
    !Number.isInteger(w.served) ||
    w.served < 0 ||
    w.partner
  )
    throw Error('无效单机存档')
  const s = restore(w)
  checkOrderTimes(s.book)
  if (
    !Array.isArray(s.book.queue) ||
    !Array.isArray(s.history) ||
    !Array.isArray(s.printer.roll) ||
    !['service', 'closed', 'prep'].includes(s.phase) ||
    !s.kitchen.pot ||
    !s.clean.hands
  )
    throw Error('门店记录不完整')
  return s
}
// A checksum detects accidental edits and truncated files. It is not a signature.
function checksum(raw) {
  let hash = 2166136261
  for (let i = 0; i < raw.length; i++)
    hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(16)
}
export function packSave(world) {
  const raw = JSON.stringify(world)
  return JSON.stringify({ format: 'guatian-1', checksum: checksum(raw), raw })
}
export function unpackSave(file) {
  const data = JSON.parse(file)
  if (
    data?.format !== 'guatian-1' ||
    typeof data.raw !== 'string' ||
    checksum(data.raw) !== data.checksum
  )
    throw Error('文件格式或校验不符')
  return decode(data.raw)
}
// A file: reload may see an empty partition or an older flush. Only
// recognise writes this entry made or has already superseded. A different
// tab, a manual edit and a corrupt primary keep their normal precedence.
export function fileCheckpoint(location, history) {
  if (location.protocol !== 'file:') return
  const path = location.pathname
  const entry = history.state?.teaRecovery
  const same = entry?.path === path && typeof entry.raw === 'string'
  const ancestors =
    same && Array.isArray(entry.writes) ? entry.writes.slice(-128) : []
  const key = 'tea1.write'
  let last, initialMark
  return {
    candidate: same ? entry.raw : undefined,
    conflict: same ? entry.conflict : undefined,
    read(db, current, previous) {
      // A departing document can finish a save after the browser has
      // already copied history.state for navigation. Remember the stamp
      // we opened with, but never trust it for recovery on this load.
      initialMark = current == null ? undefined : db.getItem(key)
      if (!same) return
      if (current === entry.raw) {
        // Reopening then leaving a paused shop must not mint a different
        // stamp for the same save after history has already been copied.
        if (initialMark && initialMark === ancestors.at(-1)) last = current
        return
      }
      if (current === null) return previous === null ? entry.raw : undefined
      const mark = initialMark
      if (
        mark &&
        ancestors.slice(0, -1).includes(mark) &&
        mark.endsWith('/' + checksum(current))
      )
        return entry.raw
    },
    write(raw, db, conflict) {
      if (raw === last) return
      const mark = Math.random().toString(36).slice(2) + '/' + checksum(raw)
      db.setItem(key, mark)
      // Only a successful subsequent save makes that observed stamp old.
      // An intervening tab writes a fresh nonce, even for identical JSON.
      if (
        initialMark &&
        /^[a-z0-9]{1,20}\/[0-9a-f]{1,8}$/.test(initialMark) &&
        !ancestors.includes(initialMark)
      )
        ancestors.push(initialMark)
      initialMark = undefined
      ancestors.push(mark)
      if (ancestors.length > 128) ancestors.splice(0, ancestors.length - 128)
      const teaRecovery = { path, raw, writes: ancestors }
      if (conflict && conflict !== raw) teaRecovery.conflict = conflict
      history.replaceState({ ...history.state, teaRecovery }, '')
      last = raw
    },
  }
}
export function openStore(db, checkpoint) {
  const primary = 'tea1',
    backup = 'tea1.previous',
    undo = 'tea1.beforeImport'
  let expected,
    valid = false,
    locked = false,
    notice = '',
    world,
    previous
  try {
    expected = db.getItem(primary)
    previous = db.getItem(backup)
  } catch {
    locked = true
    notice = '浏览器存储不可用 · 请在离开前导出进度'
  }
  if (!locked && (expected !== null || previous !== null)) {
    try {
      world = decode(expected)
      valid = true
    } catch {
      try {
        world = decode(previous)
        notice = '主存档异常 · 已恢复上一次备份'
      } catch {
        locked = true
        notice = '存档无法读取 · 已保留原件，本次临时游玩不会自动保存'
      }
    }
  }
  if (
    !locked &&
    checkpoint &&
    (valid || (previous === null && expected === null))
  ) {
    try {
      const raw = checkpoint.read(db, expected, previous)
      if (
        raw &&
        db.getItem(primary) === expected &&
        db.getItem(backup) === previous
      ) {
        const recovered = decode(raw)
        world = recovered
        notice = '离线存档未跟上 · 已恢复本页进度，请导出留存'
        try {
          if (valid) {
            db.setItem(backup, expected)
            previous = expected
          }
          db.setItem(primary, raw)
          expected = raw
          valid = true
        } catch {
          notice = '已恢复本页进度，存档写入失败 · 请导出留存'
        }
      }
    } catch {
      if (!valid) {
        locked = true
        notice = '本页恢复副本不可用 · 请导入备份，本次临时游玩不会自动保存'
      }
    }
  }
  // Do not guess which branch is newer. Keep the unmatched snapshot
  // available for export even after the next automatic save.
  // Keep the latest unresolved fork in this navigation entry only.
  // Never infer chronology from money, day or simulation time.
  let alternate, conflict
  for (const raw of [checkpoint?.candidate, checkpoint?.conflict]) {
    if (typeof raw !== 'string' || raw === expected) continue
    try {
      const other = decode(raw)
      const canonical = JSON.stringify(other)
      if (world && canonical === JSON.stringify(world)) continue
      alternate = other
      conflict = canonical
      break
    } catch {
      // Only offer a snapshot that passes the ordinary import checks.
    }
  }
  let beforeImport
  try {
    const saved = db.getItem(undo)
    if (saved) beforeImport = decode(saved)
  } catch {
    // A damaged manual fallback must never prevent normal play.
  }
  world ??= deliveredShop()
  let stopped = false
  const partial = '已存档，但本页恢复副本写入失败 · 请导出留存'
  function remember(raw) {
    try {
      checkpoint?.write(raw, db, conflict)
    } catch {
      return partial
    }
    return notice
  }
  function write(raw, importing = false) {
    if (stopped) return '已切换存档'
    if (locked && !importing) return notice
    let prior,
      staged = false
    try {
      if (db.getItem(primary) !== expected)
        return '其他页面已更新门店 · 本页停存，请导出或刷新'
      if (importing && !locked) {
        const current = JSON.stringify(world)
        if (current !== raw) {
          prior = db.getItem(undo)
          db.setItem(undo, current)
          staged = true
        }
      }
      if (raw === expected) return remember(raw)
      if (expected !== null && !valid) db.setItem('tea1.damaged', expected)
      if (valid && expected !== previous) {
        db.setItem(backup, expected)
        previous = expected
      }
      db.setItem(primary, raw)
      expected = raw
      valid = true
      return remember(raw)
    } catch {
      if (staged) {
        try {
          if (prior === null) db.removeItem(undo)
          else db.setItem(undo, prior)
        } catch {
          return '导入失败，载入前副本可能已变更 · 请导出当前进度'
        }
      }
      return '存档写入失败 · 请在离开前导出进度'
    }
  }
  return {
    world,
    alternate,
    beforeImport,
    notice,
    save: () => write(JSON.stringify(world)),
    replace(file) {
      const next = unpackSave(file)
      const raw = JSON.stringify(next)
      const result = write(raw, true)
      if (expected !== raw || (result !== notice && result !== partial))
        throw Error(result)
      stopped = true
    },
  }
}
