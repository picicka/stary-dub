// Pokusná kresba z Gemini do hry: z listů v shots/gemini (mřížka 4 × 2 na purpurovém pozadí) vyrobí druhou sadu
// obrázků v public/assets/gemini. Atlas je kopie našeho se stejnými jmény, místy i rozměry snímků, jen s kresbou
// z Gemini tam, kde ji máme; hra tak jen čte z jiné složky (src/view/artMode.ts) a zbytek zůstává náš.
// Nahrazují se jen jemné snímky (jednotky 42 × 42, města a divy 64 × 96, portréty 96 × 96).
//   node scripts/gemini-atlas.mjs        (po `npm run art`, který přepíše public/assets/atlas.png)
import { readFileSync, writeFileSync, existsSync, cpSync, mkdirSync, readdirSync } from 'node:fs'
import { decode, encode } from './fine.mjs'

// KOSTI=4: křečci z kostí ve čtyřnásobné jemnosti do vlastní složky (ve hře Nastavení → Kresba → Pokus 4×)
const ALL4 = process.env.KOSTI === '4', SRC = 'shots/gemini', DST = ALL4 ? 'public/assets/gemini4' : 'public/assets/gemini'
const KINS = ['aur', 'khar', 'thal', 'sylv', 'tark', 'zahi', 'morv', 'lume']
// Pořadí buněk listu rolí (shots/gemini/pokyn-2-role.txt); druhá položka jsou jednotky, které touž kresbu dostanou také.
const ROLES = [['scout'], ['warrior'], ['spearman', 'hoplite'], ['archer'], ['swordsman', 'axeman'], ['horseman', 'raider'], ['settler'], ['worker']]
const MARVELS = ['dam', 'anthill', 'honey', 'burrow', 'vault', 'owlnest', 'circle', 'roots', 'beacon', 'icecave', 'mazeroot', 'mound', 'scarecrow', 'belfry', 'amber', 'machine']
const OUTLINE = 0x1a1426ff, CLAN = 0xff00ffff, CLAN_DARK = 0xa000a0ff // obrys a zástupné barvy rodu (art/art.px.js: k, N, M)

const rgba = v => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]
const magenta = v => { const [r, g, b] = rgba(v); return r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 90 }

/** Buňka listu: průhledné pozadí a okraj ubraný o dva body (růžový lem po purpurové); l, t, r, b je obdélník kresby. */
function cell(sheet, i, cols = 4, rows = 2) {
  const w = Math.floor(sheet.w / cols), h = Math.floor(sheet.h / rows), x0 = Math.floor((i % cols) * sheet.w / cols), y0 = Math.floor(Math.floor(i / cols) * sheet.h / rows)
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

/**
 * List, který nedrží mřížku (ChatGPT kreslí přes hranice buněk): `count` největších souvislých kreseb a k nim drobnosti
 * v těsné blízkosti, seřazené po řadách zleva. Každá jako buňka přes celý list (jen se svými body), okraj ubraný o dva body.
 */
function parts(sheet, count, merge = false) {
  const W = sheet.w, H = sheet.h, label = new Int32Array(W * H), list = [], stack = []
  for (let s = 0; s < W * H; s++) {
    if (label[s] || magenta(sheet.px[s])) continue
    const q = { id: list.length + 1, n: 0, l: W, t: H, r: 0, b: 0 }; list.push(q); label[s] = q.id; stack.push(s)
    while (stack.length) {
      const k = stack.pop(), x = k % W, y = (k - x) / W
      q.n++; q.l = Math.min(q.l, x); q.r = Math.max(q.r, x); q.t = Math.min(q.t, y); q.b = Math.max(q.b, y)
      for (const n of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y ? k - W : -1, y < H - 1 ? k + W : -1]) if (n >= 0 && !label[n] && !magenta(sheet.px[n])) { label[n] = q.id; stack.push(n) }
    }
  }
  // Kresba z víc kusů nad sebou či vedle sebe (hodnostní proužky, dvojitá šipka): kusy, jejichž obdélníky se překrývají, jsou jedna.
  if (merge) for (let again = true; again;) {
    again = false
    for (const a of list) for (const b of list) {
      if (a === b || a.n < 12 || b.n < 12 || a.gone || b.gone || a.r < b.l || b.r < a.l || a.b < b.t || b.b < a.t) continue
      for (let i = 0; i < W * H; i++) if (label[i] === b.id) label[i] = a.id
      a.n += b.n; a.l = Math.min(a.l, b.l); a.t = Math.min(a.t, b.t); a.r = Math.max(a.r, b.r); a.b = Math.max(a.b, b.b); b.gone = true; b.n = 0; again = true
    }
  }
  const mains = [...list].sort((a, b) => b.n - a.n).slice(0, count), owner = new Map(mains.map(m => [m.id, m]))
  if (mains.length < count) throw new Error(`na listu je jen ${mains.length} kreseb místo ${count}`)
  for (const q of list) {
    if (owner.has(q.id) || q.n < 12) continue
    const cx = (q.l + q.r) / 2, cy = (q.t + q.b) / 2
    const [d, m] = mains.map(m => [Math.hypot(Math.max(m.l - cx, 0, cx - m.r), Math.max(m.t - cy, 0, cy - m.b)), m]).sort((a, b) => a[0] - b[0])[0]
    if (d <= 40) owner.set(q.id, m)
  }
  return mains.sort((a, b) => ((a.t + a.b) / 2 > H / 2) - ((b.t + b.b) / 2 > H / 2) || a.l - b.l).map(m => {
    let on = new Uint8Array(W * H)
    for (let i = 0; i < W * H; i++) if (owner.get(label[i]) === m) on[i] = 1
    for (let pass = 0; pass < 2; pass++) {
      const next = on.slice()
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x] && !(x && on[y * W + x - 1] && x < W - 1 && on[y * W + x + 1] && y && on[(y - 1) * W + x] && y < H - 1 && on[(y + 1) * W + x])) next[y * W + x] = 0
      on = next
    }
    let l = W, t = H, r = -1, b = -1
    const px = new Uint32Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x]) { px[y * W + x] = sheet.px[y * W + x]; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    return { w: W, h: H, px, l, t, r: r + 1, b: b + 1 }
  })
}

/** Měřítko a ukotvení, kterým se kresba buňky vejde do rámu fw × fh: stojí dole uprostřed, při `fill` rám vyplní. */
function frameOf(c, fw, fh, { outline = true, fill = false } = {}) {
  const pad = outline ? 1 : 0, cw = c.r - c.l, ch = c.b - c.t
  return { k: fill ? Math.max(fw / cw, fh / ch) : Math.min((fw - 2 * pad) / cw, (fh - 2 * pad) / ch), ax: (c.l + c.r) / 2, ay: fill ? (c.t + c.b) / 2 : c.b, bottom: fill ? fh / 2 : fh - pad }
}
/**
 * Paleta buňky: `k` barev (k-means, začíná od rozložení podle jasu) a ke každému bodu buňky číslo jeho barvy.
 * Látka v barvě rodu (žlutá z Gemini, tyrkysová z ChatGPT při `clan: 'cyan'`) dostane čísla k a k + 1: zástupné
 * barvy, které hra přebarví podle rodu.
 */
function quantize(c, k, clan) {
  if (c.idx) return
  const by0 = [] // každý pátý neprůhledný bod (celé pole by u jemných klipů nevešlo do paměti)
  for (let i = 0, n = 0; i < c.px.length; i++) if (c.px[i] & 255 && n++ % 5 === 0) by0.push(rgba(c.px[i]))
  const by = by0.sort((p, q) => p[0] * 3 + p[1] * 6 + p[2] - (q[0] * 3 + q[1] * 6 + q[2]))
  let cen = Array.from({ length: k }, (_, i) => by[Math.floor((i + 0.5) * by.length / k)].slice(0, 3))
  const near = p => { let best = 0, bd = Infinity; for (let j = 0; j < k; j++) { const d = (p[0] - cen[j][0]) ** 2 + (p[1] - cen[j][1]) ** 2 + (p[2] - cen[j][2]) ** 2; if (d < bd) { bd = d; best = j } } return best }
  for (let pass = 0; pass < 10; pass++) {
    const sum = cen.map(() => [0, 0, 0, 0])
    for (const p of by) { const s = sum[near(p)]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++ }
    cen = cen.map((old, j) => sum[j][3] ? sum[j].slice(0, 3).map(v => v / sum[j][3]) : old)
  }
  c.pal = cen.map(p => (((Math.round(p[0]) << 24) | (Math.round(p[1]) << 16) | (Math.round(p[2]) << 8) | 255) >>> 0)).concat(CLAN, CLAN_DARK)
  c.dark = cen.map(p => p[0] * 3 + p[1] * 6 + p[2] < 700).concat(false, false) // tmavé linky kresby (obrys, oči, spáry)
  c.idx = new Uint8Array(c.px.length).fill(255)
  for (let i = 0; i < c.px.length; i++) {
    if (!(c.px[i] & 255)) continue
    const p = rgba(c.px[i])
    const cloth = clan === 'cyan' ? (p[2] > 110 && p[0] < 150 && p[2] - p[0] > 60 && p[1] - p[0] > 40 ? (p[1] > 165 ? k : k + 1) : -1)
      : clan && p[0] > 150 && p[1] / p[0] > 0.62 && p[1] / p[0] < 0.9 && p[2] / p[0] < (clan === 'scarf' ? 0.22 : 0.42) ? (p[0] > 205 ? k : k + 1) : -1
    c.idx[i] = cloth >= 0 ? cloth : near(p)
  }
}
/**
 * Zmenší buňku do rámu fw × fh podle měřítka a ukotvení `fr` a případně ji obtáhne. Bod dostane barvu palety, která
 * v jeho čtverci předlohy převládá (ne průměr: ten kresbu rozmazal); tmavé linky se počítají víc, aby nezmizely.
 * Animační snímky jedné jednotky dostávají `fr` stojícího snímku, takže mají stejnou velikost a pohyb mezi nimi zůstane.
 */
function fit(c, fw, fh, opt = {}, fr = frameOf(c, fw, fh, opt)) {
  // dark = kolikrát víc váží tmavý bod předlohy: u postav drží oči a obrys, u sídel a divů by z textury dělal zrnění
  const { outline = true, clan = false, colors = 16, dark = 1.6 } = opt, { k, ax, ay, bottom } = fr, out = new Uint32Array(fw * fh)
  quantize(c, colors, clan)
  const count = new Float32Array(c.pal.length)
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const sx = ax + (x - fw / 2) / k, sy = ay + (y - bottom) / k
    let n = 0, all = 0
    count.fill(0)
    for (let yy = Math.floor(sy); yy < Math.max(Math.floor(sy) + 1, Math.floor(sy + 1 / k)); yy++) for (let xx = Math.floor(sx); xx < Math.max(Math.floor(sx) + 1, Math.floor(sx + 1 / k)); xx++) {
      all++
      const j = xx >= 0 && yy >= 0 && xx < c.w && yy < c.h ? c.idx[yy * c.w + xx] : 255
      if (j !== 255) { count[j] += c.dark[j] ? dark : 1; n++ }
    }
    if (n * 2 <= all) continue
    let best = 0
    for (let j = 1; j < count.length; j++) if (count[j] > count[best]) best = j
    out[y * fw + x] = c.pal[best]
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
KINS.forEach((kin, i) => put('mesta', i, new RegExp(`^h2_kcity_${kin}_3(_f)?$`), { clan: true, colors: 24, dark: 1 }))
const K = ALL4 ? 4 : 2, fine4 = [] // jemné překryvy `h4_…`, viz níž
json.h4 = K
// Sídla z ChatGPT (shots/chatgpt/sidla-<rod>.png, pokyny v pokyn-sidla.txt): šest kreseb na listu, nahoře tři velikosti
// v létě, dole tytéž v zimě. Všech šest dostane stejné měřítko (podle největší), aby sídlo rostlo a nezvětšovalo se.
// Obrys z předlohy se při zmenšení místy ztratí, proto se obtahují znovu. Kde list je, přepíše i největší sídlo z Gemini.
for (const kin of [...KINS, 'free', 'barb']) {
  // Jemně přemalovaný list (`sidla-<rod>-jemne.png`, pokyn shots/asf/sidla-jemne) má přednost a dává i podobu `h4_…` v jemnosti jednotek.
  const soft = `shots/chatgpt/sidla-${kin}-jemne.png`, fine = existsSync(soft), file = fine ? soft : `shots/chatgpt/sidla-${kin}.png`; if (!existsSync(file)) continue
  const opt = { clan: 'cyan', colors: fine ? 48 : 24, dark: 1 }, six = parts(decode(readFileSync(file)), 6)
  const k3 = Math.min(...six.map(c => frameOf(c, 64, 96, opt).k))
  six.forEach((c, i) => {
    // Menší sídla o něco přifouknutá (ves 1,4×, městečko 1,16×), ať je vylepšení polí kolem nepřerůstají; přes rám nepřesáhnou.
    const k = Math.min(frameOf(c, 64, 96, opt).k, k3 * [1.4, 1.16, 1][i % 3])
    for (const wave of ['', '_f']) {
      const at = json.frames[`h2_${i < 3 ? '' : 'w'}kcity_${kin}_${i % 3 + 1}${wave}`]?.frame; if (!at) continue
      // o 12 bodů výš: kresba je nízký ostrůvek, na spodní hraně rámu by ležel na dolním cípu pole místo u jeho středu
      const px = fit(c, at.w, at.h, opt, { ...frameOf(c, at.w, at.h, opt), k, bottom: at.h - 13 })
      for (let y = 0; y < at.h; y++) atlas.px.set(px.subarray(y * at.w, (y + 1) * at.w), (at.y + y) * atlas.w + at.x)
      // Kresba stojí na ostrůvku trávy: jeho střed je nejširší řádek ve spodní třetině. Od něj se sídlo zvedá v leporelu.
      let foot = at.h, wide = 0
      for (let y = at.h - 1; y >= at.h * 2 / 3; y--) { let n = 0; for (let x = 0; x < at.w; x++) if (px[y * at.w + x]) n++; if (n > wide) { wide = n; foot = y + 1 } }
      json.frames[`h2_${i < 3 ? '' : 'w'}kcity_${kin}_${i % 3 + 1}${wave}`].foot = foot / at.h
      if (fine) fine4.push({ name: `h4_${i < 3 ? '' : 'w'}kcity_${kin}_${i % 3 + 1}${wave}`, w: at.w * K, h: at.h * K, foot: foot / at.h, px: fit(c, at.w * K, at.h * K, opt, { ...frameOf(c, at.w, at.h, opt), k: k * K, bottom: (at.h - 13) * K }) })
      done++
    }
  })
}
MARVELS.forEach((id, i) => put(`divy-${(i >> 3) + 1}`, i & 7, new RegExp(`^h2_f_m_${id}$`), { colors: 24, dark: 1 }))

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

// Jemné překryvy (`h4_<snímek>`): odznaky rolí, značky u jednotek a rámečky polí v jemnosti klipů z kostí, tedy K× jemnější
// než snímky `h2_`. Přibývají pod atlas; hra je bere místo `h2_` a zmenší o to víc (MapScene.hd, `h4` v atlas.json).
/** List od ChatGPT (dvě řady kreseb) do snímků `h2_<předpona><id>` a jejich jemné podoby. */
function overlays(file, prefix, ids, opt, split = false, merge = false) {
  if (!existsSync(file)) return
  const sh = decode(readFileSync(file)), half = sh.h >> 1
  // Kresby, které se na listu skoro dotýkají: úzké krčky mezi nimi (sloupce s málo body) se vymažou, aby šly rozdělit.
  if (split) for (const top of [0, half]) {
    const n = new Uint32Array(sh.w)
    for (let y = top; y < top + half; y++) for (let x = 0; x < sh.w; x++) if (!magenta(sh.px[y * sh.w + x])) n[x]++
    const max = Math.max(...n)
    for (let x = 0; x < sh.w; x++) if (n[x] < max * 0.2) for (let y = top; y < top + half; y++) sh.px[y * sh.w + x] = 0xff00ffff
  }
  parts(sh, ids.length, merge).forEach((c, i) => {
    const at = json.frames[`h2_${prefix}${ids[i]}`].frame, small = fit(c, at.w, at.h, opt)
    for (let y = 0; y < at.h; y++) atlas.px.set(small.subarray(y * at.w, (y + 1) * at.w), (at.y + y) * atlas.w + at.x)
    fine4.push({ name: `h4_${prefix}${ids[i]}`, w: at.w * K, h: at.h * K, px: fit(c, at.w * K, at.h * K, opt) })
  })
}
overlays('shots/chatgpt/odznaky.png', 'role_', ['scout', 'foot', 'heavy', 'spike', 'bow', 'fast', 'fastbow', 'siege', 'ram', 'ship', 'shipbow'], { clan: 'scarf', dark: 1 }, true)
overlays('shots/chatgpt/znacky.png', 'mk_', ['rank1', 'rank2', 'rank3', 'promo', 'up', 'fort', 'ice', 'range2', 'range3', 'fast', 'z'], { dark: 1 }, false, true)
// Vylepšení polí, suroviny a zvěř přemalované ChatGPT (shots/chatgpt/vylepseni-<n>.png, listy a pořadí z shots/asf/vylepseni/list.cjs):
// každá kresba dostane přesně šířku a místo naší původní (spodní střed obrysu), takže na poli zabírá totéž co dřív.
// Aby s podkladem splývaly, neobtahují se, barvy jsou o něco tlumenější a okraj je do `r` bodů poloprůhledný.
const soften = (px, w, h, r) => {
  const far = new Uint8Array(w * h).fill(r + 1)
  for (let pass = 0; pass <= r; pass++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (far[i] <= pass) continue
    const near = n => (pass ? far[n] === pass - 1 : !(px[n] & 255))
    if (pass === 0 ? !(px[i] & 255) : (!x || near(i - 1) || x === w - 1 || near(i + 1) || !y || near(i - w) || y === h - 1 || near(i + w))) far[i] = pass
  }
  for (let i = 0; i < w * h; i++) {
    if (!(px[i] & 255)) continue
    const [R, G, B] = rgba(px[i]), g = (R * 3 + G * 6 + B) / 10, m = v => Math.round(v + (g - v) * 0.16)
    px[i] = ((m(R) << 24) | (m(G) << 16) | (m(B) << 8) | Math.round(255 * Math.min(1, (far[i] + 0.4) / (r + 1)))) >>> 0
  }
  return px
}
// Stejně se berou listy divů, staveb, stromů, kopců, hor a drobností (shots/asf/vse/list.cjs, seznam v prekresleno.json);
// kresby s `soft: false` (divy, stavby) si obrys nechávají a s podkladem nesplývají.
const read = f => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [])
const repaints = [...read('shots/chatgpt/vylepseni-poradi.json').map((names, n) => ({ file: `shots/chatgpt/vylepseni-${n + 1}.png`, cols: 5, rows: 3, names, soft: true })), ...read('shots/chatgpt/prekresleno.json')]
repaints.forEach(({ file, cols, rows, names, soft }) => {
  if (!existsSync(file)) return
  const sh = decode(readFileSync(file)), opt = soft ? { colors: 32, dark: 1, outline: false } : { colors: 48, dark: 1 }
  const soften_ = soft ? soften : px => px
  names.forEach((name, i) => {
    const at = json.frames[name]?.frame; if (!at) return
    let l = at.w, r = 0, b = 0
    for (let y = 0; y < at.h; y++) for (let x = 0; x < at.w; x++) if (atlas.px[(at.y + y) * atlas.w + at.x + x] & 255) { l = Math.min(l, x); r = Math.max(r, x + 1); b = Math.max(b, y + 1) }
    const c = cell(sh, i, cols, rows), k = (r - l) / (c.r - c.l)
    const fr = q => ({ k: k * q, ax: (c.l + c.r) / 2 - ((l + r) / 2 - at.w / 2) / k, ay: c.b, bottom: b * q })
    fine4.push({ name: name.startsWith('h2_') ? name.replace('h2_', 'h4_') : `h4_${name}`, w: at.w * K, h: at.h * K, px: soften_(fit(c, at.w * K, at.h * K, opt, fr(K)), at.w * K, at.h * K, K) })
    const px = soften_(fit(c, at.w, at.h, opt, fr(1)), at.w, at.h, 1)
    for (let y = 0; y < at.h; y++) atlas.px.set(px.subarray(y * at.w, (y + 1) * at.w), (at.y + y) * atlas.w + at.x)
    // Podoba ve větru (`_w`), kterou list nemá, je táž kresba nahoře ohnutá po větru: dvě zvlášť malované by se mezi sebou lišily a strom by při poryvu poskočil.
    const wat = json.frames[`${name}_w`]?.frame
    if (wat && !names.includes(`${name}_w`) && wat.w === at.w && wat.h === at.h) {
      const lean = (src, w, h, q) => { const out = new Uint32Array(w * h), base = b * q
        for (let y = 0; y < h; y++) { const dx = Math.round(1.5 * q * Math.max(0, (base - y) / base) ** 2); for (let x = dx; x < w; x++) out[y * w + x] = src[y * w + x - dx] }
        return out }
      const fine = fine4[fine4.length - 1], wp = lean(px, at.w, at.h, 1)
      fine4.push({ ...fine, name: `${fine.name}_w`, px: lean(fine.px, fine.w, fine.h, K) })
      for (let y = 0; y < at.h; y++) atlas.px.set(wp.subarray(y * at.w, (y + 1) * at.w), (wat.y + y) * atlas.w + wat.x)
    }
  })
})
// Rámečky polí (dosah, střelba, výběr) nemají malovanou předlohu: jemná podoba se počítá ze šestiúhelníku pole. Bod dostane
// barvu, jakou má naše kresba ve stejné vzdálenosti od hrany (čte se na svislé hraně), takže pruhy zůstanou a šikmé hrany
// jsou rovné; vnitřek (tečky, rysky) je naše kresba zvětšená Scale2x. Obsazené pole (`hex_worked`) je šestiúhelník bez kruhu.
const scale2x = ({ w, h, px }) => {
  const out = new Uint32Array(w * h * 4), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[y * w + x])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1), o = (y * 2) * w * 2 + x * 2
    out[o] = c === a && c !== d && a !== b ? a : p; out[o + 1] = a === b && a !== c && b !== d ? b : p
    out[o + w * 2] = d === c && d !== b && c !== a ? c : p; out[o + w * 2 + 1] = b === d && b !== a && d !== c ? d : p
  }
  return { w: w * 2, h: h * 2, px: out }
}
const HEX = [[32, 0], [64, 16], [64, 48], [32, 64], [0, 48], [0, 16]]
/** Vzdálenost bodu od hrany pole dovnitř (v bodech snímku 64 × 64); záporná vně. */
const inset = (x, y) => Math.min(...HEX.map(([ax, ay], i) => { const [bx, by] = HEX[(i + 1) % 6]; return ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay) }))
for (const name of ['hex_move', 'hex_attack', 'hex_worked', 'hex_cursor_0', 'hex_cursor_1']) {
  const at = json.frames[`h2_${name}`]?.frame; if (!at || at.w !== 64 || at.h !== 64) continue
  const f = { w: 64, h: 64, px: new Uint32Array(64 * 64) }, S = 64 * K, out = new Uint32Array(S * S)
  for (let y = 0; y < 64; y++) f.px.set(atlas.px.subarray((at.y + y) * atlas.w + at.x, (at.y + y) * atlas.w + at.x + 64), y * 64)
  let feat = f
  for (let k = 1; k < K; k *= 2) feat = scale2x(feat)
  for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) {
    const x = (X + 0.5) / K, y = (Y + 0.5) / K, d = inset(x, y)
    if (d < 0) continue
    // Obrysy jsou zúžené na 60 % (pruhy předlohy stlačené k hraně), rám obsazeného pole je tenká linka místo plných rohů.
    const e = Math.floor(d / 0.6)
    out[Y * S + X] = name === 'hex_worked' ? (d < 2.4 ? 0xffffffff : 0)
      : d < 5 ? (e < 5 ? f.px[24 * 64 + (x < 32 ? e : 63 - e)] : 0) : feat.px[Y * S + X]
  }
  fine4.push({ name: `h4_${name}`, w: S, h: S, px: out })
}
// Voda: jemné snímky hladiny se počítají. Vlnky jsou součet vln, jejichž perioda sedí na mřížku polí (o 32 bodů vpravo
// a o 16 vpravo a 24 dolů je vzor tentýž), takže vzor nemá šev ani tam, kde se pole překrývají; osm snímků se
// vrací na začátek. Barvy jsou z naší kresby vody (základ, světlejší vlnka, odlesk, tmavší prohlubeň).
{
  const WAVES = [[0, 2, 1, 0.5, 0.3], [1, 2, -1, 0.4, 1.7], [1, 4, 2, 0.32, 4.1], [3, 5, 1, 0.22, 2.6], [1, -3, -2, 0.25, 5.2]] // [m, n, oběhů za smyčku, váha, fáze]
  const wave = (x, y, t) => WAVES.reduce((v, [m, n, c, a, ph]) => v + a * Math.sin(2 * Math.PI * (m * x / 32 + (n - m / 2) * y / 24 + c * t) + ph), 0)
  const hex32 = (x, y) => inset(x * 2, y * 2) / 2
  for (const look of ['ocean', 'coast', 'deep']) {
    const at = json.frames[`t_${look}_0`]?.frame; if (!at || at.w !== 32 || at.h !== 32) continue
    const count = new Map()
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const p = atlas.px[(at.y + y) * atlas.w + at.x + x]; if (p & 255) count.set(p, (count.get(p) ?? 0) + 1) }
    const cols = [...count].sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 4), lum = p => { const [r, g, b] = rgba(p); return r * 3 + g * 6 + b }
    const base = cols[0], rest = cols.slice(1).sort((a, b) => lum(a) - lum(b)), dark = lum(rest[0]) < lum(base) ? rest[0] : base, lights = rest.filter(p => lum(p) > lum(base))
    const light = lights[0] ?? base, glint = lights[lights.length - 1] ?? base, S = 32 * K
    for (let f = 0; f < 8; f++) {
      const out = new Uint32Array(S * S)
      for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) {
        const x = (X + 0.5) / K, y = (Y + 0.5) / K, d = hex32(x, y); if (d < 0) continue
        // u hrany pole vlnky slábnou: pole hrají každé od jiného snímku (jinak by moře vypadalo jako tapeta), takže přes hranu nenavazují
        const v = wave(x, y, f / 8) * Math.min(1, 0.55 + d / 6)
        out[Y * S + X] = v > 1.12 ? glint : v > 0.78 ? light : v < -0.95 ? dark : base
      }
      fine4.push({ name: `h4_t_${look}_${f}`, w: S, h: S, px: out })
    }
  }
}
{
  // pozdější list kresbu téhož jména nahrazuje (opravné listy, třeba šestiúhelníkové ohrady na listu 5)
  const last = new Map(fine4.map(f => [f.name, f])); fine4.splice(0, fine4.length, ...last.values())
  let x = 0, y = atlas.h, rowH = 0
  for (const f of fine4) { if (x + f.w > atlas.w) { x = 0; y += rowH; rowH = 0 } f.x = x; f.y = y; x += f.w; rowH = Math.max(rowH, f.h) }
  const px = new Uint32Array(atlas.w * (y + rowH)); px.set(atlas.px); atlas.px = px; atlas.h = y + rowH
  if (json.meta?.size) json.meta.size.h = atlas.h
  for (const f of fine4) {
    for (let yy = 0; yy < f.h; yy++) px.set(f.px.subarray(yy * f.w, (yy + 1) * f.w), (f.y + yy) * atlas.w + f.x)
    json.frames[f.name] = { frame: { x: f.x, y: f.y, w: f.w, h: f.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: f.w, h: f.h }, sourceSize: { w: f.w, h: f.h }, ...(f.foot ? { foot: f.foot } : {}) }
  }
}

// Křeččí klipy z kostí (shots/asf/anim/kosti/stroj.cjs): snímky 192 × 100 se zemí na řádku 92 se zmenší jedním měřítkem
// a jednou paletou na roli (jinak by barvy mezi snímky poblikávaly) a uloží se na vlastní stránku rodu `kosti-<rod>.png` jako `u_bzahi<typ>h_k<n>` (atlas.json je vyjmenuje v `kostiPages`).
// Co je který klip, říká `kosti` v `kosti-<rod>.json` (načítá src/view/nationArt.ts, čte src/view/boneClips.ts); základní snímek 42 × 42 je výřez prvního
// snímku klidu, takže na sebe klip a stojící jednotka sedí na bod. `o` je střed toho výřezu v rámu klipu.
// Jemnost: kolikrát menší body než zbytek atlasu (hra snímek o to zmenší). Výchozí 2; role v KOSTI4=bojovnik,zved dostanou 4.
const KOSTI = 'shots/asf/anim/kosti/sady', FOUR = (process.env.KOSTI4 ?? '').split(',')
const BONE = { zved: ['scout', 'squirrel', 'squirrel_0'], bojovnik: ['warrior', 'templar'], kopinik: ['spearman', 'hoplite'], lucistnik: ['archer', 'camel', 'hunter', 'chariot'], spanek: ['sleep'], tezky: ['swordsman', 'axeman'], najezdnik: ['horseman', 'raider'], osadnik: ['settler'], delnik: ['worker', 'workerb'], 'lod-clun': ['boat'], 'lod-vor': ['galley'], 'lod-velkyvor': ['trireme'],
  krosnar: ['trader'], vrhac: ['crossbow'], pancernik: ['manatarms'], trkac: ['knight'], 'stroj-katapult': ['catapult', 'ballista'], 'stroj-prak': ['trebuchet'], 'stroj-klada': ['ram'], 'stroj-posed': ['tower'], 'stroj-posed-o': ['tower_o'] } // tower_o = obsazený posed (snímek `u_bzahitowerh_o`)
// Práce s jiným nářadím než lopatou: klip `prace` z dělníka vykresleného s tím nářadím (motyka zatím krumpáčem, pila sekerou).
const TOOLS = { prace_pick: 'delnik-krumpac', prace_hoe: 'delnik-krumpac', prace_hammer: 'delnik-kladivo', prace_saw: 'delnik-sekera' }
// Těla ostatních rodů kreslil Codex póza za pózu podle křečka (shots/asf/rody), nástroje a pohyb mají společné; bobří lodě jsou jeden stojící snímek (shots/asf/lode-aur/sada.cjs).
// Zvláštní jednotka rodu má vlastní kresbu těla (sady/<rod>-spec-…, shots/asf/spec) a medvědí balista vlastní stroj; kde sada je, základní role jednotku pouští.
const UNIQUE = { aur: 'chariot', khar: 'axeman', thal: 'hoplite', sylv: 'hunter', tark: 'raider', zahi: 'camel', lume: 'templar' }
const BONES = Object.fromEntries(['zahi', 'aur', 'khar', 'thal', 'sylv', 'tark', 'morv', 'lume', 'barb', 'free'].map(k => [k, { ...BONE, ...(UNIQUE[k] ? { spec: [UNIQUE[k]] } : {}), 'stroj-balista': ['ballista'] }]))
mkdirSync(DST, { recursive: true })
for (const [kin, roles] of Object.entries(BONES)) {
  const added = [], page = { frames: {}, kosti: {} }
  const pre = kin === 'zahi' ? '' : `${kin}-` // sady ostatních rodů: sady/<rod>-<role>-<klip> (stroj.cjs s ROD=<rod>)
  const has = role => existsSync(`${KOSTI}/${pre}${role}-klid/motion.json`)
  const own = new Set(['spec', 'stroj-balista'].filter(has).flatMap(r => roles[r]))
  for (const [role, list] of Object.entries(roles)) {
    if (!has(role)) continue
    const units = role === 'spec' || role === 'stroj-balista' ? list : list.filter(u => !own.has(u))
    const frames = [], seen = new Map(), clips = {}
    const add = (dir, name) => {
      if (!existsSync(`${KOSTI}/${dir}/motion.json`)) return
      const m = JSON.parse(readFileSync(`${KOSTI}/${dir}/motion.json`, 'utf8'))
      const f = m.durationsMs.map((_, i) => {
        const buf = readFileSync(`${KOSTI}/${dir}/hd/frame_${String(i).padStart(3, '0')}.png`), key = buf.toString('base64')
        if (!seen.has(key)) { seen.set(key, frames.length); frames.push(decode(buf)) }
        return seen.get(key)
      })
      clips[name] = { f, ms: m.durationsMs, loop: m.loop, hit: m.hit }
    }
    for (const c of ['klid', 'vtipek', 'chuze', 'vztyceni', 'taseni', 'utok', 'utok_n', 'utok_d', 'prace', 'navrat', 'smrt']) add(`${pre}${role}-${c}`, c)
    if (role === 'delnik') for (const [name, dir] of Object.entries(TOOLS)) add(`${pre}${dir}-prace`, name)
    const W = frames[0].w, H = frames[0].h, n = W * H, all = { px: new Uint32Array(n * frames.length) }
    frames.forEach((f, i) => all.px.set(f.px, i * n))
    const D = ALL4 || FOUR.includes(role) ? 4 : 2, KK = 0.6 * D / 4, GROUND = 92 * 4 // jemné snímky jsou 4× větší než hrubé
    quantize(all, 16 * D, 'scarf') // srst těchhle kreseb je žlutější než z Gemini, látku pozná jen podle chybějící modré
    const fw = Math.ceil(W * KK / 2) * 2 + 2, fh = Math.ceil(H * KK) + 2, fr = { k: KK, ax: W / 2, ay: GROUND, bottom: fh - 1 }
    const small = frames.map((f, i) => fit({ w: W, h: H, px: f.px, idx: all.idx.subarray(i * n, (i + 1) * n), pal: all.pal, dark: all.dark }, fw, fh, { clan: true }, fr))
    const box = list => { let l = fw, t = fh, r = 0, b = 0; for (const px of list) for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (px[y * fw + x]) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1) } return { l, t, r, b } }
    const B = box(small), still = box([small[clips.klid.f[0]]]), cx = Math.round((still.l + still.r) / 2)
    // Rám je kolem středu jednotky souměrný: Phaser při zrcadlení otáčí kresbu uvnitř rámu, nesouměrný by jednotku při pohledu doleva posunul.
    const half = Math.max(cx - B.l, B.r - cx), bw = 2 * half, bh = fh - B.t
    B.l = cx - half
    const src = `${kin}${units[0].replace('_', '')}`
    small.forEach((px, i) => {
      added.push({ name: `u_b${src}h_k${i}`, w: bw, h: bh, px, sx: B.l, sy: B.t, fw })
    })
    for (const u of units) {
      const at = json.frames[`u_b${kin}${u.includes('_') ? u.replace('_', 'h_') : u + 'h'}`]?.frame; if (!at) continue
      // základní snímek (rozhraní, hrubá hustota atlasu): první snímek klidu zmenšený ještě D×, vystředěný
      const i0 = clips.klid.f[0], c0 = { w: W, h: H, px: frames[i0].px, idx: all.idx.subarray(i0 * n, (i0 + 1) * n), pal: all.pal, dark: all.dark }
      const px = fit(c0, at.w, at.h, { clan: true }, { k: KK / D, ax: W / 2 + (cx - fw / 2) / KK, ay: GROUND, bottom: at.h - 1 })
      for (let y = 0; y < at.h; y++) atlas.px.set(px.subarray(y * at.w, (y + 1) * at.w), (at.y + y) * atlas.w + at.x)
      page.kosti[`${kin}${u}`] = { src, d: D, o: [0.5, (fh - 21 * D - B.t) / bh], clips }
    }
  }
  if (added.length) {
    // Stránka rodu: nejužší šířka, při které výška nepřeroste 8192 px (nejvyšší textura slabších karet).
    let w, h
    for (w of [2048, 4096, 8192]) {
      let x = 0, y = 0, rowH = 0
      for (const a of added) { if (x + a.w > w) { x = 0; y += rowH; rowH = 0 } a.x = x; a.y = y; x += a.w; rowH = Math.max(rowH, a.h) }
      h = y + rowH
      if (h <= 8192) break
    }
    if (h > 8192) throw new Error(`kosti: stránka rodu je vysoká ${h} px`)
    const px = new Uint32Array(w * h)
    for (const a of added) {
      page.frames[a.name] = { x: a.x, y: a.y, w: a.w, h: a.h }
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const sx = a.sx + x; if (sx >= 0 && sx < a.fw) px[(a.y + y) * w + a.x + x] = a.px[(a.sy + y) * a.fw + sx] }
    }
    writeFileSync(`${DST}/kosti-${kin}.png`, encode(w, h, px))
    writeFileSync(`${DST}/kosti-${kin}.json`, JSON.stringify(page) + '\n')
    ;(json.kostiPages ??= []).push(kin)
    console.log(`kosti: ${added.length} snímků klipů, stránka ${kin} ${w} × ${h}`)
  }
  writeFileSync(`${DST}/atlas.png`, encode(atlas.w, atlas.h, atlas.px))
  writeFileSync(`${DST}/atlas.json`, JSON.stringify(json, null, 1) + '\n')
}

// Obrázky rozhraní: kopie našich jemných a přes ně portréty vůdců z Gemini (celý čtverec i s pozadím, bez obrysu).
cpSync('public/assets/ui2', `${DST}/ui2`, { recursive: true })
let portraits = 0
if (sheet('portrety')) KINS.forEach((kin, i) => { writeFileSync(`${DST}/ui2/p_b_${kin}.png`, encode(96, 96, fit(cell(sheet('portrety'), i), 96, 96, { outline: false, fill: true }))); portraits++ })
// Ikony staveb a diplomacie přemalované ChatGPT (shots/chatgpt/ikony-<n>.png, pořadí z shots/asf/vse/list-ui.cjs): 4× jemnější než naše, rozhraní je zmenšuje samo.
for (const { file, names } of read('shots/chatgpt/ikony.json')) {
  if (!existsSync(file)) continue
  const sh = decode(readFileSync(file))
  names.forEach((name, i) => writeFileSync(`${DST}/ui2/${name}.png`, encode(160, 160, fit(cell(sh, i, 5, 3), 160, 160, { colors: 48, dark: 1 }))))
}
// Obrázky mapy v rozhraní (encyklopedie, nápověda) z jemných snímků atlasu, ať se neliší od mapy.
for (const file of readdirSync(`${DST}/ui2`)) {
  const n = file.slice(0, -4), f = json.frames[[`h4_${n}`, `h4_${n.replace(/^i_/, 'ih_')}_1`, `h4_${n.replace(/^r_/, 'rh_')}`, `h4_${n.replace(/^an_/, 'anh_')}`].find(k => /^(f|d|i|r|an)_/.test(n) && json.frames[k])]?.frame
  if (!f) continue
  const px = new Uint32Array(f.w * f.h)
  for (let y = 0; y < f.h; y++) px.set(atlas.px.subarray((f.y + y) * atlas.w + f.x, (f.y + y) * atlas.w + f.x + f.w), y * f.w)
  writeFileSync(`${DST}/ui2/${file}`, encode(f.w, f.h, px))
}
// Stůl pod leporelem a ptáci (shots/asf/vse/drobne.cjs).
for (const f of ['stul.png', 'ptaci.png', 'karton.png']) if (existsSync(`shots/chatgpt/${f}`)) cpSync(`shots/chatgpt/${f}`, `${DST}/${f}`)
console.log(`gemini: ${done} snímků v atlasu, ${portraits} portrétů; chybějící listy: ${[...sheets].filter(([, s]) => !s).map(([n]) => n).length || 'žádné'}`)
