// Pokusná kresba z Gemini do hry: z listů v shots/gemini (mřížka 4 × 2 na purpurovém pozadí) vyrobí druhou sadu
// obrázků v public/assets/gemini. Atlas je kopie našeho se stejnými jmény, místy i rozměry snímků, jen s kresbou
// z Gemini tam, kde ji máme; hra tak jen čte z jiné složky (src/view/artMode.ts) a zbytek zůstává náš.
// Nahrazují se jen jemné snímky (jednotky 42 × 42, města a divy 64 × 96, portréty 96 × 96).
//   node scripts/gemini-atlas.mjs        (po `npm run art`, který přepíše public/assets/atlas.png)
import { readFileSync, writeFileSync, existsSync, cpSync, mkdirSync } from 'node:fs'
import { decode, encode } from './fine.mjs'

const SRC = 'shots/gemini', DST = 'public/assets/gemini'
const KINS = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume']
// Pořadí buněk listu rolí (shots/gemini/pokyn-2-role.txt); druhá položka jsou jednotky, které touž kresbu dostanou také.
const ROLES = [['scout'], ['warrior'], ['spearman', 'hoplite'], ['archer'], ['swordsman', 'axeman'], ['horseman', 'raider'], ['settler'], ['worker']]
const MARVELS = ['dam', 'anthill', 'honey', 'burrow', 'vault', 'owlnest', 'circle', 'roots', 'beacon', 'icecave', 'mazeroot', 'mound', 'scarecrow', 'belfry', 'amber', 'machine']
const OUTLINE = 0x1a1426ff, CLAN = 0xff00ffff, CLAN_DARK = 0xa000a0ff // obrys a zástupné barvy rodu (art/art.px.js: k, N, M)

const rgba = v => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]
const magenta = v => { const [r, g, b] = rgba(v); return r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 90 }

/** Buňka listu: průhledné pozadí a okraj ubraný o dva body (růžový lem po purpurové); l, t, r, b je obdélník kresby. */
function cell(sheet, i) {
  const w = sheet.w / 4, h = sheet.h / 2, x0 = (i % 4) * w, y0 = (i >> 2) * h
  let on = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = magenta(sheet.px[(y0 + y) * sheet.w + x0 + x]) ? 0 : 1
  for (let pass = 0; pass < 2; pass++) {
    const next = on.slice()
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x] && !(x && on[y * w + x - 1] && x < w - 1 && on[y * w + x + 1] && y && on[(y - 1) * w + x] && y < h - 1 && on[(y + 1) * w + x])) next[y * w + x] = 0
    on = next
  }
  let l = w, t = h, r = -1, b = -1
  const px = new Uint32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { px[y * w + x] = sheet.px[(y0 + y) * sheet.w + x0 + x]; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
  if (r < 0) throw new Error(`prázdná buňka ${i}`)
  return { w, h, px, l, t, r: r + 1, b: b + 1 }
}

/** Měřítko a ukotvení, kterým se kresba buňky vejde do rámu fw × fh: stojí dole uprostřed, při `fill` rám vyplní. */
function frameOf(c, fw, fh, { outline = true, fill = false } = {}) {
  const pad = outline ? 1 : 0, cw = c.r - c.l, ch = c.b - c.t
  return { k: fill ? Math.max(fw / cw, fh / ch) : Math.min((fw - 2 * pad) / cw, (fh - 2 * pad) / ch), ax: (c.l + c.r) / 2, ay: fill ? (c.t + c.b) / 2 : c.b, bottom: fill ? fh / 2 : fh - pad }
}
/**
 * Zmenší buňku do rámu fw × fh (průměr barev, průhlednost natvrdo) podle měřítka a ukotvení `fr` a případně ji obtáhne.
 * Animační snímky jedné jednotky dostávají `fr` stojícího snímku, takže mají stejnou velikost a pohyb mezi nimi zůstane.
 */
function fit(c, fw, fh, opt = {}, fr = frameOf(c, fw, fh, opt)) {
  const { outline = true, clan = false } = opt, { k, ax, ay, bottom } = fr, out = new Uint32Array(fw * fh)
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const sx = ax + (x - fw / 2) / k, sy = ay + (y - bottom) / k
    let r = 0, g = 0, b = 0, n = 0, all = 0, yellow = 0
    for (let yy = Math.floor(sy); yy < Math.max(Math.floor(sy) + 1, Math.floor(sy + 1 / k)); yy++) for (let xx = Math.floor(sx); xx < Math.max(Math.floor(sx) + 1, Math.floor(sx + 1 / k)); xx++) {
      all++
      const v = xx >= 0 && yy >= 0 && xx < c.w && yy < c.h ? c.px[yy * c.w + xx] : 0
      if (v & 255) { const vr = v >>> 24, vg = (v >>> 16) & 255, vb = (v >>> 8) & 255; r += vr; g += vg; b += vb; n++; if (vr > 150 && vg / vr > 0.62 && vg / vr < 0.9 && vb / vr < 0.42) yellow++ }
    }
    if (n * 2 <= all) continue
    r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n)
    let v = ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0
    // Žlutá látka z Gemini (šátek, šerpa, prapor) se mění na zástupné barvy, které hra přebarví podle rodu.
    // Rozhoduje většina bodů předlohy, ne zprůměrovaná barva: ta se na hranách míchá se srstí.
    if (clan && yellow * 2 > n) v = r > 205 ? CLAN : CLAN_DARK
    out[y * fw + x] = v
  }
  if (outline) {
    const base = out.slice()
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (!base[y * fw + x] && ((x && base[y * fw + x - 1]) || (x < fw - 1 && base[y * fw + x + 1]) || (y && base[(y - 1) * fw + x]) || (y < fh - 1 && base[(y + 1) * fw + x]))) out[y * fw + x] = OUTLINE
  }
  return out
}

const atlas = decode(readFileSync('public/assets/atlas.png')), json = JSON.parse(readFileSync('public/assets/atlas.json', 'utf8'))
const sheets = new Map()
const sheet = name => { if (!sheets.has(name)) sheets.set(name, existsSync(`${SRC}/${name}.png`) ? decode(readFileSync(`${SRC}/${name}.png`)) : null); return sheets.get(name) }
let done = 0
/** Vloží buňku listu do všech snímků atlasu, které odpovídají vzoru (základní snímek i jeho animační podoby). */
function put(sheetName, i, pattern, opt, ref = i) {
  const s = sheet(sheetName); if (!s) return
  const c = cell(s, i), stand = ref === i ? c : cell(s, ref)
  for (const [name, { frame: f }] of Object.entries(json.frames)) {
    if (!pattern.test(name)) continue
    // měřítko podle stojícího snímku v základním rámu 42 × 42, i když je rám výpadu širší
    const px = fit(c, f.w, f.h, opt, ref === i ? undefined : frameOf(stand, 42, 42, opt))
    for (let y = 0; y < f.h; y++) atlas.px.set(px.subarray(y * f.w, (y + 1) * f.w), (f.y + y) * atlas.w + f.x)
    done++
  }
}
// Buňky listu animací (scripts/gemini-anim.sh): stoj, chůze 1 a 2, nápřah, výpad, dva výjevy, mrknutí. Stoj dostanou
// i podoby, které list nemá (plavání `_s`, otáčení hlavy `_t1`, `_t2`). Kde list animací chybí, stojí jednotka z listu rolí.
const ANIM = ['', '_w1', '_w2', '_a1', '_a2', '_g1', '_g2', '_b']
for (const kin of KINS) ROLES.forEach((units, i) => {
  for (const u of units) {
    put(`role-${kin}`, i, new RegExp(`^u_b${kin}${u}h(_[a-z]+\\d*)?$`), { clan: true })
    if (!sheet(`anim-${kin}-${units[0]}`)) continue
    put(`anim-${kin}-${units[0]}`, 0, new RegExp(`^u_b${kin}${u}h(_[a-z]+\\d*)?$`), { clan: true })
    ANIM.forEach((suffix, c) => { if (c) put(`anim-${kin}-${units[0]}`, c, new RegExp(`^u_b${kin}${u}h${suffix}$`), { clan: true }, 0) })
  }
})
KINS.forEach((kin, i) => put('mesta', i, new RegExp(`^h2_kcity_${kin}_3(_f)?$`), { clan: true }))
MARVELS.forEach((id, i) => put(`divy-${(i >> 3) + 1}`, i & 7, new RegExp(`^h2_f_m_${id}$`)))

// Liščí Rváč má zatím animaci poskládanou ze zkušebních listů (chůze ze čtyřsnímkového, nápřah, výpad a dopad
// z osmisnímkového útoku); až vznikne jeho list animací, tenhle blok ho přepíše jen tam, kde list chybí.
if (!sheet('anim-sylv-warrior') && sheet('animace8-utok-sylv-2') && sheet('animace-sylv')) {
  const A8 = sheet('animace8-utok-sylv-2'), W4 = sheet('animace-sylv'), opt = { clan: true }
  const fr = frameOf(cell(A8, 0), 42, 42, opt), w = cell(W4, 0), wfr = { ...fr, ax: (w.l + w.r) / 2, ay: w.b }
  for (const [suffix, s, i, f] of [['', A8, 0, fr], ['_b', A8, 0, fr], ['_a1', A8, 2, fr], ['_a2', A8, 4, fr], ['_g1', A8, 6, fr], ['_w1', W4, 0, wfr], ['_w2', W4, 2, wfr]]) {
    const at = json.frames[`u_bsylvwarriorh${suffix}`]?.frame; if (!at) continue
    const px = fit(cell(s, i), at.w, at.h, opt, f)
    for (let y = 0; y < at.h; y++) atlas.px.set(px.subarray(y * at.w, (y + 1) * at.w), (at.y + y) * atlas.w + at.x)
  }
}

mkdirSync(DST, { recursive: true })
writeFileSync(`${DST}/atlas.png`, encode(atlas.w, atlas.h, atlas.px))
writeFileSync(`${DST}/atlas.json`, JSON.stringify(json, null, 1) + '\n')
// Obrázky rozhraní: kopie našich jemných a přes ně portréty vůdců z Gemini (celý čtverec i s pozadím, bez obrysu).
cpSync('public/assets/ui2', `${DST}/ui2`, { recursive: true })
let portraits = 0
if (sheet('portrety')) KINS.forEach((kin, i) => { writeFileSync(`${DST}/ui2/p_b_${kin}.png`, encode(96, 96, fit(cell(sheet('portrety'), i), 96, 96, { outline: false, fill: true }))); portraits++ })
console.log(`gemini: ${done} snímků v atlasu, ${portraits} portrétů; chybějící listy: ${[...sheets].filter(([, s]) => !s).map(([n]) => n).length || 'žádné'}`)
