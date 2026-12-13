// Projde všechna menu a okna hry a u každého zkontroluje pravidla ze skillu game-ui-ux:
// fokus po otevření, fokus neuteče z okna, nic nepřetéká, písmo aspoň 18 px, kontrast textu aspoň 4,5 : 1
// a klikací prvky dosažitelné klávesnicí. Ke každému zobrazení uloží snímek.
// Použití: node scripts/ui-audit.mjs [url] [výstupní složka] [--turns N]
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const args = process.argv.slice(2).filter(a => !a.startsWith('--'))
const url = args[0] || 'http://localhost:5173'
const out = args[1] || 'shots/audit'
const turns = Number(process.argv[process.argv.indexOf('--turns') + 1]) || 70
mkdirSync(out, { recursive: true })
const sizes = [[1920, 1080], [1280, 720]]
const browser = await chromium.launch()
const report = []

/** Měření jednoho zobrazení v prohlížeči. `sel` je vrstva, která má držet fokus (okno, nebo úvodní menu), null = herní plocha. */
const measure = (sel) => {
  const layer = sel ? document.querySelector(sel) : document.querySelector('#ui')
  if (!layer) return { missing: true }
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }
  const name = e => { const c = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : ''; const p = e.parentElement; const pc = p && typeof p.className === 'string' ? p.className.trim().split(/\s+/)[0] : ''; return `${pc ? '.' + pc + ' ' : ''}${e.tagName.toLowerCase()}${c ? '.' + c : ''}` }
  const rgb = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[, /]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined || Number.isNaN(p[3]) ? 1 : p[3] } }
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  /** Barva pozadí pod prvkem: první neprůhledná plocha směrem nahoru; obrázek nebo přechod na pozadí = nejde určit. */
  const bgOf = e => {
    let over = []
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n)
      const c = rgb(cs.backgroundColor)
      if (cs.backgroundImage !== 'none' || cs.borderImageSource !== 'none') return null
      if (c && c.a > 0) { over.push(c); if (c.a === 1) break }
    }
    if (!over.length || over[over.length - 1].a < 1) return null
    let base = over.pop()
    while (over.length) { const t = over.pop(); base = { r: t.r * t.a + base.r * (1 - t.a), g: t.g * t.a + base.g * (1 - t.a), b: t.b * t.a + base.b * (1 - t.a), a: 1 } }
    return base
  }
  const small = {}, low = {}
  const walk = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const txt = n.textContent.trim()
    if (!txt) continue
    const e = n.parentElement
    if (!e || !vis(e) || e.closest('.hidden')) continue
    const cs = getComputedStyle(e)
    const fs = parseFloat(cs.fontSize)
    const k = name(e)
    if (fs < 18) { small[k] ??= { px: fs, n: 0, ex: txt.slice(0, 28) }; small[k].n++ }
    const fg = rgb(cs.color), bg = bgOf(e)
    if (fg && bg) {
      const f = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }
      const a = lum(f), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      const need = fs >= 24 ? 3 : 4.5
      if (ratio < need) { low[k] ??= { ratio: Math.round(ratio * 10) / 10, px: fs, n: 0, ex: txt.slice(0, 28) }; low[k].n++ }
    }
  }
  // Klikací prvky, na které se nedá dojít klávesnicí.
  const dead = {}
  for (const e of layer.querySelectorAll('[data-a]')) {
    if (!vis(e) || e.closest('.hidden')) continue
    if (e.matches('button, input, select, a[href], [tabindex]') || e.closest('button')) continue
    const k = `${name(e)} [${e.dataset.a}]`
    dead[k] = (dead[k] ?? 0) + 1
  }
  // Přetékání: z okna ven, nebo okno z obrazovky.
  const box = sel ? layer.querySelector('.modalbox') ?? layer : null
  let over = 0, off = false
  if (box) {
    const m = box.getBoundingClientRect()
    off = m.left < -1 || m.right > innerWidth + 1 || m.top < -1 || m.bottom > innerHeight + 1
    const scrolls = e => { for (let n = e.parentElement; n && n !== box.parentElement; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true } return false }
    for (const e of box.querySelectorAll('*')) { if (!vis(e) || scrolls(e)) continue; const b = e.getBoundingClientRect(); if (b.right > m.right + 1 || b.left < m.left - 1) over++ }
  }
  const a = document.activeElement
  return {
    focus: a && a !== document.body ? (a.getAttribute('data-a') || a.tagName) : '',
    focusIn: !sel || (!!a && layer.contains(a)),
    focusable: layer.querySelectorAll('button:not(:disabled), input, [tabindex="0"]').length,
    over, off, hscroll: document.documentElement.scrollWidth > innerWidth + 1, small, low, dead,
  }
}

for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  const errors = []
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)))
  const tag = `${w}x${h}`
  /** Změří a vyfotí zobrazení; u oken navíc zkusí, zda Tab a šipky zůstanou uvnitř. */
  const check = async (name, sel = '#modal', keys = true) => {
    await page.waitForTimeout(250)
    if (sel && !(await page.$(`${sel}:not(.hidden)`))) { report.push({ name, tag, skipped: 'neotevřelo se' }); return }
    await page.screenshot({ path: `${out}/${name}-${tag}.png` })
    const r = await page.evaluate(measure, sel)
    let escaped = ''
    if (sel && keys && r.focusable) {
      for (const key of ['Tab', 'ArrowDown']) {
        for (let i = 0; i < 12 && !escaped; i++) {
          await page.keyboard.press(key)
          if (!(await page.evaluate(s => !!document.activeElement?.closest(s), sel))) escaped = key
        }
      }
    }
    report.push({ name, tag, ...r, escaped })
  }
  const run = async (name, fn, sel = '#modal', keys = true) => {
    try { await page.evaluate(fn); await check(name, sel, keys) } catch (e) { report.push({ name, tag, skipped: String(e).slice(0, 160) }) }
    await page.evaluate(() => { const h = window.app.hud; if (h.modalOpen) h.closeModal() }).catch(() => {})
  }

  await page.goto(url)
  await page.waitForFunction(() => window.game?.isRunning)
  await page.waitForTimeout(500)
  // Před hrou.
  await check('00-titul', '#menu')
  await run('01-nastaveni', () => window.app.hud.showSettings())
  await run('02-skladby', () => window.app.hud.showTracks?.() ?? document.querySelector('[data-a="tracks"]')?.click())
  await run('03-o-hre', () => window.app.hud.showAbout())
  await run('04-pruvodce', () => window.app.hud.showGuide(0))
  await page.evaluate(() => window.app.hud.showNet())
  await check('05-sit', '#menu')
  await page.evaluate(() => window.app.hud.showTitle())
  await page.click('[data-a="m-new"]')
  await check('06-nova-hra-mapa', '#menu')
  await page.click('[data-a="m-next"]')
  await check('07-nova-hra-rod', '#menu')
  await page.click('[data-a="m-nation"]')
  await page.click('[data-a="m-start"]')
  await page.waitForTimeout(900)
  await check('08-uvod-mise', '#modal')
  await page.evaluate(() => { const h = window.app.hud; if (h.modalOpen) h.closeModal() })
  await check('09-hra-zacatek', null)

  // Rozehraná partie: pár desítek kol odehraje za hráče počítač, ať je co ukazovat.
  await page.evaluate(async n => {
    const st = await import('/src/game/state.ts'), R = await import('/src/game/rules.ts')
    const app = window.app, s = app.state, me = s.players[0]
    me.human = false
    for (let i = 0; i < n && !s.over; i++) st.aiRound(s)
    me.human = true
    app.auditOver = s.over; s.over = null
    R.drainEvents()
    for (const p of s.players) if (p.id !== 0 && !me.met.includes(p.id)) me.met.push(p.id)
    R.updateVisibility(s, 0)
    app.scene.syncAll(); app.scene.syncUnits(); app.refresh()
  }, turns)
  await page.waitForTimeout(600)
  await page.evaluate(() => { const h = window.app.hud; if (h.modalOpen) h.closeModal() })
  await page.evaluate(() => { const a = window.app, u = a.state.units.find(o => o.owner === 0 && o.type !== 'settler' && o.type !== 'worker'); if (u) a.select(u, true) })
  await check('10-hra-jednotka', null)
  await page.evaluate(() => { const a = window.app; if (a.hud.modalOpen) a.hud.closeModal(); const c = a.state.cities.find(o => o.owner === 0); if (c) a.openCity(c, true) })
  await check('11-hra-mesto', null)
  await page.evaluate(() => window.app.openCity(null))
  await page.evaluate(() => window.app.hud.toggleOverview())
  await check('12-prehled', null)
  await page.evaluate(() => window.app.hud.toggleOverview())

  const H = 'window.app.hud'
  const screens = [
    ['20-menu-ve-hre', `${H}.showGameMenu()`], ['21-zvuk', `${H}.showSound()`], ['22-napoveda', `${H}.showHelp()`], ['23-pruvodce', `${H}.showGuide(1)`],
    ['24-encyklopedie-jednotky', `${H}.showPedia('units')`], ['25-encyklopedie-stavby', `${H}.showPedia('buildings')`], ['26-encyklopedie-rody', `${H}.showPedia('nations')`],
    ['27-technologie', `${H}.showTech()`], ['28-tradice', `${H}.showTraditions()`], ['29-diplomacie', `${H}.showDiplo()`],
    ['30-jednani', `${H}.showContact(window.app.state.players.find(p => p.id !== 0 && p.alive !== false && p.id !== window.app.state.players.length - 1).id)`],
    ['31-mise', `${H}.showMission()`], ['32-uvod', `${H}.showBriefing()`], ['33-stary-dub', `${H}.showOak()`],
    ['34-hlaseni', `${H}.showPopup('Zpráva', 'Krysí piráti! K městu připlula labuť s nájezdníky; sama bude žrát jídlo ze břehu, dokud ji nezabijete.')`],
    ['35-svobodny-kmen', `(() => { const c = window.app.state.cities.find(o => o.state); if (c) ${H}.showState(c) })()`],
    ['36-osud-mesta', `${H}.showFate(window.app.state.cities.find(o => o.owner === 0))`],
    ['37-div-sveta', `${H}.showWonderAlert(1, false)`], ['38-dub-poplach', `${H}.showOakAlert(1, 'planted', 'Soupeř zasadil Starý dub.')`],
    ['39-diagnostika', `(${H}.showDiag ?? (() => {})).call(${H})`], ['40-predani', `${H}.showHandover(0, () => {})`],
    ['41-konec-hry', `(() => { window.app.state.over = window.app.state.over ?? { won: true, winner: 0, kind: 'score', how: 'score', title: 'Vítězství', text: 'Po 160 tazích má váš rod nejvyšší skóre.' }; ${H}.showGameOver() })()`],
  ]
  for (const [name, code] of screens) await run(name, code)
  if (errors.length) report.push({ name: 'chyby-stranky', tag, errors: [...new Set(errors)] })
  await page.close()
}
await browser.close()
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1))

// Souhrn: co kde nesedí.
const agg = (key) => { const m = new Map(); for (const r of report) for (const [k, v] of Object.entries(r[key] ?? {})) { const e = m.get(k) ?? { v, where: new Set() }; e.where.add(r.name); m.set(k, e) } return m }
console.log('\n== Fokus a přetékání ==')
for (const r of report) {
  const p = []
  if (r.skipped) p.push(`přeskočeno: ${r.skipped}`)
  if (r.missing) p.push('vrstva chybí')
  if (r.focus === '' && r.focusable) p.push('nic nemá fokus')
  if (r.focusIn === false) p.push(`fokus mimo okno (${r.focus})`)
  if (r.escaped) p.push(`${r.escaped} vyvede fokus z okna`)
  if (r.over) p.push(`${r.over} prvků přetéká`)
  if (r.off) p.push('okno přesahuje obrazovku')
  if (r.hscroll) p.push('vodorovný posun stránky')
  if (r.errors) p.push(`chyby: ${r.errors.join(' | ')}`)
  if (p.length) console.log(`${r.name} ${r.tag}: ${p.join('; ')}`)
}
for (const [key, title, fmt] of [['small', 'Písmo pod 18 px', v => `${v.px} px`], ['low', 'Nízký kontrast', v => `${v.ratio} : 1 (${v.px} px)`], ['dead', 'Klikací prvky mimo dosah klávesnice', () => '']]) {
  console.log(`\n== ${title} ==`)
  for (const [k, e] of [...agg(key)].sort((a, b) => b[1].where.size - a[1].where.size)) console.log(`${k}  ${fmt(e.v)}  ${e.v.ex ? `„${e.v.ex}“ ` : ''}– ${[...e.where].slice(0, 6).join(', ')}${e.where.size > 6 ? ` +${e.where.size - 6}` : ''}`)
}
