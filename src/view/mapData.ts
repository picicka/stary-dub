// Stálá data a drobní pomocníci vykreslení mapy: barvy hranic, pořadí vod, drobnosti na polích, hrany hexu.

/** Klíč textury s atlasem obrázků. */
export const A = 'atlas'
/** Hloubka mlhy; co má být nad vším na mapě, kreslí se těsně pod ní nebo nad ní. */
export const D_FOG = 100000

/**
 * Barva hranice na vodě: národ, jehož barva s mořem splývá (modrá, tyrkysová), tam má hranici výrazně zesvětlenou.
 */
export function seaBorder(col: number): number {
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
  const [r, g, b] = rgb(col)
  const near = [0x3d7bd0, 0x4cc0cc, 0x2c5fb4].some(w => { const [wr, wg, wb] = rgb(w); return Math.hypot(r - wr, g - wg, b - wb) < 80 })
  if (!near) return col
  const up = (v: number) => Math.round(v + (255 - v) * 0.72)
  return (up(r) << 16) | (up(g) << 8) | up(b)
}

/** Stálý „náhodný“ zlomek 0–1 pro pole a pořadové číslo (stejný při každém vykreslení). */
export function hash01(x: number, y: number, k: number): number {
  let n = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263) + Math.imul(k + 7, 1274126177)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Pořadí vod při přechodech: mělčí přerůstá přes hranu do hlubší. */
export const WATER_RANK: Record<string, number> = { deep: 0, ocean: 1, coast: 2 }
/** Drobnosti na prázdných polích podle terénu. */
export const DECALS: Record<string, string[]> = {
  grass: ['d_flowers_1', 'd_grass_1', 'd_bush_1', 'd_flowers_2', 'd_rock_1', 'd_grass_1', 'd_bush_2', 'd_stump', 'd_pebbles'],
  plains: ['d_grass_2', 'd_flowers_3', 'd_drybush', 'd_rock_1', 'd_grass_2', 'd_bush_1', 'd_pebbles'],
  desert: ['d_cactus', 'd_rock_s', 'd_drybush', 'd_bones', 'd_rock_s', 'd_pebbles'],
  hills: ['d_rock_1', 'd_rock_2', 'd_bush_1', 'd_pebbles', 'd_grass_1'],
}
/** Konce hrany hexu ve směru 0–5 (od levého horního rohu obrázku pole). */
export const EDGE_ENDS: [number, number, number, number][] = [[31, 8, 31, 24], [31, 24, 16, 31], [16, 31, 1, 24], [1, 24, 1, 8], [1, 8, 16, 1], [16, 1, 31, 8]]
