// Publish only the browser game. The host and save samples stay in the ZIP.
import { build } from 'vite'
import { copyFile, readFile, writeFile } from 'node:fs/promises'

const outDir = 'pages-dist'
await build({ base: './', build: { outDir } })
const entry = outDir + '/index.html'
const html = await readFile(entry, 'utf8')
if (!html.includes('src="./assets/')) throw Error('网页入口缺少相对资源路径')
await writeFile(entry, html.replace('<title>', '<link rel="icon" href="./shop-icon.svg"><title>'))
await copyFile('docs/images/shop-icon.svg', outDir + '/shop-icon.svg')
await writeFile(outDir + '/.nojekyll', '')
