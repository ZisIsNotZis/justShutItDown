import { buildHost } from './build-host.mjs'
import { lessons } from '../src/lessons.js'
import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Both launch paths run the same production JS. Fail loudly if the bundle
// acquires external files that a copied offline page would silently lose.
await build()
const html = await readFile('dist/index.html', 'utf8')
const entry =
  /<script type="module" crossorigin src="\/(assets\/[\w.-]+\.js)"><\/script>/
const match = html.match(entry)
if (!match) throw Error('没有找到单机入口')
let js = await readFile('dist/' + match[1], 'utf8')
const media = new Set(js.match(/\/assets\/[\w.-]+\.webm/g) ?? [])
if (
  media.size !== lessons.length ||
  new Set(lessons.map((l) => l.id)).size !== lessons.length
)
  throw Error('找不到实操课录像')
for (const path of media) {
  const video = await readFile('dist' + path)
  js = js.replaceAll(path, 'data:video/webm;base64,' + video.toString('base64'))
}
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const shell = html.replace(entry, '')
if (
  /(?:src|href)=["']\/|<script[^>]*\bsrc=/i.test(shell) ||
  /import\s*\(|<\/script/i.test(js)
)
  throw Error('离线页需要重新核对资源引用')
const offline = shell.replace(
  '</html>',
  () =>
    '<script type="module">\n/* Three.js\n' +
    license +
    '*/\n' +
    js +
    '\n</script>\n</html>',
)
await writeFile('dist/你还是关店吧.html', offline)
await buildHost(offline)

// Export the same opening state as the long browser replay. No browser
// starts in export mode. Never collect arbitrary saves from the output dir.
await mkdir('dist/验收', { recursive: true })
execFileSync(process.execPath, [
  fileURLToPath(new URL('../tests/browser/check-large-rush.mjs', import.meta.url)),
  '100', '--joint', '--staff', '3', '--prep', '--lift', '--close',
  '--dispatch', '--peels', '--near', '--export-start',
], { cwd: 'dist/验收', stdio: 'inherit' })
const pack = zipSync({
  '你还是关店吧.html': await readFile('dist/你还是关店吧.html'),
  '双人开店.mjs': await readFile('dist/双人开店.mjs'),
  '开店前读我.txt': await readFile('开店前读我.txt'),
  '验收/双百杯开工.json': await readFile('dist/验收/双百杯开工.json'),
}, { mtime: new Date(2000, 0, 1) })
await writeFile('dist/你还是关店吧-试玩.zip', pack)
