import { BUILDINGS, IMPROVEMENTS, PROJECTS, TECHS, UNITS, type BuildingId, type ImprovementId, type TechId, type UnitId } from '../game/data.ts'
import { canBuildBuilding, citiesOf, cityYields } from '../game/rules.ts'
import type { GameState } from '../game/types.ts'

/** Ikona rozhraní (`ic_*`) podle toho, co stavba dává. Pořadí určuje pořadí ikon na kartě technologie. */
const BUILDING_ICONS: Record<BuildingId, string[]> = {
  monument: ['culture'], granary: ['food'], workshop: ['prod'], market: ['gold'], library: ['sci'], walls: ['shield'], barracks: ['str'],
  temple: ['culture', 'gold'], aqueduct: ['pop'], academy: ['sci'], court: ['gold'], harbor: ['food', 'gold'], bastion: ['shield'], bank: ['gold'],
  caravanserai: ['gold', 'trade'], armory: ['str'], shipyard: ['anchor'], guildhall: ['prod'], mill: ['prod'], dryer: ['food'], sawmill: ['prod'], pantry: ['food'], shelter: ['shield'], university: ['sci', 'prod'], amphitheater: ['culture'],
  observatory: ['sci'], sewer: ['pop'], wonder: ['star'], oak: ['star'], sling: ['str'],
  // Divy hvozdu: značka divu a to, čemu div slouží.
  dam: ['marvel', 'food'], anthill: ['marvel', 'prod', 'work'], honey: ['marvel', 'food'], burrow: ['marvel'], vault: ['marvel', 'gold'], owlnest: ['marvel', 'sci'], circle: ['marvel', 'culture'], roots: ['marvel', 'sci'],
  beacon: ['marvel', 'gold', 'anchor'], icecave: ['marvel'], mazeroot: ['marvel', 'shield'], mound: ['marvel', 'str'], scarecrow: ['marvel', 'food'], belfry: ['marvel', 'shield'], amber: ['marvel', 'trade'], machine: ['marvel', 'str'],
}
const ICON_ORDER = ['marvel', 'food', 'prod', 'gold', 'sci', 'culture', 'pop', 'shield', 'str', 'anchor', 'trade', 'work', 'star']

const unlockedBuildings = (id: TechId): BuildingId[] => (Object.keys(BUILDINGS) as BuildingId[]).filter(b => BUILDINGS[b].tech === id)

/** Ikony toho, co technologie přinese: stavby podle výnosu, jednotky silou (plavidla kotvou), vylepšení polí prací, projekty podle výnosu. */
export function techIcons(id: TechId, nation?: string): string[] {
  const set = new Set<string>()
  for (const b of unlockedBuildings(id)) for (const i of BUILDING_ICONS[b]) set.add(i)
  for (const u of Object.keys(UNITS) as UnitId[]) {
    const d = UNITS[u]
    if (d.tech !== id || (d.nation && d.nation !== nation)) continue
    set.add(d.naval ? 'anchor' : d.civilian ? 'work' : 'str')
  }
  for (const i of Object.keys(IMPROVEMENTS) as ImprovementId[]) if (IMPROVEMENTS[i].tech === id) set.add('work')
  for (const pr of Object.values(PROJECTS)) if (pr.tech === id) set.add(pr.icon)
  return ICON_ORDER.filter(i => set.has(i))
}

/** Výnosy, které technologie může přidat, v pořadí ikon. */
export const GAIN_KEYS = ['food', 'prod', 'gold', 'sci', 'culture'] as const
export type GainKey = typeof GAIN_KEYS[number]

/**
 * Co technologie hned přidá všem hráčovým městům dohromady, aniž by se cokoli stavělo (záhony u řeky se Stružkami,
 * trhové vsi s Obchodem, žaludy ze Správy říše…). Technologie se hráči na chvíli přidá a zase odebere; výnosy se počítají
 * stejnými pravidly jako ve hře. Prázdný výsledek = technologie hned nic nemění.
 */
export function techNow(s: GameState, pid: number, id: TechId): Partial<Record<GainKey, number>> {
  const p = s.players[pid], cities = citiesOf(s, pid), out: Partial<Record<GainKey, number>> = {}
  if (!cities.length) return out
  const total = () => { const t: Record<GainKey, number> = { food: 0, prod: 0, gold: 0, sci: 0, culture: 0 }; for (const c of cities) { const y = cityYields(s, c); for (const k of GAIN_KEYS) t[k] += y[k] } return t }
  const before = total()
  const had = p.techs.includes(id), emp = p.empire
  if (!had) p.techs.push(id)
  if (TECHS[id].repeat) p.empire = (p.empire ?? 0) + 1
  let after
  try { after = total() } finally { if (!had) p.techs.splice(p.techs.lastIndexOf(id), 1); p.empire = emp }
  for (const k of GAIN_KEYS) { const d = after[k] - before[k]; if (d) out[k] = d }
  return out
}

/**
 * Stavby, jejichž výnos není pevný, ale násobí se: za každé obdělávané pole určitého druhu, nebo za obyvatele.
 * `at` = kolikátý výnos v popisu stavby to je, `imps` = vylepšení pole, která se počítají (nakreslí se obrázkem), jinak `label`.
 */
export const PER_BONUS: Partial<Record<BuildingId, { at: number; imps?: ImprovementId[]; label?: string }>> = {
  dryer: { at: 0, imps: ['farm', 'pasture'] },
  sawmill: { at: 0, imps: ['lumber', 'mine'] },
  mill: { at: 0, label: 'pole u řeky' },
  harbor: { at: 0, label: 'vodní pole' },
  guildhall: { at: 1, label: '4 obyvatele' },
}

/**
 * Kolik by stavba hned přidala všem hráčovým sídlům dohromady, kdyby stála v každém, které ji smí postavit
 * (při dnešním rozmístění obyvatel). Technologie i stavba se na chvíli přidají a zase odeberou.
 */
export function buildingNow(s: GameState, pid: number, b: BuildingId): Partial<Record<GainKey, number>> {
  const p = s.players[pid], out: Partial<Record<GainKey, number>> = {}, tech = BUILDINGS[b].tech
  const had = !tech || p.techs.includes(tech)
  if (!had) p.techs.push(tech!)
  try {
    for (const c of citiesOf(s, pid)) {
      if (!canBuildBuilding(s, c, b)) continue
      const y0 = cityYields(s, c)
      c.buildings.push(b)
      let y1
      try { y1 = cityYields(s, c) } finally { c.buildings.splice(c.buildings.lastIndexOf(b), 1) }
      for (const k of GAIN_KEYS) { const d = y1[k] - y0[k]; if (d) out[k] = (out[k] ?? 0) + d }
    }
  } finally { if (!had) p.techs.splice(p.techs.lastIndexOf(tech!), 1) }
  return out
}

/** Stavby, které technologie odemyká. */
export const techBuildings = (id: TechId): BuildingId[] => unlockedBuildings(id)

/** Pomůcka pro testy: technologie, které odemykají aspoň jednu stavbu. */
export const techsWithBuildings = (): TechId[] => (Object.keys(TECHS) as TechId[]).filter(t => unlockedBuildings(t).length > 0)
