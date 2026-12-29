import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, packSave, unpackSave, fileCheckpoint } from '../../src/saves.js'
import { tick } from '../../src/shop.js'
function memory() {
  const data = new Map()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  }
}
test('restore last working shift and preserve broken primary', () => {
  const db = memory(),
    a = openStore(db)
  tick(a.world, 3)
  a.save()
  tick(a.world, 1)
  a.save()
  db.setItem('tea1', '{')
  const b = openStore(db)
  assert.match(b.notice, /恢复/)
  assert.equal(b.world.time, 3)
  b.save()
  assert.equal(db.getItem('tea1.damaged'), '{')
  assert.equal(openStore(db).world.time, 3)
})
test('unreadable storage remains untouched until explicit import', () => {
  const db = memory()
  db.setItem('tea1', '{}')
  db.setItem('tea1.previous', 'broken')
  const a = openStore(db)
  assert.match(a.save(), /临时/)
  assert.equal(db.getItem('tea1'), '{}')
  a.replace(packSave(a.world))
  assert.equal(openStore(db).notice, '')
  assert.match(openStore(null).save(), /不可用/)
})
test('stale tabs cannot save or import over newer work', () => {
  const db = memory(),
    a = openStore(db),
    b = openStore(db)
  tick(a.world, 5)
  a.save()
  assert.match(b.save(), /其他页面/)
  assert.throws(() => b.replace(packSave(b.world)), /其他页面/)
  assert.equal(openStore(db).world.time, 5)
})
test('failed write retries and pagehide after replacement leaves imported world intact', () => {
  const db = memory(),
    a = openStore(db)
  a.save()
  const file = packSave(a.world)
  tick(a.world, 6)
  const write = db.setItem
  db.setItem = () => {
    throw Error()
  }
  assert.match(a.save(), /失败/)
  db.setItem = write
  a.save()
  assert.equal(openStore(db).world.time, 6)
  assert.throws(() => a.replace(file.replace('money', 'moNey')))
  assert.throws(() => unpackSave(packSave({})))
  a.replace(file)
  a.save()
  assert.equal(openStore(db).world.time, 0)
  assert.equal(JSON.parse(db.getItem('tea1.previous')).time, 6)
})

test('缺失交付时刻的班次拒绝导入，自动恢复上一份并保留损坏原文', () => {
  const db = memory()
  const a = openStore(db)
  a.save()
  tick(a.world, 1)
  a.save()
  const s = a.world
  s.phase = 'service'
  s.book.queue = [{ id: 1, left: 1, qty: 1 }]
  const broken = JSON.stringify(s)
  db.setItem('tea1', broken)
  assert.throws(() => unpackSave(packSave(s)), /订单时间/)
  assert.throws(() => tick(s, 1), /订单事件时间/)
  const b = openStore(db)
  assert.match(b.notice, /恢复/)
  b.save()
  assert.equal(db.getItem('tea1.damaged'), broken)
  assert.deepEqual(b.world.book.queue, [])
})

test('离线刷新两份存档都缺失才从同一路径恢复，恢复后立即回填，保留试做摘要', () => {
  const page = { protocol: 'file:', pathname: '/茶店.html' }
  const history = {
    state: { lastTrial: '第一杯' },
    replaceState(state) {
      this.state = state
    },
  }
  const checkpoint = fileCheckpoint(page, history)
  const db = memory()
  const a = openStore(db, checkpoint)
  tick(a.world, 18)
  a.save()
  const missing = memory()
  const b = openStore(missing, fileCheckpoint(page, history))
  assert.equal(b.world.time, 18)
  assert.match(b.notice, /已恢复本页/)
  assert.equal(JSON.parse(missing.getItem('tea1')).time, 18)
  assert.equal(history.state.lastTrial, '第一杯')
  assert.equal(fileCheckpoint({ protocol: 'https:' }, history), undefined)
  assert.equal(
    fileCheckpoint({ ...page, pathname: '/其他' }, history).read(),
    undefined,
  )
  const disk = openStore(db)
  tick(disk.world, 12)
  disk.save()
  assert.equal(openStore(db, checkpoint).world.time, 30)
  db.setItem('tea1', '{')
  db.setItem('tea1.previous', '{')
  assert.match(openStore(db, checkpoint).notice, /无法读取/)
  assert.equal(db.getItem('tea1'), '{')
})

test('另一页抢先写入不更新本页副本，历史不可写也不能让旧页面覆盖已导入进度', () => {
  const db = memory()
  let snapshot
  const checkpoint = {
    read() {},
    write(raw) {
      snapshot = raw
    },
  }
  const a = openStore(db, checkpoint)
  a.save()
  const saved = snapshot
  const b = openStore(db)
  tick(b.world, 20)
  b.save()
  tick(a.world, 8)
  assert.match(a.save(), /其他页面/)
  assert.equal(snapshot, saved)
  const c = openStore(db, {
    write() {
      throw Error('quota')
    },
  })
  assert.match(c.save(), /副本写入失败/)
  c.replace(packSave(a.world))
  assert.match(c.save(), /已切换/)
  assert.equal(openStore(db).world.time, 8)
})

test('同一文件读到旧刷盘时恢复新进度，其他页面的写入或手改优先', () => {
  const page = { protocol: 'file:', pathname: '/茶店.html' }
  const history = {
    replaceState(state) {
      this.state = structuredClone(state)
    },
  }
  const db = memory()
  const reopen = () => openStore(db, fileCheckpoint(page, history))
  const a = reopen()
  tick(a.world, 4)
  a.save()
  const old = db.getItem('tea1')
  const mark = db.getItem('tea1.write')
  tick(a.world, 10)
  a.save()
  db.setItem('tea1', old)
  db.setItem('tea1.write', mark)
  const recovered = reopen()
  assert.equal(recovered.world.time, 14)
  assert.equal(db.getItem('tea1.previous'), old)
  db.setItem('tea1', JSON.stringify({ ...JSON.parse(old), money: 200 }))
  assert.equal(reopen().world.money, 200)
  db.setItem('tea1', old)
  db.setItem('tea1.write', 'outside')
  assert.equal(reopen().world.time, 4)
})

test('导航复制历史后旧页最后一写才落盘，先读它，新页保存后再见同一写入才恢复', () => {
  const page = { protocol: 'file:', pathname: '/茶店.html' }
  const history = {
    replaceState(state) {
      this.state = structuredClone(state)
    },
  }
  const db = memory()
  const reopen = () => openStore(db, fileCheckpoint(page, history))
  const old = reopen()
  old.save()
  const unchanged = db.getItem('tea1.write')
  reopen().save()
  assert.equal(db.getItem('tea1.write'), unchanged)
  const captured = history.state
  old.world.money = 31
  old.save()
  const raw = db.getItem('tea1')
  const stamp = db.getItem('tea1.write')
  history.state = captured
  const next = reopen()
  assert.equal(next.world.money, 31)
  next.world.money = 44
  next.save()
  db.setItem('tea1', raw)
  db.setItem('tea1.write', stamp)
  assert.equal(reopen().world.money, 44)
  db.setItem('tea1', raw)
  db.setItem('tea1.write', 'distinct/' + stamp.split('/')[1])
  assert.equal(reopen().world.money, 31)
})

test('同一文件的未知写入保留两份进度，自动保存不篡改可导出的副本', () => {
  const page = { protocol: 'file:', pathname: '/茶店.html' }
  const history = {
    replaceState(state) {
      this.state = structuredClone(state)
    },
  }
  const db = memory()
  const reopen = () => openStore(db, fileCheckpoint(page, history))
  const a = reopen()
  a.world.money = 31
  a.save()
  const b = openStore(db)
  b.world.money = 45
  b.save()
  const next = reopen()
  assert.equal(next.world.money, 45)
  assert.equal(next.alternate.money, 31)
  next.world.money = 46
  next.save()
  assert.equal(next.alternate.money, 31)
  const again = reopen()
  assert.equal(again.alternate.money, 31)
  again.save()
  assert.equal(reopen().alternate.money, 31)
  assert.equal(openStore(db).world.money, 46)
  assert.equal(
    openStore(db, fileCheckpoint({ ...page, pathname: '/别店' }, history))
      .alternate,
    undefined,
  )
})

test('恢复冲突副本后不再重复提示，保留被替换进度，可反向撤销', () => {
  const page = { protocol: 'file:', pathname: '/茶店.html' }
  const history = {
    replaceState(state) {
      this.state = structuredClone(state)
    },
  }
  const db = memory()
  const reopen = () => openStore(db, fileCheckpoint(page, history))
  const first = reopen()
  first.world.money = 44
  first.save()
  const other = openStore(db)
  other.world.money = 30
  other.save()
  const incoming = reopen()
  incoming.world.money = 29
  incoming.save()
  const next = reopen()
  next.replace(packSave(next.alternate))
  const back = reopen()
  assert.equal(back.world.money, 44)
  assert.equal(back.alternate, undefined)
  assert.equal(back.beforeImport.money, 29)
  back.replace(packSave(back.beforeImport))
  assert.equal(reopen().world.money, 29)
  assert.equal(reopen().beforeImport.money, 44)
})

test('载入前保留手上最新进度，跨自动保存、刷新、重复载入和写入失败', () => {
  const db = memory()
  const a = openStore(db)
  const file = packSave(a.world)
  tick(a.world, 3)
  a.save()
  tick(a.world, 2)
  a.replace(file)
  const b = openStore(db)
  assert.equal(b.beforeImport.time, 5)
  b.replace(file)
  const c = openStore(db)
  for (let i = 0; i < 4; i++) {
    tick(c.world, 2)
    c.save()
  }
  const d = openStore(db)
  assert.equal(d.beforeImport.time, 5)
  const write = db.setItem
  for (const key of ['tea1.beforeImport', 'tea1']) {
    db.setItem = (k, v) => {
      if (k === key) throw Error('quota')
      write(k, v)
    }
    assert.throws(() => d.replace(file), /失败/)
    assert.equal(openStore(db).beforeImport.time, 5)
    assert.equal(openStore(db).world.time, 8)
  }
  db.setItem = write
  d.replace(packSave(d.beforeImport))
  assert.equal(openStore(db).world.time, 5)
  assert.equal(openStore(db).beforeImport.time, 8)
})
