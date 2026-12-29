import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  mkdtemp,
  writeFile,
  copyFile,
  rm,
  readFile,
  readdir,
} from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { coopStore } from '../../src/coop-store.js'

const dir = await mkdtemp(join(tmpdir(), '茶店 host-'))
const entry = join(dir, '店.mjs')
const file = join(dir, '老店 1.json')
const args = [entry, '--resume', file]
const env = {
  ...process.env,
  HOME: dir,
  USERPROFILE: dir,
  NODE_PATH: '',
  TEA_SAVE: '',
  TEA_HOST: '127.0.0.1',
  PORT: '0',
}
function reject(command, pattern, overrides) {
  const result = spawnSync(process.execPath, command, {
    cwd: dir,
    env: { ...env, ...overrides },
    timeout: 8000,
    encoding: 'utf8',
  })
  assert.equal(result.status, 1, result.stderr)
  assert.match(result.stderr, pattern)
}
let child
try {
  await copyFile(new URL('../../dist/双人开店.mjs', import.meta.url), entry)
  reject(args, /找不到原双人存档/)
  const old = coopStore(file)
  old.world.money = 47.25
  assert.ok(old.save())
  await writeFile(file, '{"day":')
  reject([entry, '--resume', file + '.bak'], /主档路径/)
  child = spawn(process.execPath, args, {
    cwd: dir,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 20000,
  })
  let warnings = '',
    output = ''
  child.stderr.on('data', (data) => {
    warnings += data
  })
  for await (const data of child.stdout) {
    output += data
    if (output.includes('席位2 ')) break
  }
  const port = output.match(/127\.0\.0\.1:(\d+)/)?.[1]
  assert.ok(port, warnings)
  reject(args, /已有主机占用/)
  reject([entry], /端口已被占用/, { PORT: port })
  const expected = await readFile(
    new URL('../../dist/你还是关店吧.html', import.meta.url),
  )
  for (const encoding of ['gzip', 'identity']) {
    const res = await fetch('http://127.0.0.1:' + port, {
      headers: { 'accept-encoding': encoding },
    })
    assert.equal(
      res.headers.get('content-encoding'),
      encoding === 'gzip' ? 'gzip' : null,
    )
    assert.ok(expected.equals(Buffer.from(await res.arrayBuffer())))
  }
  const end = once(child, 'close')
  child.kill('SIGINT')
  assert.equal((await end)[0], 0)
  assert.match(warnings, /已恢复/)
  assert.equal(JSON.parse(await readFile(file)).money, 47.25)
  const damaged = (await readdir(dir)).find((name) =>
    name.includes('.damaged-'),
  )
  assert.equal(await readFile(join(dir, damaged), 'utf8'), '{"day":')
  await writeFile(file, 'bad')
  await writeFile(file + '.bak', 'bad backup')
  reject(args, /均无法恢复/)
  assert.equal(await readFile(file, 'utf8'), 'bad')
  assert.equal(await readFile(file + '.bak', 'utf8'), 'bad backup')
  console.log('单文件主机 · 旧档恢复、保留原件、锁与端口冲突、页面字节一致')
} finally {
  if (child && child.exitCode == null && child.signalCode == null) {
    const end = once(child, 'close')
    child.kill()
    await end
  }
  await rm(dir, { recursive: true, force: true })
}
