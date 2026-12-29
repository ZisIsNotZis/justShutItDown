import { claimShop } from '../../src/coop-lock.js'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { coopStore } from '../../src/coop-store.js'
import { lanAddresses } from '../../src/coop-address.js'
import { stagedStrip } from '../../tools/strip-fixture.mjs'
import { room } from '../../src/coop.js'
import { act } from '../../src/shop.js'

function shift(t) {
  const dir = mkdtempSync(join(tmpdir(), 'tea-storage-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return join(dir, 'shift.json')
}
const read = (path) => readFileSync(path, 'utf8')

test('可信内网只列本机私有 IPv4，排除回环、重复、链路本地及公网地址', () => {
  const interfaces = {
    a: [
      '10.1.1.1',
      '172.16.0.1',
      '172.31.0.1',
      '192.168.9.4',
      '192.168.9.4',
      '127.0.0.1',
      '172.32.0.1',
      '172.15.0.1',
      '169.254.0.1',
      '192.0.2.9',
      '::1',
    ].map((address) => ({ address })),
    b: [{ internal: true, address: '10.0.1.2' }],
  }
  assert.deepEqual(
    lanAddresses(interfaces).map((c) => c.address),
    ['10.1.1.1', '172.16.0.1', '172.31.0.1', '192.168.9.4'],
  )
})
test('主档截断时恢复上一次真实双手、签序、订单和站位，重复停表不挤掉备份', (t) => {
  const file = shift(t)
  const s = room(stagedStrip())
  s.partner.hands[1] = { tea: 205 }
  s.positions[1].x = 2.2
  writeFileSync(file, JSON.stringify(s))
  const store = coopStore(file)
  act(store.world, '排签3', 0)
  assert.ok(store.save())
  const prior = read(file)
  act(store.world, '排签4', 0)
  assert.ok(store.save())
  assert.ok(store.save())
  assert.equal(read(file + '.bak'), prior)
  writeFileSync(file, '{"partner":')
  const next = coopStore(file)
  assert.equal(next.recovered, true)
  assert.equal(next.world.partner.hands[1].tea, 205)
  assert.equal(next.world.positions[1].x, 2.2)
  assert.equal(next.world.hands[1].strip[0].n, 2)
  assert.equal(next.world.slots[3].label.n, 1)
  assert.equal(next.world.book.queue[0].qty, 5)
  assert.ok(next.save())
  assert.equal(read(file + '.bak'), prior)
  const damaged = readdirSync(join(file, '..')).find((n) =>
    n.includes('.damaged-'),
  )
  assert.equal(read(join(file, '..', damaged)), '{"partner":')
  assert.equal(coopStore(file).recovered, false)
})
test('首存即有备份，主档缺失也不新开；两份都坏则拒绝覆盖', (t) => {
  const file = shift(t)
  const s = coopStore(file)
  s.world.money = 15
  assert.ok(s.save())
  rmSync(file)
  const recovered = coopStore(file)
  assert.ok(recovered.recovered)
  assert.equal(recovered.world.money, 15)
  writeFileSync(file, 'null')
  writeFileSync(file + '.bak', '{}')
  assert.throws(() => coopStore(file), /无法恢复/)
  assert.equal(read(file), 'null')
  assert.equal(read(file + '.bak'), '{}')
})
test('写入受阻时旧档可用，解除后直接保存内存最新状态', (t) => {
  const file = shift(t)
  const s = coopStore(file)
  assert.ok(s.save())
  const old = read(file)
  mkdirSync(file + '.tmp')
  s.world.money = 1
  assert.equal(s.save(), false)
  assert.ok(s.failure)
  assert.equal(read(file), old)
  rmSync(file + '.tmp', { recursive: true })
  s.world.money = 9
  assert.ok(s.save())
  assert.ok(!s.failure)
  assert.equal(coopStore(file).world.money, 9)
  assert.equal(read(file + '.bak'), old)
})

test('失效时限和损坏席位不能成为新主档，上一班仍能继续', (t) => {
  const file = shift(t)
  const store = coopStore(file)
  assert.ok(store.save())
  const s = store.world
  s.book.queue.push({ due: NaN })
  assert.equal(store.save(), false)
  s.book.queue.pop()
  s.positions[0].z = NaN
  assert.equal(store.save(), false)
  assert.ok(Number.isFinite(coopStore(file).world.positions[0].z))
})

test('同一店只准一个主机写入，停服可再次开店，其他店互不占位', (t) => {
  const file = shift(t)
  const stop = claimShop(file)
  assert.throws(() => claimShop(file), /已有主机/)
  const other = claimShop(file + '2')
  stop()
  const reopen = claimShop(file)
  stop()
  assert.throws(() => claimShop(file), /已有主机/)
  assert.throws(() => claimShop(file + '2'), /已有主机/)
  reopen()
  other()
  assert.ok(!existsSync(file + '.lock'))
})

test('主机进程异常结束后，重开自动接管遗留占位', (t) => {
  const file = shift(t)
  const mod = new URL('../../src/coop-lock.js', import.meta.url)
  const child = spawnSync(process.execPath, [
    '--input-type=module',
    '-e',
    'import {claimShop} from ' +
      JSON.stringify(mod.href) +
      ';claimShop(process.argv[1])',
    file,
  ])
  assert.equal(child.status, 0)
  assert.ok(existsSync(file + '.lock'))
  const release = claimShop(file)
  release()
  assert.ok(!existsSync(file + '.lock'))
})
