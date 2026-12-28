// Opt-in, local to this checkout. Only complete, successful subprocesses
// leave a receipt. The default verification always starts from scratch.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  readFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright'

export function progress() {
  if (!process.argv.includes('--resume')) return
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim()
  const tree = git('rev-parse', 'HEAD^{tree}')
  function clean() {
    if (
      git('status', '--porcelain') ||
      git('rev-parse', 'HEAD^{tree}') !== tree
    )
      throw Error(
        '断点续跑需要固定的干净工作区。改动期间可去掉 --resume 完整运行。',
      )
  }
  clean()
  const browser = process.env.CHROME || chromium.executablePath()
  const stamp = createHash('sha256')
    .update(JSON.stringify([process.cwd(), tree, process.version, browser]))
    .update(readFileSync(browser))
    .digest('hex')
  const dir = join(tmpdir(), 'tea-progress-' + stamp)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  console.log('验证断点', dir)
  const seen = new Set()
  return (name, args) => {
    if (seen.has(name)) throw Error('重复验证项 ' + name)
    seen.add(name)
    const path = join(dir, encodeURIComponent(name) + '.json')
    const receipt = JSON.stringify({ name, args })
    const passed = existsSync(path) && readFileSync(path, 'utf8') === receipt
    return {
      passed,
      done() {
        clean()
        const temp = path + '.' + process.pid
        writeFileSync(temp, receipt, { flag: 'wx' })
        renameSync(temp, path)
      },
    }
  }
}
