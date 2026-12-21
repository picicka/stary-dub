// Přehledové listy divů hvozdu z vykreslených obrázků (art/out/sprites nebo uložená kopie).
//   node scripts/divy-sheet.mjs sheet <složka> <výstup.png>            všech 17 obrázků na mapu ve velkém zvětšení + ikony
//   node scripts/divy-sheet.mjs compare <před> <po> <výstup.png>       před/po vedle sebe s popiskem
//   node scripts/divy-sheet.mjs row <složka> <výstup.png> jméno...     libovolné obrázky vedle sebe ve skutečné velikosti ×3 (srovnání měřítka)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { decode, encode } from './fine.mjs'
const IDS = ['dam', 'anthill', 'honey', 'burrow', 'vault', 'owlnest', 'circle', 'roots', 'beacon', 'icecave', 'mazeroot', 'mound', 'scarecrow', 'belfry', 'amber', 'machine', 'site']
const GRASS = 0x62b846ff, GRASS2 = 0x4fa03fff, INK = 0x1a1426ff, PAPER = 0xf7f5eeff
const canvas = (w, h, bg) => ({ w, h, px: new Uint32Array(w * h).fill(bg) })
const load = (dir, name) => { const f = `${dir}/${name}.png`; return existsSync(f) ? decode(readFileSync(f)) : null }
function blit(dst, src, x0, y0, z) {
  if (!src) return
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const p = src.px[y * src.w + x], a = p & 255
    if (!a) continue
    for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) {
      const X = x0 + x * z + i, Y = y0 + y * z + j
      if (X < 0 || Y < 0 || X >= dst.w || Y >= dst.h) continue
      const o = Y * dst.w + X, q = dst.px[o]
      const mix = (s) => Math.round((((p >>> s) & 255) * a + ((q >>> s) & 255) * (255 - a)) / 255)
      dst.px[o] = ((mix(24) << 24) | (mix(16) << 16) | (mix(8) << 8) | 255) >>> 0
    }
  }
}
// Obrys pole (špičatý hex 32 × 32 pod vysokým obrázkem 32 × 48), aby bylo vidět, jak div na poli sedí.
function hexMark(dst, x0, y0, z) {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const h = y < 8 ? 1 + 2 * y : y > 23 ? 1 + 2 * (31 - y) : 16
    if (x < 16 - h || x >= 16 + h) continue
    for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) dst.px[(y0 + (y + 16) * z + j) * dst.w + x0 + x * z + i] = GRASS2
  }
}
const FONT = { a: '010101111101101', b: '110101110101110', c: '011100100100011', d: '110101101101110', e: '111100110100111', f: '111100110100100', g: '011100101101011', h: '101101111101101', i: '111010010010111', j: '001001001101010', k: '101101110101101', l: '100100100100111', m: '101111111101101', n: '110101101101101', o: '010101101101010', p: '110101110100100', r: '110101110101101', s: '011100010001110', t: '111010010010010', u: '101101101101011', v: '101101101101010', w: '101101111111101', y: '101101010010010', z: '111001010100111', '_': '000000000000111' }
function text(dst, s, x0, y0, z, col = INK) {
  for (const [k, ch] of [...s].entries()) { const g = FONT[ch]; if (!g) continue; for (let i = 0; i < 15; i++) if (g[i] === '1') for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) dst.px[(y0 + ((i / 3) | 0) * z + b) * dst.w + x0 + k * 4 * z + (i % 3) * z + a] = col }
}
const [mode, ...arg] = process.argv.slice(2)
if (mode === 'sheet') {
  const [dir, out] = arg, Z = 4, CW = 64 * Z + 16, CH = 96 * Z + 16, cols = 6
  const c = canvas(cols * CW, 3 * CH + 110, GRASS)
  IDS.forEach((id, k) => { const x = (k % cols) * CW + 8, y = ((k / cols) | 0) * CH + 8; hexMark(c, x, y, Z * 2); blit(c, load(dir, `h2_f_m_${id}`), x, y, Z) })
  for (let i = 0; i < c.w * 110; i++) c.px[3 * CH * c.w + i] = 0x2c2c36ff
  IDS.slice(0, 16).forEach((id, k) => blit(c, load(dir, `b_${id}`), 10 + k * 100, 3 * CH + 15, 4))
  writeFileSync(out, encode(c.w, c.h, c.px))
} else if (mode === 'compare') {
  const [a, b, out] = arg, Z = 3, CW = 2 * 64 * Z + 40, CH = 96 * Z + 40, cols = 4, rows = Math.ceil(IDS.length / cols)
  const c = canvas(cols * CW, rows * CH, GRASS)
  IDS.forEach((id, k) => {
    const x = (k % cols) * CW + 10, y = ((k / cols) | 0) * CH + 30
    for (let i = 0; i < (CW - 8) * 22; i++) c.px[(y - 26 + ((i / (CW - 8)) | 0)) * c.w + x - 6 + (i % (CW - 8))] = PAPER
    text(c, id, x, y - 22, 3)
    hexMark(c, x, y, Z * 2); hexMark(c, x + 64 * Z + 16, y, Z * 2)
    blit(c, load(a, `h2_f_m_${id}`), x, y, Z); blit(c, load(b, `h2_f_m_${id}`), x + 64 * Z + 16, y, Z)
    blit(c, load(a, `b_${id}`), x + 64 * Z - 30, y, 2); blit(c, load(b, `b_${id}`), x + 2 * 64 * Z - 14, y, 2)
  })
  writeFileSync(out, encode(c.w, c.h, c.px))
} else if (mode === 'zoom') {
  // několik divů ve velkém zvětšení s obrysem pole
  const [dir, out, ...ids] = arg, Z = 5, c = canvas(ids.length * (64 * Z + 10) + 10, 96 * Z + 20, GRASS)
  ids.forEach((id, k) => { hexMark(c, 10 + k * (64 * Z + 10), 10, Z * 2); blit(c, load(dir, `h2_f_m_${id}`), 10 + k * (64 * Z + 10), 10, Z) })
  writeFileSync(out, encode(c.w, c.h, c.px))
} else if (mode === 'row') {
  const [dir, out, ...names] = arg, Z = 3, imgs = names.map((n) => load(dir, n))
  const c = canvas(imgs.reduce((s, i) => s + (i ? i.w * Z + 6 : 0), 6), Math.max(...imgs.map((i) => (i ? i.h : 0))) * Z + 12, GRASS)
  let x = 6
  for (const i of imgs) { if (!i) continue; blit(c, i, x, c.h - 6 - i.h * Z, Z); x += i.w * Z + 6 }
  writeFileSync(out, encode(c.w, c.h, c.px))
} else { console.error('použití: sheet|compare|row, viz hlavička'); process.exit(1) }
