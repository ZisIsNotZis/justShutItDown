import {
  mkdtempSync,
  readdirSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

// One host per local world. Publish a populated directory in one rename.
// Another host can replace an empty directory, never a live owner's marker.
export function claimShop(file) {
  const lock = file + '.lock'
  const stage = mkdtempSync(lock + '-')
  const owner = String(process.pid)
  const occupied = () =>
    Error(
      '这份联机存档已有主机占用。请先停掉原主机，或用 TEA_SAVE 指定另一份存档。',
    )
  function remove(dir, marker) {
    if (marker) {
      try {
        unlinkSync(join(dir, marker))
      } catch (e) {
        if (e.code !== 'ENOENT') throw e
      }
    }
    try {
      rmdirSync(dir)
    } catch (e) {
      // A concurrent starter may already own the directory.
      if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(e.code)) throw e
    }
  }
  let acquired = false
  try {
    writeFileSync(join(stage, owner), '', { flag: 'wx' })
    let markers
    try {
      markers = readdirSync(lock)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
    if (markers) {
      if (markers.length) {
        const [pid] = markers
        if (markers.length !== 1 || !/^[1-9]\d*$/.test(pid)) throw occupied()
        let stale = false
        try {
          process.kill(Number(pid), 0)
        } catch (e) {
          stale = e.code === 'ESRCH'
        }
        if (!stale) throw occupied()
      }
      remove(lock, markers[0])
    }
    try {
      renameSync(stage, lock)
    } catch (e) {
      if (['EEXIST', 'ENOTEMPTY', 'EPERM'].includes(e.code)) throw occupied()
      throw e
    }
    acquired = true
    let released = false
    return () => {
      if (!released) {
        released = true
        remove(lock, owner)
      }
    }
  } finally {
    if (!acquired) remove(stage, owner)
  }
}
