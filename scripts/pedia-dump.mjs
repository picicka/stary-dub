// Vypíše text encyklopedie (všechny záložky) tak, jak ji vidí hráč – ke kontrole znění.
// node scripts/pedia-dump.mjs aur [adresa] [složka na snímky]
import { chromium } from 'playwright'
const nation = process.argv[2] || 'aur', url = process.argv[3] || 'http://localhost:5173', shots = process.argv[4]
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.goto(url)
await page.waitForFunction(() => window.game?.isRunning)
await page.waitForTimeout(500)
await page.click('[data-a="m-new"]')
await page.click('[data-a="m-next"]')
await page.click(`[data-a="m-nation"][data-v="${nation}"]`)
await page.click('[data-a="m-start"]')
await page.waitForTimeout(700)
await page.click('[data-a="close"]')
for (const tab of ['guide', 'units', 'buildings', 'techs', 'nations', 'land', 'economy', 'war', 'diplo', 'world', 'keys']) {
  await page.evaluate(t => window.app.hud.showPedia(t), tab)
  await page.waitForTimeout(150)
  const text = await page.evaluate(() => document.querySelector('.pedia .pscroll').innerHTML.replace(/<img[^>]*>/g, '').replace(/<\/(p|li|h4|tr|div)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'))
  console.log(`\n===== ${tab}\n${text}`)
  if (shots) await page.screenshot({ path: `${shots}/${nation}-${tab}.png` })
}
if (errors.length) console.log('CHYBY:', errors)
await browser.close()
