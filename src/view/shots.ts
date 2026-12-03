import type { NationId, UnitId } from '../game/data.ts'

/** Čím střílí střelec: snímek střely, kolik jich letí, jak vysoko a jestli se točí (kámen, kost) nebo míří špičkou (šíp, harpuna). */
export interface Shot { frame: string; n: number; arc: number; spin: boolean }

const ARROW: Shot = { frame: 'fx_arrow', n: 3, arc: 0.3, spin: false }
const ROCK: Shot = { frame: 'fx_rock', n: 1, arc: 0.5, spin: true }

/**
 * Ve zvířecím světě letí to, co má střelec na kresbě v tlapě (art/roles.px.js a art/units.px.js) a co slibuje jeho jméno:
 * Balvanář hází balvan, Prakovník kamínek, Vrhač kostí kost. Sovy, krysáci a svobodné kmeny střílejí z luku.
 */
const KIN_SHOTS: Partial<Record<NationId, Partial<Record<UnitId, Shot>>>> = {
  aur: { archer: { frame: 'fx_splinter', n: 3, arc: 0.3, spin: false }, crossbow: { frame: 'fx_log', n: 1, arc: 0.45, spin: true } },
  khar: { archer: { frame: 'fx_clod', n: 1, arc: 0.45, spin: true }, crossbow: { frame: 'fx_pebble', n: 3, arc: 0.4, spin: true } },
  thal: { archer: { frame: 'fx_shell', n: 2, arc: 0.4, spin: true }, crossbow: { frame: 'fx_harpoon', n: 1, arc: 0.2, spin: false } },
  sylv: { archer: { frame: 'fx_pebble', n: 1, arc: 0.35, spin: true }, crossbow: { frame: 'fx_acorn', n: 1, arc: 0.45, spin: true } },
  tark: { archer: { frame: 'fx_bone', n: 2, arc: 0.4, spin: true } },
  zahi: { archer: { frame: 'fx_grain', n: 5, arc: 0.35, spin: false }, camel: { frame: 'fx_grain', n: 5, arc: 0.25, spin: false }, crossbow: { frame: 'fx_nut', n: 1, arc: 0.45, spin: true } },
  morv: { archer: { frame: 'fx_boulder', n: 1, arc: 0.5, spin: true }, crossbow: ROCK },
}

/** Střela pro útok na dálku. Stroje vrhají kámen, střelci šípy; zvířecí střelci podle `KIN_SHOTS`. */
export function shotFor(beasts: boolean, nation: NationId | undefined, type: UnitId | undefined, siege: boolean): Shot {
  if (siege) return ROCK
  return (beasts && nation && type && KIN_SHOTS[nation]?.[type]) || ARROW
}
