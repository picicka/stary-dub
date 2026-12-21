// Snímky divů hvozdu ve hře: připraví uloženou hru s divy kolem hlavního sídla (hotové, jeden vypleněný, jedno staveniště),
// nahraje ji do běžící hry (npm run dev) a vyfotí mapu v létě i v zimě, nabídku staveb, strom výzkumu a tabulku skóre.
// Použití: node scripts/divy-shots.mjs [url] [výstupní složka]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const url = process.argv[2] || 'http://localhost:5173'
const out = process.argv[3] || 'shots/divy'
mkdirSync(out, { recursive: true })
const { createGame, serialize } = await import('../src/game/state.ts')
const R = await import('../src/game/rules.ts')
const M = await import('../src/game/marvel.ts')
const { hexDist } = await import('../src/game/hex.ts')
const { MARVEL_IDS, TECHS } = await import('../src/game/data.ts')
const { SAVE_VERSION } = await import('../src/game/state.ts')

// all = všech šestnáct hotových a žádný vypleněný (zimní snímek); jinak čtrnáct hotových, jeden vypleněný a staveniště.
function save(turn, all = false) {
  const s = createGame('aur', 'normal', 'valley', 7, 0, [], { nations: 3 })
  const c = R.foundCity(s, R.unitsOf(s, 0).find(u => u.type === 'settler'))
  s.players[0].techs = Object.keys(TECHS).filter(t => t !== 'empire' && t !== 'calendar' && t !== 'banking')
  c.pop = 9
  for (const [x, y] of R.tilesWithin(s, c.x, c.y, 3)) { const t = s.tiles[R.idx(s, x, y)]; if (t.t !== 'mountain' && !R.isWater(t)) { t.owner = 0; t.city = c.id; t.res = null; t.special = null } }
  const free = R.tilesWithin(s, c.x, c.y, 3).map(([x, y]) => R.idx(s, x, y)).filter(i => s.tiles[i].city === c.id && i !== R.idx(s, c.x, c.y) && !R.unitsAt(s, i % s.W, (i / s.W) | 0).length)
  // Všech šestnáct kolem sídla (dva kruhy), aby se vešly do záběru pod horní lištu.
  if (all) free.sort((a, b) => hexDist(a % s.W, (a / s.W) | 0, c.x, c.y) - hexDist(b % s.W, (b / s.W) | 0, c.x, c.y))
  // Čtrnáct hotových divů (jeden vypleněný), jeden rozestavěný, jeden zbývá v nabídce.
  const done = all ? [...MARVEL_IDS] : MARVEL_IDS.filter(id => id !== 'honey' && id !== 'mound')
  done.forEach((id, k) => { const i = free[k]; const t = s.tiles[i]; t.imp = null; t.forest = false; (s.marvels ??= []).push({ id, tile: i, by: 0, turn: 1, ...(id === 'machine' && !all ? { ruin: true } : {}) }) })
  const site = free[done.length]; Object.assign(s.tiles[site], { t: 'grass', forest: false, imp: null })
  if (!all) { const err = R.enqueue(s, c, { kind: 'building', id: 'honey', tile: site }, true); if (err) throw new Error(err) }
  c.prod = 60
  const plains = free[done.length + 1]; Object.assign(s.tiles[plains], { t: 'plains', forest: false, imp: null })
  s.turn = turn
  // Oznámení o cizím divu a o prohraném závodě: obě nesou ikonu divu.
  R.note(s, 0, 'Lišky dostavěli div hvozdu: Soví hnízdo u\u00a0sídla Liščí Nora.', 'info', c.x, c.y, 'b_owlnest')
  R.note(s, 0, 'Jantarová síň: div dostavěl rod Vydry dřív než vy. Rozestavěná stavba v\u00a0sídle Velká Hráz je zrušena.', 'bad', c.x, c.y, 'b_amber')
  R.assignWorkers(s, c)
  for (const p of s.players) R.updateVisibility(s, p.id)
  return { json: serialize(s), names: done.map(id => id) }
}
const KEY = 'stary-dub-save-v' + SAVE_VERSION
const browser = await chromium.launch()
for (const [tag, turn] of [['leto', 12], ['leto-vse', 32], ['podzim', 17], ['zima', 22], ['jaro', 27]]) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const { json } = save(turn, tag !== 'leto')
  await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); localStorage.setItem('stary-dub-hints', '0') }, [KEY, json])
  await page.goto(url)
  await page.waitForSelector('[data-a="m-continue"]', { timeout: 20000 })
  await page.click('[data-a="m-continue"]')
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `${out}/mapa-${tag}.png` })
  if (tag === 'leto') await page.screenshot({ path: `${out}/oznameni.png`, clip: { x: 0, y: 40, width: 480, height: 200 } })
  // Přiblížení kolečkem nad středem okna.
  await page.mouse.move(800, 500)
  for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(150) }
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${out}/mapa-${tag}-zblizka.png` })
  if (tag === 'leto') {
    // Klik na sídlo uprostřed okna: panel sídla s nabídkou staveb.
    await page.mouse.click(800, 500)
    await page.waitForTimeout(500)
    await page.mouse.click(800, 500)
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/sidlo.png` })
    await page.keyboard.press('Escape')
    await page.keyboard.press('t')
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/vyzkum.png` })
    const card = page.locator('.tech', { hasText: 'Řemeslné tlupy' }).first()
    if (await card.count()) { await card.hover(); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/vyzkum-bublina.png` }) }
    await page.keyboard.press('Escape')
    const st = page.locator('.stat[data-tip="Skóre"]')
    if (await st.count()) { await st.hover(); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/skore.png` }) }
  }
  console.log(tag, errors.length ? `CHYBY: ${errors.slice(0, 5).join(' | ')}` : 'bez chyb v konzoli')
  await page.close()
}
await browser.close()
