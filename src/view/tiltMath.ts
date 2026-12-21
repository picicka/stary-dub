/**
 * Leporelo: počty pro nakloněnou desku. Kamera vykreslí víc světa, než se vejde na obrazovku (přesah `pad`),
 * a filtr z něj obraz složí jako rovinu viděnou šikmo: nejbližší (dolní) řada je 1 : 1, vzdálená (horní) je menší
 * a řady jsou svisle zploštělé. Obraz se tedy jen zmenšuje a kresba zůstává ostrá.
 * Souřadnice „obrazu kamery“ jsou v jednotkách obrazovky se středem 0,5 – mimo 0–1 leží v přesahu.
 */
export const TILT = {
  /** Velikost vzdálené řady vůči nejbližší. */
  far: 0.8,
  /** Svislé zploštění nejbližší řady (1 = pohled shora). */
  squash: 0.78,
}

/** Zvětšení horní řady, zploštění a kolik výšek obrazovky se do náklonu `t` (0–1) vejde. */
export function lens(t: number): { m0: number; c: number; span: number } {
  const m0 = 1 - (1 - TILT.far) * t, c = 1 - (1 - TILT.squash) * t
  return { m0, c, span: 1 / (c * m0) }
}

/** Přesah kamery přes okraj obrazovky na každé straně: [vodorovně, svisle] jako podíl šířky a výšky obrazovky. */
export function pad(t: number): [number, number] {
  const { m0, span } = lens(t)
  return [(1 / m0 - 1) / 2, (span - 1) / 2]
}

/** Bod obrazovky (0–1, y odshora) → bod obrazu kamery. Stejný vzorec má shader v tilt.ts. */
export function toSource(x: number, y: number, t: number): [number, number] {
  const { m0, c, span } = lens(t)
  const m = m0 + (1 - m0) * y
  return [0.5 + (x - 0.5) / m, 0.5 - span / 2 + y / (c * m0 * m)]
}

/** Řada obrazu kamery `v` → výška na obrazovce (0–1) a zvětšení v té řadě. */
function row(v: number, t: number): [number, number] {
  const { m0, c, span } = lens(t)
  const a = c * (v - 0.5 + span / 2)
  const y = a * m0 * m0 / (1 - a * m0 * (1 - m0))
  return [y, m0 + (1 - m0) * y]
}

/** Opak `toSource`: bod obrazu kamery → bod obrazovky. */
export function toScreen(u: number, v: number, t: number): [number, number] {
  const [y, m] = row(v, t)
  return [0.5 + (u - 0.5) * m, y]
}

/** Kolikrát svisle natáhnout věc stojící na řadě `v` obrazu kamery, aby ji náklon nesplácl a stála kolmo. */
export function standScale(v: number, t: number): number {
  return 1 / (lens(t).c * row(v, t)[1])
}

/** Zvětšení (velikost vůči nejbližší řadě) v řadě `v` obrazu kamery. */
export function rowMag(v: number, t: number): number { return row(v, t)[1] }
