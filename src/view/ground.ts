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
// (DUNE_SHADE se nejmenuje S jako v paletě: S je v paintGround hustota povrchu)
const z = c('#f8e6a4'), s_ = c('#ecca78'), DUNE_SHADE = c('#d9ad5c'), Z = c('#b07f42')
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
 * @param S hustota povrchu: 1 = jeden bod na pixel kresby, 2 = dvojnásobná (jemnější krajina pod hrubší kresbou
 *   jednotek a staveb). Příboj a podklad moře zůstávají v hustotě 1.
 * @returns `light` a `depth` jsou hladké vrstvy ve čtvrtinovém rozlišení, které hra roztáhne s vyhlazením:
 *   měkké světlo a stíny hor nad krajinou a plynulé prohlubování moře od břehu. `sea` je jednobarevný podklad pod animovanými vodními poli: kdyby mezi dvěma poli při vykreslení
 * zůstala vlasová mezera, prosvítá jím voda, ne tmavé pozadí.
 */
/** Plynulé přimíchání barvy (r, g, b) v míře t 0–1; jen pro jemnou krajinu, která se nedrží palety. */
function tint(col: number, r: number, g: number, b: number, t: number): number {
  if (t <= 0) return col
  const k = Math.min(1, t), mix = (v: number, to: number) => Math.round(v + (to - v) * k)
  return (0xff000000 | (mix((col >> 16) & 255, b) << 16) | (mix((col >> 8) & 255, g) << 8) | mix(col & 255, r)) >>> 0
}

/** Roční období zvířecího světa, podle kterého se krajina přebarví (null = běžná podoba). */
export type GroundSeason = 'spring' | 'summer' | 'autumn' | 'winter' | null

export function paintGround(s: GameState, deep: Uint8Array, S = 1, season: GroundSeason = null, Q = 1): { ground: ImageData; shore: ImageData[]; sea: ImageData; light: ImageData; depth: ImageData } {
  // Rozměry ve světových pixelech (w1, h1) a v bodech povrchu (cw, ch).
  const w1 = s.W * TILE_W + 16, h1 = s.H * ROW_H + 8
  const cw = w1 * S, ch = h1 * S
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
    const [hx, hy] = pixelToHex((px + 0.5) / S, (py + 0.5) / S)
    hexAt[py * cw + px] = hx >= 0 && hy >= 0 && hx < s.W && hy < s.H ? hy * s.W + hx : -1
  }
  /** Pole pod bodem ve světových souřadnicích. */
  const tileAt = (wx: number, wy: number): number => {
    const ix = Math.round(wx * S), iy = Math.round(wy * S)
    return ix < 0 || iy < 0 || ix >= cw || iy >= ch ? -1 : hexAt[iy * cw + ix]
  }
  const kindAt = (wx: number, wy: number): number => { const i = tileAt(wx, wy); return i < 0 ? NONE : tileKind[i] }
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
    const wx = px / S, wy = py / S
    const jx = (vn(wx / 19, wy / 19, seed + 1) - 0.5) * 15 + (vn(wx / 6, wy / 6, seed + 2) - 0.5) * 5 + (hash01(px, py, 3) - 0.5) * 1.4
    const jy = (vn(wx / 19, wy / 19, seed + 4) - 0.5) * 13 + (vn(wx / 6, wy / 6, seed + 5) - 0.5) * 4 + (hash01(px, py, 6) - 0.5) * 1.4
    let shoreK = kindAt(wx + jx * 0.5, wy + jy * 0.5)
    if (shoreK === NONE) shoreK = ownK
    if (shoreK === WATER) { kindMap[at] = WATER; continue }
    const k = kindAt(wx + jx, wy + jy)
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
    const wx = px / S, wy = py / S
    if (k === WATER) {
      // Zátoka zakousnutá do pole souše: pod ní žádné vodní pole není, vodu doplní povrch sám.
      if (tileKind[own] !== WATER) out[at] = SEA
      continue
    }
    let col = g
    if (k === GRASS) {
      const v = vn(wx / 46, wy / 38, seed + 10) * 0.6 + vn(wx / 9, wy / 6, seed + 11) * 0.4
      let ti = v < 0.44 ? 0 : v < 0.58 ? 1 : 2
      const sl = slope(wx, wy, 26, 20, seed + 12, 2)
      if (sl > 0.075) ti++; else if (sl < -0.085) ti--
      col = pick([n, g, m, h], ti)
    } else if (k === PLAINS) {
      const v = vn(wx / 44, wy / 36, seed + 13) * 0.6 + vn(wx / 10, wy / 6, seed + 14) * 0.4
      let ti = v < 0.45 ? 1 : v < 0.62 ? 2 : 3
      const sl = slope(wx, wy, 26, 20, seed + 15, 2)
      if (sl > 0.085) ti++; else if (sl < -0.085) ti--
      col = pick([P, j, p, q], ti)
    } else if (k === DESERT) {
      // Duny: světlý hřeben a pod ním stín, v pásech prohnutých šumem.
      const wave = wy + (vn(wx / 26, wy / 26, seed + 30) - 0.5) * 34 + wx * 0.22
      const ph = ((wave % 8) + 8) % 8
      col = s_
      if (vn(wx / 13, wy / 9, seed + 31) > 0.42) { if (ph < 1) col = z; else if (ph < 2.3) col = DUNE_SHADE }
      else if (vn(wx / 10, wy / 7, seed + 33) > 0.68) col = z
    } else if (k === HILLS) {
      const sl = slope(wx, wy, 11, 8, seed + 40, 1.5, seed + 41, 25, 21, 0.7)
      col = sl > 0.06 ? A : sl < -0.06 ? K : e
    } else {
      // Podhůří: stejná olivová zem jako pahorkatina, jen o stupeň tmavší ve stínech – mění se s obdobím jako okolí
      // (dřív sytě tmavě zelená skvrna, pak šedá suť, která špinila trávu a na podzim ani na jaře se neměnila).
      const sl = slope(wx, wy, 9, 7, seed + 42, 1.5, seed + 43, 22, 18, 0.7)
      col = sl > 0.07 ? e : sl < -0.06 ? tint(K, 74, 96, 70, 0.35) : K
    }
    // Pláž: pruh písku podél vody, různě široký; u vody tmavší mokrý písek.
    const reach = 2.2 + vn(wx / 7, wy / 7, seed + 60) * 3.6
    // Jemná krajina: barva se po velkých plochách plynule mění – sušší žlutavé pásy, sytější vlhké kouty.
    if (S > 1 && k !== MOUNTAIN) {
      const dry = Math.max(0, vn(wx / 150, wy / 120, seed + 90) - 0.5) * 2, lush = Math.max(0, vn(wx / 110, wy / 130, seed + 91) - 0.52) * 2
      if (k === GRASS) col = tint(tint(col, 196, 204, 92, dry * 0.5), 44, 128, 76, lush * 0.42)
      else if (k === PLAINS) col = tint(tint(col, 222, 192, 112, dry * 0.45), 150, 184, 84, lush * 0.4)
      else if (k === DESERT) col = tint(col, 244, 190, 128, dry * 0.35)
      else col = tint(tint(col, 176, 176, 92, dry * 0.4), 84, 132, 72, lush * 0.35)
    }
    // Pláž: pruh písku podél vody, různě široký; u vody tmavší mokrý písek.
    const shoreDist = toWater[at] / S
    if (shoreDist < reach) { col = shoreDist < reach * 0.45 ? s_ : z; k = BEACH; kindMap[at] = BEACH }
    // Hora vrhá stín na východ a jihovýchod. V jemné krajině ho nahrazuje měkký stín ve vrstvě světla.
    if (S === 1 && tileKind[own] !== MOUNTAIN) {
      let dark = false
      for (const [ox, oy, rad, dith] of [[8, 4, 13, 0], [15, 7, 10, 1]] as const) {
        const ti = tileAt(wx - ox, wy - oy)
        if (ti < 0 || tileKind[ti] !== MOUNTAIN) continue
        const [mx, my] = hexCenter(ti % s.W, (ti / s.W) | 0)
        if (Math.hypot(wx - ox - mx, (wy - oy - my - 3) * 1.2) < rad && (!dith || (px + py) % 2 === 0)) dark = true
      }
      if (dark) col = shade(col)
    }
    out[at] = col
  }

  // Zima si bere jen hladké terénní vlny: letní drobná kresba by se ve sněhu změnila v šum.
  const smooth = season === 'winter' ? out.slice() : out
  // Drobná kresba: trsy, květy, stébla, kamínky. Jen tam, kde se celá vejde do jednoho terénu.
  const dot = (px: number, py: number, k: number, col: number): void => {
    if (px < 0 || py < 0 || px >= cw || py >= ch || kindMap[py * cw + px] !== k) return
    out[py * cw + px] = col
  }
  for (let py = 1; py < ch - 1; py++) for (let px = 1; px < cw - 1; px++) {
    const k = kindMap[py * cw + px]
    if (k <= WATER || k === BEACH) continue
    // V jemné krajině jsou značky menší, proto jich na plochu přibude jen dvakrát, ne čtyřikrát.
    const v = hash01(px, py, seed + 20) * S
    const wx = px / S, wy = py / S
    if (k === GRASS) {
      if (v < 0.011) { dot(px, py, k, G); dot(px - 1, py - 1, k, h); dot(px + 1, py - 1, k, h) }
      else if (v < 0.017) dot(px, py, k, G)
      else if (v < 0.029 && vn(wx / 30, wy / 30, seed + 21) > 0.6) { dot(px, py, k, [w, x_, r, w][Math.floor(hash01(px, py, 22) * 4)]); dot(px, py + 1, k, G) }
    } else if (k === PLAINS) {
      if (v < 0.012) { const len = 2 + Math.floor(hash01(px, py, 23) * 2); for (let i = 0; i < len; i++) dot(px + i, py, k, P) }
      else if (v < 0.018) { dot(px, py, k, Q); dot(px - 1, py - 1, k, q); dot(px + 1, py - 1, k, q) }
      else if (v < 0.023 && vn(wx / 28, wy / 28, seed + 24) > 0.55) { dot(px, py, k, G); dot(px, py - 1, k, m) }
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

  // Roční období: hotová krajina se přebarví celá najednou, takže terénní vlny, stíny i drobná kresba zůstanou
  // a jen změní kabát – na jaře svěží zeleň plná květů, na podzim žaludy a rez se spadaným listím, v zimě sníh
  // s modrými stíny. Pod sněhem zůstává podpis terénu: na louce řídké ostré trsy trávy, na pláních suchá žlutá stébla,
  // na pahorkatině a v horách holá skála. Hodnoty drží zimní plán: sníh světlý, led střední, předměty tmavé.
  if (season && season !== 'summer') {
    const lum = (col: number): number => ((col & 255) * 0.3 + ((col >> 8) & 255) * 0.59 + ((col >> 16) & 255) * 0.11)
    const rgb = (r: number, g: number, b: number): number => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0
    // sníh podle terénu: stín, polostín, plocha, světlo (louka čistě bílá, pláně teplejší, pahorky a hory šedší)
    const SNOW: Record<number, number[]> = {
      [GRASS]: [rgb(190, 206, 234), rgb(218, 229, 246), rgb(236, 242, 252), rgb(248, 250, 255)],
      [PLAINS]: [rgb(198, 206, 226), rgb(226, 230, 240), rgb(242, 242, 244), rgb(252, 251, 246)],
      [HILLS]: [rgb(170, 186, 218), rgb(202, 214, 236), rgb(226, 234, 247), rgb(244, 247, 254)],
      [MOUNTAIN]: [rgb(150, 164, 198), rgb(182, 194, 222), rgb(208, 218, 238), rgb(232, 238, 250)],
    }
    const TUFT = rgb(78, 104, 86), TUFT_TIP = rgb(128, 150, 118), STALK = rgb(190, 152, 76), STALK_D = rgb(128, 98, 58), ROCK = rgb(132, 140, 162), ROCK_D = rgb(84, 92, 118), ROCK_L = rgb(176, 184, 204)
    const LEAVES = [rgb(240, 138, 44), rgb(214, 69, 61), rgb(242, 194, 48), rgb(184, 121, 30)]
    const BLOOM = [rgb(247, 183, 210), rgb(255, 255, 255), rgb(255, 240, 160), rgb(247, 183, 210), rgb(214, 140, 220)]
    for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
      const at = py * cw + px, k = kindMap[at]
      if (k <= WATER) continue
      const wx = px / S, wy = py / S
      let col = season === 'winter' ? smooth[at] : out[at]
      const L = lum(col)
      if (season === 'winter') {
        if (k === DESERT) col = tint(col, 238, 242, 250, 0.5 + vn(wx / 17, wy / 13, seed + 96) * 0.3)
        // Břeh: u vody tmavý pruh zmrzlého mokrého písku (odděluje sníh od ledu), dál písek pod poprašek.
        else if (k === BEACH) col = toWater[at] / S < 1.7 ? rgb(92, 106, 136) : toWater[at] / S < 2.6 ? rgb(146, 156, 178) : tint(col, 232, 236, 242, 0.72)
        else {
          // Jas letní krajiny určí, jestli je sníh na slunci, nebo ve stínu; hrubý šum přidá táhlé závěje.
          const [lo, hi] = k === GRASS ? [100, 182] : k === PLAINS ? [118, 214] : [116, 186]
          const drift = (vn(wx / 22, wy / 9, seed + 97) - 0.5) * 0.5
          const f = Math.max(0, Math.min(0.999, (L - lo) / (hi - lo) * 0.55 + 0.4 + drift))
          col = SNOW[k][Math.floor(f * 4)]
        }
      } else if (season === 'autumn') {
        const rust = Math.max(0, vn(wx / 34, wy / 27, seed + 95) - 0.48) * 2
        if (k === GRASS) col = tint(tint(col, 190, 158, 64, 0.4), 188, 104, 48, rust * 0.42)
        else if (k === PLAINS) col = tint(tint(col, 214, 168, 84, 0.36), 176, 110, 56, rust * 0.36)
        else if (k === HILLS || k === MOUNTAIN) col = tint(tint(col, 166, 138, 74, 0.38), 150, 96, 54, rust * 0.3)
        // Spadané listí: nejhustší v rezavých pásech.
        if ((k === GRASS || k === PLAINS || k === HILLS) && hash01(px, py, seed + 99) * S < 0.006 + rust * 0.02) col = LEAVES[Math.floor(hash01(px, py, 98) * LEAVES.length)]
      } else {
        const fresh = 0.2 + vn(wx / 40, wy / 31, seed + 95) * 0.16
        if (k === GRASS) col = tint(col, 120, 220, 92, fresh)
        else if (k === PLAINS) col = tint(col, 168, 208, 92, fresh + 0.08)
        else if (k === HILLS || k === MOUNTAIN) col = tint(col, 150, 204, 96, fresh)
        // Louky kvetou všude, ne jen v pár koutech.
        if ((k === GRASS || k === PLAINS) && hash01(px, py, seed + 99) * S < 0.012 + Math.max(0, vn(wx / 21, wy / 21, seed + 94) - 0.45) * 0.05) col = BLOOM[Math.floor(hash01(px, py, 98) * BLOOM.length)]
      }
      out[at] = col
    }
    // Podpis terénu ve sněhu: ostrá drobná kresba na stejných místech jako letní trsy, nic rozmazaného.
    if (season === 'winter') for (let py = 2; py < ch - 1; py++) for (let px = 1; px < cw - 2; px++) {
      const k = kindMap[py * cw + px]
      if (k !== GRASS && k !== PLAINS && k !== HILLS && k !== MOUNTAIN) continue
      const v = hash01(px, py, seed + 20) * S
      // trsy a stébla rostou v hnízdech, mezi nimi zůstává čistý sníh
      const nest = vn(px / S / 13, py / S / 10, seed + 93)
      if (k === GRASS) {
        if (v < 0.0012 + Math.max(0, nest - 0.52) * 0.06) { dot(px, py, k, TUFT); dot(px - 1, py - 1, k, TUFT_TIP); dot(px + 1, py - 1, k, TUFT); if (S > 1) dot(px + 1, py - 2, k, TUFT_TIP) }
      } else if (k === PLAINS) {
        if (v < 0.006 + Math.max(0, nest - 0.4) * 0.07) { const len = 2 + Math.floor(hash01(px, py, 23) * (S > 1 ? 3 : 2)); dot(px, py, k, STALK_D); for (let i = 1; i < len; i++) dot(px, py - i, k, STALK); if (len > 3) dot(px + 1, py - len, k, STALK) }
      } else if (v < (k === HILLS ? 0.0012 : 0.012 + Math.max(0, nest - 0.5) * 0.04)) {
        // kámen: světlý vršek vlevo, tmavý spodek vpravo
        const big = hash01(px, py, 24) < 0.4
        dot(px, py, k, ROCK); dot(px + 1, py, k, ROCK_D)
        if (big || S > 1) { dot(px, py - 1, k, ROCK_L); dot(px + 1, py - 1, k, ROCK) }
        if (big && S > 1) { dot(px - 1, py, k, ROCK); dot(px + 2, py, k, ROCK_D); dot(px, py - 2, k, ROCK_L) }
      } else if (k === HILLS && v / S > 0.997) { dot(px, py, k, TUFT); dot(px + 1, py - 1, k, TUFT_TIP) }
    }
  }

  // 3. Příboj: pěna se ve čtyřech snímcích přelévá k písku a zpět, za ní řídké vlnky a průsvitná mělčina.
  //    Kreslí se v hustotě Q: 1 (stejné pixely jako hrubá animovaná voda pod ním), v malované grafice S. Souřadnice šumu
  //    a vzdálenosti zůstávají ve světových bodech (X, Y), takže příboj i led vypadají stejně, jen mají jemnější hrany.
  const wq = w1 * Q, hq = h1 * Q, TQ = S / Q
  const fineQ = (px: number, py: number): number => Math.min(ch - 1, Math.floor(py * TQ + TQ / 2)) * cw + Math.min(cw - 1, Math.floor(px * TQ + TQ / 2))
  const fine = (px: number, py: number): number => (py * S + (S >> 1)) * cw + px * S + (S >> 1)
  const shore: ImageData[] = []
  /** Směs dvou barev (ABGR), `t` = podíl druhé. */
  const mix = (p: number, q: number, t: number): number => { let o = 0xff000000; for (const sh of [0, 8, 16]) o |= Math.round(((p >>> sh) & 255) * (1 - t) + ((q >>> sh) & 255) * t) << sh; return o >>> 0 }
  const SHALLOW = (RIPPLE & 0x00ffffff) | (0x50 << 24)
  // Led: sklovitá modrošedá o stupeň tmavší než sníh – navátý sníh, odlesk, plocha, stín, prasklina.
  const ICE = [c('#eef4fc'), c('#b4cde6'), c('#9dbbda'), c('#89a9cd'), c('#6485b0')]
  const RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => [x, y] as [number, number])
  for (let f = 0; f < 4; f++) {
    const fi = new ImageData(wq, hq), fo = new Uint32Array(fi.data.buffer)
    const off = [0, 0.7, 1.4, 0.7][f]
    for (let qy = 0; qy < hq; qy++) for (let qx = 0; qx < wq; qx++) {
      const src = fineQ(qx, qy), at = qy * wq + qx, px = qx / Q, py = qy / Q
      if (kindMap[src] !== WATER) continue
      const d = toLand[src] / S
      if (season === 'winter') {
        // Zamrzlé pobřeží je led přes celé pole (dá se po něm chodit): žádný příboj ani vlnky, jen praskliny, lesk
        // a navátý sníh. Teprve na hraně k oceánu, který nezamrzá, se led láme v kry.
        const ti = hexAt[src]
        let toSea = 99, toIce = 99
        for (const r of [2, 4, 6]) {
          for (const [ox, oy] of RING) {
            const x = Math.round((px + ox * r) * Q), y = Math.round((py + oy * r) * Q)
            if (x < 0 || y < 0 || x >= wq || y >= hq) continue
            const o = hexAt[fineQ(x, y)]
            if (o < 0 || tileKind[o] !== WATER) continue
            if (s.tiles[o].t === 'coast') toIce = Math.min(toIce, r); else toSea = Math.min(toSea, r)
          }
          if (toSea < 99 && toIce < 99) break
        }
        const floe = vn((px + (f % 2)) / 3.2, py / 2.6, seed + 77)
        if (ti >= 0 && s.tiles[ti].t === 'coast') {
          const rim = toSea + (vn(px / 5, py / 4, seed + 72) - 0.5) * 3
          if (rim > 4.5) {
            // pár dlouhých prasklin, ne síť čárek
            const crack = Math.abs(vn(px / 17, py / 13, seed + 74) + (vn(px / 4, py / 4, seed + 75) - 0.5) * 0.06 - 0.5) < 0.007
            // odlesky jsou dlouhé šikmé pruhy (sklo), ne zrnění; sníh na ledě leží jen v pár závějích
            // (směr odlesků se po ploše mění a místy chybí, aby nebyly na každém poli stejné)
            const turn = vn(px / 45, py / 38, seed + 73), sh = turn > 0.5 ? vn((px - py * 0.8) / 8, (px * 0.8 + py) / 34, seed + 76) : vn((px + py * 0.5) / 30, (py - px * 0.5) / 7, seed + 76)
            const sheen = Math.abs(turn - 0.5) < 0.07 ? 0.5 : sh, drift = vn(px / 15, py / 8, seed + 78) * 0.72 + vn(px / 4, py / 3, seed + 79) * 0.28
            fo[at] = d < 1.3 ? ICE[4] : crack ? ICE[4] : drift > 0.75 ? ICE[0] : sheen > 0.74 ? ICE[1] : sheen < 0.24 ? ICE[3] : ICE[2]
          } else if (floe > 0.5 - rim * 0.04) fo[at] = floe > 0.7 ? ICE[1] : ICE[2]
          else fo[at] = SHALLOW
        } else if (toIce < 99 && floe > 0.6 + toIce * 0.035) fo[at] = floe > 0.8 ? ICE[1] : ICE[2]
        continue
      }
      if (d > 8) continue
      const wv = vn(px / 5, py / 5, seed + 70) * 1.3
      // Hrana písku a pěny se neposouvá jen po celých bodech: bod, který pěna překrývá zčásti, dostane mezitón
      // (dvě úrovně krytí), takže se příboj mezi čtyřmi snímky přelévá plynuleji bez dalších snímků.
      const ks = 0.9 + off - d + 0.5, kf = 2.1 + off + wv * 0.5 - d + 0.5
      if (ks >= 0.83) fo[at] = z
      else if (ks > 0.17) fo[at] = mix(FOAM, z, ks >= 0.5 ? 0.66 : 0.33)
      else if (kf >= 0.83) fo[at] = FOAM
      else if (kf > 0.17) fo[at] = ((FOAM & 0x00ffffff) | ((kf >= 0.5 ? 0xb0 : 0x58) << 24)) >>> 0
      else if (d < 3.6 + off + wv && (Math.floor(px) + (Math.floor(py) >> 1) * 3 + f) % 5 < 2 && hash01(Math.floor(px) >> 1, Math.floor(py), 71) < 0.6) fo[at] = RIPPLE
      else if (d < 5 + wv * 1.6) fo[at] = SHALLOW
    }
    shore.push(fi)
  }
  const seaImg = new ImageData(w1, h1), so = new Uint32Array(seaImg.data.buffer)
  const OCEAN = c('#2c5fb4'), DEEP = c('#214896')
  for (let py = 0; py < h1; py++) for (let px = 0; px < w1; px++) {
    const ti = hexAt[fine(px, py)]
    if (ti >= 0) so[py * w1 + px] = tileKind[ti] !== WATER || s.tiles[ti].t === 'coast' ? SEA : deep[ti] ? DEEP : OCEAN
  }

  // 4. Hladké vrstvy ve čtvrtinovém rozlišení (hra je roztáhne s vyhlazením, takže přechody nejsou schodovité).
  const QD = 4, lw = Math.ceil(w1 / QD), lh = Math.ceil(h1 / QD)
  const light = new ImageData(lw, lh), depth = new ImageData(lw, lh)
  const rgba = (img: ImageData, i: number, r: number, g: number, b: number, a: number): void => { img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255) }
  for (let ly = 0; ly < lh; ly++) for (let lx = 0; lx < lw; lx++) {
    const wx = Math.min(w1 - 1, lx * QD + QD / 2), wy = Math.min(h1 - 1, ly * QD + QD / 2), i = ly * lw + lx
    const src = fine(Math.floor(wx), Math.floor(wy)), own = hexAt[src]
    if (own < 0) continue
    // Světlo: krajina je po velkých plochách o něco světlejší a teplejší, nebo tmavší a chladnější.
    const b = vn(wx / 95, wy / 75, seed + 80) - 0.5
    // Měkký stín hor na východ a jihovýchod, sílí směrem k úpatí.
    let shadow = 0
    for (const [ox, oy] of [[0, 0], [-14, 0], [14, 0], [-7, -11], [7, -11], [-7, 11], [7, 11]]) {
      const ti = tileAt(wx - 10 + ox, wy - 5 + oy)
      if (ti < 0) continue
      const [mx, my] = hexCenter(ti % s.W, (ti / s.W) | 0)
      if (tileKind[ti] === MOUNTAIN) shadow = Math.max(shadow, 1 - Math.hypot(wx - 10 - mx, (wy - 5 - my - 2) * 1.25) / 17)
      // Pahorkatina leží výš než okolí: vrhá kratší a slabší stín.
      else if (tileKind[ti] === HILLS && tileKind[own] !== HILLS) shadow = Math.max(shadow, (1 - Math.hypot(wx - 6 - mx, (wy - 3 - my) * 1.25) / 15) * 0.5)
    }
    if (tileKind[own] === MOUNTAIN) shadow *= 0.4
    const dark = Math.max(b < 0 ? Math.min(0.15, -b * 0.55) : 0, shadow > 0 ? shadow * 0.4 : 0)
    // v zimě jsou stíny na sněhu slabší: země musí zůstat světlejší než led
    if (dark > 0.004) rgba(light, i, 12, 14, 40, season === 'winter' ? dark * 0.5 : dark)
    else if (b > 0) rgba(light, i, 255, 240, 200, Math.min(0.11, b * 0.45))
    // Hloubka moře: u břehu prosvítá mělčina, dál od něj voda plynule tmavne.
    if (kindMap[src] === WATER) {
      const d = toLand[src] / S
      if (d < 13) rgba(depth, i, 154, 234, 226, (1 - d / 13) * 0.3)
      else if (d > 26) rgba(depth, i, 10, 18, 62, Math.min(0.42, (d - 26) / 140))
    }
  }
  return { ground: img, shore, sea: seaImg, light, depth }
}

/**
 * Mřížka: tenké orámování všech hexů přes celou mapu. Bod patří do mřížky, když jeho soused vpravo nebo dole leží
 * už v jiném poli, takže čáry sedí přesně na hranách polí a jsou jeden bod silné. `S` je hustota jako u krajiny.
 */
export function paintGrid(W: number, H: number, S = 1): ImageData {
  const cw = (W * TILE_W + 16) * S, ch = (H * ROW_H + 8) * S
  const img = new ImageData(cw, ch), out = new Uint32Array(img.data.buffer)
  const hexAt = new Int32Array(cw * ch)
  for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
    const [hx, hy] = pixelToHex((px + 0.5) / S, (py + 0.5) / S)
    hexAt[py * cw + px] = hx >= 0 && hy >= 0 && hx < W && hy < H ? hy * W + hx : -1
  }
  // tmavá průsvitná čára: je vidět na trávě i na písku a na vodě neruší
  const LINE = ((0x5c << 24) | (0x24 << 16) | (0x10 << 8) | 0x0a) >>> 0
  for (let py = 0; py < ch - 1; py++) for (let px = 0; px < cw - 1; px++) {
    const at = py * cw + px, a = hexAt[at]
    if (a !== hexAt[at + 1] || a !== hexAt[at + cw]) { if (a >= 0 || hexAt[at + 1] >= 0 || hexAt[at + cw] >= 0) out[at] = LINE }
  }
  return img
}
