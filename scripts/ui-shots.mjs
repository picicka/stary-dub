// Snímky menu v několika velikostech okna + kontrola, že po otevření má něco fokus a nic nepřetéká.
// Použití: node scripts/ui-shots.mjs [url] [výstupní složka]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const url = process.argv[2] || 'http://localhost:5173'
const out = process.argv[3] || 'shots/ui'
mkdirSync(out, { recursive: true })
const sizes = [[1440, 900], [1280, 720], [2560, 1080]]
const browser = await chromium.launch()
const problems = []
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  const tag = `${w}x${h}`
  const check = async name => {
    await page.waitForTimeout(250)
    await page.screenshot({ path: `${out}/${name}-${tag}.png` })
    const r = await page.evaluate(() => {
      const a = document.activeElement
      const box = document.querySelector('#modal:not(.hidden) .modalbox')
      const over = box ? [...box.querySelectorAll('.btn, .seg, p, span')].filter(e => { const b = e.getBoundingClientRect(), m = box.getBoundingClientRect(); return b.width && (b.right > m.right + 1 || b.left < m.left - 1) }).length : 0
      return { focus: a && a !== document.body ? (a.getAttribute('data-a') || a.tagName) : '', over, hscroll: document.documentElement.scrollWidth > innerWidth }
    })
    if (!r.focus) problems.push(`${name} ${tag}: nic nemá fokus`)
    if (r.over) problems.push(`${name} ${tag}: ${r.over} prvků přetéká z okna`)
    console.log(name, tag, JSON.stringify(r))
  }
  await page.goto(url)
  await page.waitForFunction(() => window.game?.isRunning)
  await page.waitForTimeout(500)
  await check('titul')
  await page.click('[data-a="settings"]')
  await check('nastaveni')
  await page.keyboard.press('Escape')
  await page.click('[data-a="m-new"]')
  await page.keyboard.press('ArrowDown')
  await check('nova-hra')
  await page.click('[data-a="m-next"]')
  await page.click('[data-a="m-nation"]')
  await page.click('[data-a="m-start"]')
  await page.waitForTimeout(700)
  await page.click('[data-a="close"]').catch(() => {})
  await page.evaluate(() => window.app.hud.showGameMenu())
  await check('menu-ve-hre')
  // Klávesnice: přepnutí volby nesmí odnést fokus jinam a šipky ani Tab nesmějí utéct z okna.
  await page.focus('#modal [data-a="grid"]')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  const kept = await page.evaluate(() => document.activeElement?.getAttribute('data-a'))
  if (kept !== 'grid') problems.push(`menu-ve-hre ${tag}: po přepnutí mřížky má fokus „${kept}“`)
  for (const key of ['ArrowDown', 'Tab']) {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press(key)
      if (!(await page.evaluate(() => !!document.activeElement?.closest('#modal')))) { problems.push(`menu-ve-hre ${tag}: ${key} vyvedl fokus z okna`); break }
    }
  }
  await page.close()
}
await browser.close()
if (problems.length) { console.log('\nPROBLÉMY:\n' + problems.join('\n')); process.exit(1) }
