// Zkopíruje výstup pxl (art/out) do public/assets.
import { cpSync, mkdirSync, readdirSync, existsSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { fineCopy } from './fine.mjs'
import { join } from 'node:path'
const out = 'art/out', dst = 'public/assets'
mkdirSync(join(dst, 'ui'), { recursive: true })
cpSync(join(out, 'atlas.png'), join(dst, 'atlas.png'))
cpSync(join(out, 'atlas.json'), join(dst, 'atlas.json'))
for (const f of ['title_b_bg.png', 'title_b_fg.png']) if (existsSync(join(out, 'scenes', f))) cpSync(join(out, 'scenes', f), join(dst, f))
// Jemná podoba úvodní obrazovky vzniká převodem scény (art/hd2.px.js) jako obyčejný obrázek.
for (const t of ['title_b_fg']) if (existsSync(join(out, 'sprites', `h2_${t}.png`))) cpSync(join(out, 'sprites', `h2_${t}.png`), join(dst, `${t}2.png`))
let n = 0
const made = new Set()
for (const f of readdirSync(join(out, 'sprites'))) {
  // Přechody, měkké okraje a drobnosti na polích používá jen mapa z atlasu; rozhraní je samostatně nepotřebuje.
  if (!f.endsWith('.png') || f.startsWith('_') || /^(blend|soft|d|tr|trh|ih|fh|anh|rh|riverh|h2|wkcity|emh)_/.test(f) || /^(role|mk_range|mk_fast)/.test(f) || /^u_.*_w\d\.png$/.test(f) || /^u_[a-z]+h(_w\d)?\.png$/.test(f) || /^city_\d(_f|h|h_f)\.png$/.test(f)) continue
  cpSync(join(out, 'sprites', f), join(dst, 'ui', f)); made.add(f); n++
}
// Jemná grafika: každý obrázek rozhraní má ve složce ui2 podobu ve dvojnásobném rozlišení (viz fine.mjs).
mkdirSync(join(dst, 'ui2'), { recursive: true })
// Co má vlastní jemnou kresbu určenou rozhraní (portréty vůdců, hlavičky obyvatel, erby `emh_<rod>`), se místo převodu jen zkopíruje.
const OWN_FINE = /^(p_b_|ic_pop_|em_)/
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
