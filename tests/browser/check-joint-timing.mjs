import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const queue =
  process.argv.length > 2
    ? process.argv.slice(2)
    : ['0', '0.003', '0.016', '0.05']
const root = await mkdtemp(join(tmpdir(), 'tea-timing-'))
console.log(root)
async function worker() {
  while (queue.length) {
    const offset = queue.shift()
    const cwd = await mkdtemp(join(root, 'run-'))
    const child = spawn(
      process.execPath,
      [
        join(process.cwd(), 'tests/browser/check-large-rush.mjs'),
        '100',
        ...'--joint --staff 3 --prep --lift --close --dispatch --peels --near --rail --look --wide --stage --restock --carry --left-row --clean-rows --offset'.split(
          ' ',
        ),
        offset,
      ],
      {
        cwd,
        env: {
          ...process.env,
          TEA_TEST_URL: 'http://127.0.0.1:' + server.httpServer.address().port,
        },
      },
    )
    let log = ''
    for (const output of [child.stdout, child.stderr])
      output.on('data', (c) => (log += c))
    const [code] = await once(child, 'close')
    await writeFile(join(cwd, 'run.log'), log)
    console.log(
      offset,
      cwd,
      code,
      code
        ? log.slice(-420)
        : log.split('\n').find((x) => x.startsWith('计时结果')),
    )
    if (code !== 0 || !log.includes('计时结果 ')) process.exitCode = 1
  }
}
try {
  await Promise.all([worker(), worker()])
} finally {
  await server.close()
}
