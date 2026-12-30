// Obrázky do README: počítač odehraje partii do daného tahu a hra ji vyfotí (mapa, leporelo, sídlo, výzkum, rody).
// Potřebuje běžící `npm run dev`.  node scripts/readme-shots.mjs [url] [složka=docs/readme] [tah=90] [rod=sylv]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { createGame, endTurn, serialize } from '../src/game/state.ts'
import { aiTurn } from '../src/game/ai.ts'
import { citiesOf, drainEvents } from '../src/game/rules.ts'

const url = process.argv[2] || 'http://localhost:5173'
const out = process.argv[3] || 'docs/readme'
const until = +(process.argv[4] || 90)
const s = createGame(process.argv[5] || 'sylv', 'normal', 'valley', 7)
while (!s.over && s.turn < until) { aiTurn(s, 0); endTurn(s); drainEvents() }
if (s.over) throw new Error(`Partie skončila už v tahu ${s.turn}, zkuste nižší tah.`)
const cap = citiesOf(s, 0)[0]

mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
  const shot = async name => { await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}.jpg`, quality: 88 }); console.log(`${out}/${name}.jpg`) }
  await page.addInitScript(([key, save]) => { localStorage.setItem(key, save); localStorage.setItem('stary-dub-fine', '1') }, [`stary-dub-save-v${s.version}`, serialize(s)])
  await page.goto(url)
  await page.waitForFunction(() => window.game?.isRunning, null, { timeout: 15000 })
  await page.click('[data-a="m-continue"]')
  // Myš na lištu a bubliny pryč, jinak ve snímku zůstane bublina a kurzor pole.
  await page.mouse.move(3, 3)
  await page.addStyleTag({ content: '#tooltip { display: none !important }' })
  await page.waitForTimeout(900)
  const view = (zoom, tilted) => page.evaluate(([x, y, zoom, tilted]) => {
    const app = window.app, h = app.hud
    for (let k = 0; k < 6 && h.modalOpen; k++) h.closeModal()
    app.openCity(null); app.select(null); app.scene.setTilted(tilted); app.scene.syncAll()
    app.scene.zoomBy(zoom - app.scene.zoom); app.scene.centerOn(x, y, false); h.render()
  }, [cap.x, cap.y, zoom, tilted])
  await view(3, false); await shot('mapa')
  await view(3, true); await shot('leporelo')
  await view(3, false)
  await page.evaluate(id => { const app = window.app; app.openCity(app.state.cities.find(c => c.id === id), true) }, cap.id); await shot('sidlo')
  await page.evaluate(() => { window.app.openCity(null); window.app.hud.showTech() }); await shot('vyzkum')
  await page.evaluate(() => window.app.hud.showPedia('nations')); await shot('rody')
} finally { await browser.close() }
