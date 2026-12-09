// Galerie grafiky a animací: jeden samostatný soubor shots/galerie.html (atlas i data jsou uvnitř, otevře se rovnou z disku).
// Jednotky se v ní kreslí a hýbou podle stejných čísel jako na mapě (src/view/MapScene.ts, src/view/unitAnim.ts);
// kreslení v prohlížeči obstarává scripts/gallery-client.js. Spuštění: npm run galerie
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const { UNITS, NATIONS, PLAYABLE, BUILDINGS, unitFor } = await import(join(root, 'src/game/data.ts'))
const { kinUnitName } = await import(join(root, 'src/game/world.ts'))
const { roleOf } = await import(join(root, 'src/game/roles.ts'))
const { shotFor } = await import(join(root, 'src/view/shots.ts'))

const assets = join(root, 'public/assets')
const b64 = (file, mime = 'image/png') => `data:${mime};base64,${readFileSync(file).toString('base64')}`

const atlasJson = JSON.parse(readFileSync(join(assets, 'atlas.json'), 'utf8'))
const fr = {}
for (const [name, f] of Object.entries(atlasJson.frames)) fr[name] = [f.frame.x, f.frame.y, f.frame.w, f.frame.h]

// Obrázky rozhraní, které v atlasu nejsou (stavby, ikony, erby, portréty), a jejich jemné podoby.
const ui = {}, ui2 = {}
for (const f of readdirSync(join(assets, 'ui')).sort()) {
  const name = f.replace(/\.png$/, '')
  if (!f.endsWith('.png') || name in fr) continue
  ui[name] = b64(join(assets, 'ui', f))
  if (existsSync(join(assets, 'ui2', f))) ui2[name] = b64(join(assets, 'ui2', f))
}

const clean = s => s.replace(/\u2060/g, '')
const unitIds = Object.keys(UNITS)
const nat = {}, names = {}, shots = {}, builds = {}
for (const [id, n] of Object.entries(NATIONS)) {
  nat[id] = { name: n.name, color: n.color, colorDark: n.colorDark, fur: n.fur, furDark: n.furDark, css: n.css }
  names[id] = Object.fromEntries(unitIds.map(u => [u, clean(kinUnitName(id, u))]))
  shots[id] = Object.fromEntries(unitIds.filter(u => UNITS[u].ranged).map(u => [u, shotFor(id, u, !!UNITS[u].siege)]))
  // Které jednotky rod ve hře opravdu staví (bez cizích unikátních a bez těch, které mu nahrazuje vlastní unikátní).
  builds[id] = unitIds.filter(u => (!UNITS[u].nation || UNITS[u].nation === id) && unitFor(id, u) === u)
}
const units = Object.fromEntries(unitIds.map(u => { const { desc, ...d } = UNITS[u]; return [u, { ...d, role: roleOf(u) }] }))
const buildings = Object.fromEntries(Object.entries(BUILDINGS).map(([id, b]) => [id, b.name]))

const data = {
  atlas: b64(join(assets, 'atlas.png')), fr, ui, ui2, nat, names, shots, builds, units, buildings, playable: PLAYABLE,
  title: {
    sky: b64(join(assets, 'title_sky.svg'), 'image/svg+xml'), bg: b64(join(assets, 'title_b_bg.png')),
    fg: b64(join(assets, 'title_b_fg.png')), fg2: b64(join(assets, 'title_b_fg2.png')),
  },
  made: new Date().toISOString().slice(0, 16).replace('T', ' '),
}

const css = readFileSync(join(root, 'scripts/gallery.css'), 'utf8')
const client = readFileSync(join(root, 'scripts/gallery-client.js'), 'utf8')
const html = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Starý dub – galerie grafiky a animací</title>
<style>${css}</style>
</head>
<body>
<header id="bar"></header>
<main id="main"><p class="note">Načítám atlas…</p></main>
<script>window.G = ${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>${client.replace(/<\/script/g, '<\\/script')}</script>
</body>
</html>
`
mkdirSync(join(root, 'shots'), { recursive: true })
const out = join(root, 'shots/galerie.html')
writeFileSync(out, html)
console.log(`galerie: ${out} (${(html.length / 1024 / 1024).toFixed(1)} MB, ${Object.keys(fr).length} snímků atlasu, ${Object.keys(ui).length} obrázků rozhraní)`)
