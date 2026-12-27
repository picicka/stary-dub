// Zkopíruje výstup pxl (art/out) do public/assets.
import { cpSync, mkdirSync, readdirSync, existsSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { fineCopy, decode, encode } from './fine.mjs'
import { join } from 'node:path'
const out = 'art/out', dst = 'public/assets'
mkdirSync(join(dst, 'ui'), { recursive: true })
// Atlas se přeskládá: pxl ho skládá po řadách v pořadí kreseb, takže řada s jedním vysokým obrázkem je celá vysoká
// a list využije jen třetinu plochy (3404 snímků dalo 4460 × 3376 bodů, přes hranici 4096 slabších grafických karet).
// Tady se snímky seřadí podle výšky a naskládají do řad pevné šířky; pořadí a jména v JSON zůstávají.
{
  const src = decode(readFileSync(join(out, 'atlas.png'))), json = JSON.parse(readFileSync(join(out, 'atlas.json'), 'utf8'))
  const W = 2048, PAD = 2
  const order = Object.keys(json.frames).sort((a, b) => json.frames[b].frame.h - json.frames[a].frame.h || json.frames[b].frame.w - json.frames[a].frame.w)
  const place = new Map()
  let x = 0, y = 0, rowH = 0
  for (const name of order) {
    const { w, h } = json.frames[name].frame
    if (x + w > W) { x = 0; y += rowH + PAD; rowH = 0 }
    place.set(name, [x, y]); x += w + PAD; rowH = Math.max(rowH, h)
  }
  const H = y + rowH, px = new Uint32Array(W * H)
  if (H > 4096) throw new Error(`atlas je po přeskládání vysoký ${H} bodů (hranice 4096): je třeba ho rozdělit`)
  for (const [name, [nx, ny]] of place) {
    const f = json.frames[name].frame
    for (let r = 0; r < f.h; r++) px.set(src.px.subarray((f.y + r) * src.w + f.x, (f.y + r) * src.w + f.x + f.w), (ny + r) * W + nx)
    f.x = nx; f.y = ny
  }
  json.meta.size = { w: W, h: H }
  writeFileSync(join(dst, 'atlas.png'), encode(W, H, px))
  writeFileSync(join(dst, 'atlas.json'), JSON.stringify(json, null, 1) + '\n')
  console.log(`atlas: ${src.w} × ${src.h} → ${W} × ${H} (${order.length} snímků)`)
}
for (const f of ['title_b_bg.png', 'title_b_fg.png']) if (existsSync(join(out, 'scenes', f))) cpSync(join(out, 'scenes', f), join(dst, f))
// Z kreseb úvodního filmečku (art/intro.px.js) hra bere jen žalud na kartě; film sám je video z art/intro-film.
mkdirSync(join(dst, 'intro'), { recursive: true })
for (const f of readdirSync(join(out, 'scenes'))) if (f === 'intro_acorn.png') cpSync(join(out, 'scenes', f), join(dst, 'intro', f))
// Jemná podoba úvodní obrazovky vzniká převodem scény (art/hd2.px.js) jako obyčejný obrázek.
for (const t of ['title_b_fg']) if (existsSync(join(out, 'sprites', `h2_${t}.png`))) cpSync(join(out, 'sprites', `h2_${t}.png`), join(dst, `${t}2.png`))
let n = 0
const made = new Set()
for (const f of readdirSync(join(out, 'sprites'))) {
  // Přechody, měkké okraje a drobnosti na polích používá jen mapa z atlasu; rozhraní je samostatně nepotřebuje.
  // Totéž platí pro snímky chůze (`_wN`), mrknutí (`_b`) a výjevů (`_gN`) jednotek.
  if (!f.endsWith('.png') || f.startsWith('_') || /^(blend|soft|d|tr|trh|ih|fh|anh|rh|riverh|h2|wkcity|emh)_/.test(f) || /^(role|mk_range|mk_fast)/.test(f) || /^tool_[a-z]+_a\d+\.png$/.test(f) || /^fx_[a-z]+_(r\d|s)\.png$/.test(f) || /^u_.*_(w\d|b|g\d|a\d|n)\.png$/.test(f) || /^u_[a-z]+h(_(w\d|b|g\d|a\d|n))?\.png$/.test(f) || /^city_\d(_f|h|h_f)\.png$/.test(f)) continue
  cpSync(join(out, 'sprites', f), join(dst, 'ui', f)); made.add(f); n++
}
// Jemná grafika: každý obrázek rozhraní má ve složce ui2 podobu ve dvojnásobném rozlišení (viz fine.mjs).
mkdirSync(join(dst, 'ui2'), { recursive: true })
// Co má vlastní jemnou kresbu určenou rozhraní (portréty vůdců a stařešinů, hlavičky obyvatel, erby `emh_<rod>`), se místo převodu jen zkopíruje.
const OWN_FINE = /^(p_b_|p_e_|ic_pop_|em_)/
for (const f of made) {
  const own = join(out, 'sprites', f.startsWith('em_') ? `emh_${f.slice(3)}` : `h2_${f}`)
  if (OWN_FINE.test(f) && existsSync(own)) cpSync(own, join(dst, 'ui2', f))
  else writeFileSync(join(dst, 'ui2', f), fineCopy(readFileSync(join(dst, 'ui', f))))
}
for (const f of readdirSync(join(dst, 'ui2'))) if (!made.has(f)) rmSync(join(dst, 'ui2', f))
// Jednotky a města existují jen jednou se zástupnými barvami (barvy rodů dosazuje hra za běhu,
// viz src/view/nationArt.ts). Zastaralé kopie (dřívější přebarvené varianty, smazané typy) uklidíme.
let gone = 0
for (const f of readdirSync(join(dst, 'ui'))) {
  if (/^(u|city|p)_.*\.png$/.test(f) && !made.has(f)) { rmSync(join(dst, 'ui', f)); gone++ }
}
console.log(`assets: ${n} sprites + atlas${gone ? `, removed ${gone} stale` : ''}`)
