// Povrch pevniny namalovaný jako jedna souvislá plocha přes celou mapu, pixel po pixelu.
// Hranice mezi terény se vlní nezávisle na hexové mřížce, odstíny a terénní vlny určuje šum ve světových
// souřadnicích, takže se nic neopakuje po polích. Voda zůstává průhledná – animovaná vodní pole leží pod tím.
// I pobřeží se vlní nezávisle na mřížce: souš místy přesahuje do vodního pole a moře se zakusuje do souše.
// K povrchu patří čtyři snímky příboje (pěna a mělčina podél skutečné čáry břehu).
import { TERRAIN } from '../game/data.ts'
import { ROW_H, TILE_W, hexCenter, pixelToHex } from '../game/hex.ts'
import type { GameState } from '../game/types.ts'

const NONE = 0, WATER = 1, GRASS = 2, PLAINS = 3, DESERT = 4, HILLS = 5, MOUNTAIN = 6, BEACH = 7
const KIND: Record<string, number> = { ocean: WATER, coast: WATER, grass: GRASS, plains: PLAINS, desert: DESERT, hills: HILLS, mountain: MOUNTAIN }

/** Barva z palety (art/art.px.js) jako pixel ABGR pro Uint32Array nad ImageData. */
const c = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0 }
const h = c('#8ed65a'), m = c('#6cc24c'), g = c('#62b846'), n = c('#57ad43'), G = c('#3f9440'), H = c('#2a6f3c')
const q = c('#e6dc78'), p = c('#c9c458'), j = c('#bcb84e'), P = c('#9fa644'), Q = c('#7c8a3a')
const z = c('#f8e6a4'), s_ = c('#ecca78'), S = c('#d9ad5c'), Z = c('#b07f42')
const A = c('#b4c95a'), e = c('#93ad48'), K = c('#6f8a40')
const w = c('#f7f5ee'), W = c('#cdd6e6'), u = c('#b3bac9'), t = c('#8a90a2'), T = c('#5c6278')
const x_ = c('#fff0a0'), r = c('#d6453d')
const SEA = c('#4cc0cc'), FOAM = c('#f7f5ee'), RIPPLE = c('#9aeae2')

function hash01(x: number, y: number, k: number): number {
  let v = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(k + 7, 1274126177)) | 0
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
/** Hladký šum 0–1. */
function vn(x: number, y: number, k: number): number {
  const xi = Math.floor(x), yi = Math.floor(y)
  const fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const a = hash01(xi, yi, k), b = hash01(xi + 1, yi, k), d = hash01(xi, yi + 1, k), f = hash01(xi + 1, yi + 1, k)
  return a + (b - a) * sx + (d - a) * sy + (a - b - d + f) * sx * sy
}
/** Ztmavení do stínu (směs s tmavou barvou obrysů). */
function shade(col: number): number {
  const mix = (v: number, to: number) => Math.round(v * 0.7 + to * 0.3)
  return (0xff000000 | (mix((col >> 16) & 255, 0x26) << 16) | (mix((col >> 8) & 255, 0x14) << 8) | mix(col & 255, 0x1a)) >>> 0
}

/** Vzdálenost každého pixelu k nejbližšímu pixelu se značkou `seed` (dvouprůchodová, s úhlopříčkami). */
function distanceTo(mask: Uint8Array, seed: number, cw: number, ch: number): Float32Array {
  const d = new Float32Array(cw * ch)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] === seed ? 0 : 1e6
  const D = Math.SQRT2
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x
    let v = d[i]
    if (x > 0) v = Math.min(v, d[i - 1] + 1)
    if (y > 0) { v = Math.min(v, d[i - cw] + 1); if (x > 0) v = Math.min(v, d[i - cw - 1] + D); if (x < cw - 1) v = Math.min(v, d[i - cw + 1] + D) }
    d[i] = v
  }
  for (let y = ch - 1; y >= 0; y--) for (let x = cw - 1; x >= 0; x--) {
    const i = y * cw + x
    let v = d[i]
    if (x < cw - 1) v = Math.min(v, d[i + 1] + 1)
    if (y < ch - 1) { v = Math.min(v, d[i + cw] + 1); if (x < cw - 1) v = Math.min(v, d[i + cw + 1] + D); if (x > 0) v = Math.min(v, d[i + cw - 1] + D) }
    d[i] = v
  }
  return d
}

/**
 * @param deep pole oceánu kreslená jako hlubina (viz MapScene.findDeep)
 * @returns `sea` je jednobarevný podklad pod animovanými vodními poli: kdyby mezi dvěma poli při vykreslení
 * zůstala vlasová mezera, prosvítá jím voda, ne tmavé pozadí.
 */
export function paintGround(s: GameState, deep: Uint8Array): { ground: ImageData; shore: ImageData[]; sea: ImageData } {
  const cw = s.W * TILE_W + 16, ch = s.H * ROW_H + 8
  const img = new ImageData(cw, ch)
  const out = new Uint32Array(img.data.buffer)
  // Každá mapa má vlastní šum.
  let seed = 0
  for (let i = 0; i < s.tiles.length; i += 7) seed = (seed * 31 + s.tiles[i].variant + KIND[s.tiles[i].t]) % 9973
  const tileKind = new Uint8Array(s.tiles.length)
  for (let i = 0; i < s.tiles.length; i++) tileKind[i] = KIND[s.tiles[i].t] ?? (TERRAIN[s.tiles[i].t].land ? GRASS : WATER)
  // Které pole leží pod kterým pixelem.
  const hexAt = new Int32Array(cw * ch)
  for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
    const [hx, hy] = pixelToHex(px + 0.5, py + 0.5)
    hexAt[py * cw + px] = hx >= 0 && hy >= 0 && hx < s.W && hy < s.H ? hy * s.W + hx : -1
  }
  const tileAt = (px: number, py: number): number => {
    const ix = Math.round(px), iy = Math.round(py)
    return ix < 0 || iy < 0 || ix >= cw || iy >= ch ? -1 : hexAt[iy * cw + ix]
  }
  const kindAt = (px: number, py: number): number => { const i = tileAt(px, py); return i < 0 ? NONE : tileKind[i] }
  const pick = (list: number[], i: number): number => list[i < 0 ? 0 : i >= list.length ? list.length - 1 : i]
  /** Jak moc je svah v bodě přivrácený ke světlu (zleva shora): kladné = osvětlený, záporné = ve stínu. */
  const slope = (px: number, py: number, sx: number, sy: number, k: number, d: number, k2 = -1, sx2 = 1, sy2 = 1, a2 = 0): number => {
    const f = (x: number, y: number) => vn(x / sx, y / sy, k) + (k2 >= 0 ? vn(x / sx2, y / sy2, k2) * a2 : 0)
    return f(px + d, py + d) - f(px - d, py - d)
  }
  // 1. Co je kde: 0 = mimo mapu, WATER = moře, jinak druh souše. Hranice terénů se neurčují přímo, ale v bodě
  //    posunutém šumem, takže hrany hexů zmizí; břeh se vlní méně, aby bylo pořád jasné, které pole je voda.
  const kindMap = new Uint8Array(cw * ch)
  for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
    const at = py * cw + px
    const own = hexAt[at]
    if (own < 0) continue
    const ownK = tileKind[own]
    const jx = (vn(px / 19, py / 19, seed + 1) - 0.5) * 15 + (vn(px / 6, py / 6, seed + 2) - 0.5) * 5 + (hash01(px, py, 3) - 0.5) * 1.4
    const jy = (vn(px / 19, py / 19, seed + 4) - 0.5) * 13 + (vn(px / 6, py / 6, seed + 5) - 0.5) * 4 + (hash01(px, py, 6) - 0.5) * 1.4
    let shoreK = kindAt(px + jx * 0.5, py + jy * 0.5)
    if (shoreK === NONE) shoreK = ownK
    if (shoreK === WATER) { kindMap[at] = WATER; continue }
    const k = kindAt(px + jx, py + jy)
    kindMap[at] = k > WATER ? k : shoreK
  }
  const toWater = distanceTo(kindMap, WATER, cw, ch)
  const landMask = new Uint8Array(cw * ch)
  for (let i = 0; i < landMask.length; i++) landMask[i] = kindMap[i] > WATER ? 1 : 0
  const toLand = distanceTo(landMask, 1, cw, ch)

  // 2. Barvy souše.
  for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
    const at = py * cw + px
    let k = kindMap[at]
    if (k === NONE) continue
    const own = hexAt[at]
    if (k === WATER) {
      // Zátoka zakousnutá do pole souše: pod ní žádné vodní pole není, vodu doplní povrch sám.
      if (tileKind[own] !== WATER) out[at] = SEA
      continue
    }
    let col = g
    if (k === GRASS) {
      const v = vn(px / 46, py / 38, seed + 10) * 0.6 + vn(px / 9, py / 6, seed + 11) * 0.4
      let ti = v < 0.44 ? 0 : v < 0.58 ? 1 : 2
      const sl = slope(px, py, 26, 20, seed + 12, 2)
      if (sl > 0.075) ti++; else if (sl < -0.085) ti--
      col = pick([n, g, m, h], ti)
    } else if (k === PLAINS) {
      const v = vn(px / 44, py / 36, seed + 13) * 0.6 + vn(px / 10, py / 6, seed + 14) * 0.4
      let ti = v < 0.45 ? 1 : v < 0.62 ? 2 : 3
      const sl = slope(px, py, 26, 20, seed + 15, 2)
      if (sl > 0.085) ti++; else if (sl < -0.085) ti--
      col = pick([P, j, p, q], ti)
    } else if (k === DESERT) {
      // Duny: světlý hřeben a pod ním stín, v pásech prohnutých šumem.
      const wave = py + (vn(px / 26, py / 26, seed + 30) - 0.5) * 34 + px * 0.22
      const ph = ((wave % 8) + 8) % 8
      col = s_
      if (vn(px / 13, py / 9, seed + 31) > 0.42) { if (ph < 1) col = z; else if (ph < 2.3) col = S }
      else if (vn(px / 10, py / 7, seed + 33) > 0.68) col = z
    } else if (k === HILLS) {
      const sl = slope(px, py, 11, 8, seed + 40, 1.5, seed + 41, 25, 21, 0.7)
      col = sl > 0.06 ? A : sl < -0.06 ? K : e
    } else {
      // Skalnatý, tmavší podklad hor.
      const sl = slope(px, py, 9, 7, seed + 42, 1.5, seed + 43, 22, 18, 0.7)
      col = sl > 0.07 ? e : sl < -0.06 ? H : K
    }
    // Pláž: pruh písku podél vody, různě široký; u vody tmavší mokrý písek.
    const reach = 2.2 + vn(px / 7, py / 7, seed + 60) * 3.6
    if (toWater[at] < reach) { col = toWater[at] < reach * 0.45 ? s_ : z; k = BEACH; kindMap[at] = BEACH }
    // Hora vrhá stín na východ a jihovýchod.
    if (tileKind[own] !== MOUNTAIN) {
      let dark = false
      for (const [ox, oy, rad, dith] of [[8, 4, 13, 0], [15, 7, 10, 1]] as const) {
        const ti = tileAt(px - ox, py - oy)
        if (ti < 0 || tileKind[ti] !== MOUNTAIN) continue
        const [mx, my] = hexCenter(ti % s.W, (ti / s.W) | 0)
        if (Math.hypot(px - ox - mx, (py - oy - my - 3) * 1.2) < rad && (!dith || (px + py) % 2 === 0)) dark = true
      }
      if (dark) col = shade(col)
    }
    out[at] = col
  }

  // Drobná kresba: trsy, květy, stébla, kamínky. Jen tam, kde se celá vejde do jednoho terénu.
  const dot = (px: number, py: number, k: number, col: number): void => {
    if (px < 0 || py < 0 || px >= cw || py >= ch || kindMap[py * cw + px] !== k) return
    out[py * cw + px] = col
  }
  for (let py = 1; py < ch - 1; py++) for (let px = 1; px < cw - 1; px++) {
    const k = kindMap[py * cw + px]
    if (k <= WATER || k === BEACH) continue
    const v = hash01(px, py, seed + 20)
    if (k === GRASS) {
      if (v < 0.011) { dot(px, py, k, G); dot(px - 1, py - 1, k, h); dot(px + 1, py - 1, k, h) }
      else if (v < 0.017) dot(px, py, k, G)
      else if (v < 0.029 && vn(px / 30, py / 30, seed + 21) > 0.6) { dot(px, py, k, [w, x_, r, w][Math.floor(hash01(px, py, 22) * 4)]); dot(px, py + 1, k, G) }
    } else if (k === PLAINS) {
      if (v < 0.012) { const len = 2 + Math.floor(hash01(px, py, 23) * 2); for (let i = 0; i < len; i++) dot(px + i, py, k, P) }
      else if (v < 0.018) { dot(px, py, k, Q); dot(px - 1, py - 1, k, q); dot(px + 1, py - 1, k, q) }
      else if (v < 0.023 && vn(px / 28, py / 28, seed + 24) > 0.55) { dot(px, py, k, G); dot(px, py - 1, k, m) }
    } else if (k === DESERT) {
      if (v < 0.004) { dot(px, py, k, Z); dot(px - 1, py, k, z) }
    } else if (k === HILLS) {
      if (v < 0.006) { dot(px, py, k, G); dot(px, py - 1, k, h) }
      else if (v < 0.009) { dot(px, py, k, u); dot(px + 1, py, k, t) }
    } else if (k === MOUNTAIN) {
      if (v < 0.02) { dot(px, py, k, u); dot(px + 1, py, k, t); dot(px, py + 1, k, T) }
      else if (v < 0.026) dot(px, py, k, W)
    }
  }

  // 3. Příboj: pěna se ve čtyřech snímcích přelévá k písku a zpět, za ní řídké vlnky a průsvitná mělčina.
  const shore: ImageData[] = []
  const SHALLOW = (RIPPLE & 0x00ffffff) | (0x50 << 24)
  for (let f = 0; f < 4; f++) {
    const fi = new ImageData(cw, ch), fo = new Uint32Array(fi.data.buffer)
    const off = [0, 0.7, 1.4, 0.7][f]
    for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
      const at = py * cw + px
      if (kindMap[at] !== WATER) continue
      const d = toLand[at]
      if (d > 8) continue
      const wv = vn(px / 5, py / 5, seed + 70) * 1.3
      if (d < 0.9 + off) fo[at] = z
      else if (d < 2.1 + off + wv * 0.5) fo[at] = FOAM
      else if (d < 3.6 + off + wv && (px + (py >> 1) * 3 + f) % 5 < 2 && hash01(px >> 1, py, 71) < 0.6) fo[at] = RIPPLE
      else if (d < 5 + wv * 1.6) fo[at] = SHALLOW
    }
    shore.push(fi)
  }
  const seaImg = new ImageData(cw, ch), so = new Uint32Array(seaImg.data.buffer)
  const OCEAN = c('#2c5fb4'), DEEP = c('#214896')
  for (let i = 0; i < so.length; i++) {
    const ti = hexAt[i]
    if (ti >= 0) so[i] = tileKind[ti] !== WATER || s.tiles[ti].t === 'coast' ? SEA : deep[ti] ? DEEP : OCEAN
  }
  return { ground: img, shore, sea: seaImg }
}
