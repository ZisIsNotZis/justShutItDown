import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const page = await browser.newPage()
  await page.goto('http://localhost:5173/')
  const result = await page.evaluate(async () => {
    const { sticker } = await import('/src/paper.js')
    const sheet = document.createElement('canvas')
    sheet.width = 3 * 256
    sheet.height = 2 * 160
    const label = { id: 18, n: 2, qty: 5, drink: 'latte', ice: true, sugar: 0 }
    const create = () => {
      const canvas = document.createElement('canvas')
      let mesh
      const show = sticker({ add: (m) => (mesh = m) }, 0, 0, 0, 1, canvas)
      return { show, canvas, map: mesh.material.map }
    }
    const target = create()
    const cases = [
      {},
      { sugar: 1 },
      { ice: false },
      { drink: 'boba' },
      { extraPearls: true },
      { qty: 8 },
      { void: true },
      { void: false, amended: true },
    ]
    return {
      checks: cases.map((change, i) => {
        Object.assign(label, change)
        const fresh = create()
        fresh.show(label)
        target.show(label)
        if (i < 6)
          sheet
            .getContext('2d')
            .drawImage(target.canvas, (i % 3) * 256, Math.floor(i / 3) * 160)
        const version = target.map.version
        target.show(null)
        target.show({ ...label, at: 1 })
        return (
          target.canvas.toDataURL() === fresh.canvas.toDataURL() &&
          target.map.version === version
        )
      }),
      image: sheet.toDataURL(),
    }
  })
  console.log(result.checks)
  await writeFile(
    'cup-ink.png',
    Buffer.from(result.image.split(',')[1], 'base64'),
  )
  assert.ok(result.checks.every(Boolean))
} finally {
  await browser.close()
}
