import { isBuiltin } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

// Keep the embedded client out of the compiler. It is the exact offline page,
// including the lesson clips and the Three licence, never a local save.
export async function buildHost(offline) {
  const marker = '__TEA_OFFLINE_BYTES__'
  const bundle = await build({
    configFile: false,
    publicDir: false,
    define: { __TEA_PAGE__: JSON.stringify(marker) },
    ssr: { noExternal: ['ws'] },
    build: {
      ssr: 'serve.mjs',
      target: 'node22',
      write: false,
    },
  })
  const [host] = bundle.output
  if (
    bundle.output.length !== 1 ||
    host.type !== 'chunk' ||
    host.imports.some((name) => !isBuiltin(name)) ||
    host.dynamicImports.length ||
    host.code.split(marker).length !== 2
  )
    throw Error('联机主机仍有外部资源，请检查构建')
  const license = await readFile('node_modules/ws/LICENSE', 'utf8')
  const page = gzipSync(offline).toString('base64')
  await writeFile(
    'dist/双人开店.mjs',
    '// node 双人开店.mjs 或 node 双人开店.mjs --lan\n/* ws\n' +
      license +
      '*/\n' +
      host.code.replace(marker, page),
  )
}
