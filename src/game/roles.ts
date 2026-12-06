// Role jednotek: co jednotka dělá a proti komu je dobrá. Vše se počítá z týchž konstant, kterými se řídí boj (rules.ts),
// takže se popis nemůže rozejít s pravidly. Odznaky rolí na mapě a v rozhraní: `role_<id>` (art/roles.px.js).
import { UNITS, type UnitDef, type UnitId } from './data.ts'
import { hexDist } from './hex.ts'
import { counterBonus, idx, inMap, isEmbarked, lineOfSight, maxMoves, MOUNTED_VS_CITY, pathMap, SHOT_VS_CITY, SIEGE_VS_CITY, SIEGE_VS_UNIT, tilesWithin } from './rules.ts'
import type { GameState, Unit } from './types.ts'

export type RoleId = 'scout' | 'foot' | 'heavy' | 'spike' | 'bow' | 'fast' | 'fastbow' | 'siege' | 'ram' | 'ship' | 'shipbow'
/** Jméno role v lidském a ve zvířecím světě a jednou větou, na co je. */
export const ROLES: Record<RoleId, { folk: string; beast: string; use: string }> = {
  scout: { folk: 'Průzkum', beast: 'Průzkum', use: 'Odkrývá mapu, terén ho nezpomaluje. Na boj je slabý.' },
  foot: { folk: 'Pěchota', beast: 'Pěchota', use: 'Drží pole a dobývá města zblízka.' },
  heavy: { folk: 'Těžká pěchota', beast: 'Těžká pěchota', use: 'Útočí zblízka, láme pěchotu, která brání proti rychlým útočníkům.' },
  spike: { folk: 'Pěchota proti rychlým útočníkům', beast: 'Bodce', use: 'Brání ostatní před rychlými útočníky.' },
  bow: { folk: 'Střelec', beast: 'Střelec', use: 'Střílí z dálky a nedostává odvetu. Zblízka se ubrání špatně.' },
  fast: { folk: 'Rychlí útočníci', beast: 'Rychlý útočník', use: 'Dojde daleko a loví střelce a dobývací stroje. Na města se nehodí.' },
  fastbow: { folk: 'Jízdní střelec', beast: 'Rychlý střelec', use: 'Přijede, vystřelí bez odvety a uteče. Kdo poráží rychlé útočníky, porazí i jeho.' },
  siege: { folk: 'Obléhání', beast: 'Dobývání', use: 'Boří města z dálky. Po přesunu v témže tahu nestřílí a potřebuje doprovod.' },
  ram: { folk: 'Zteč', beast: 'Zteč', use: 'Sám neútočí a jezdí s pěchotou na jednom poli; u města jí pomáhá při útoku na ně.' },
  ship: { folk: 'Válečná loď', beast: 'Plavidlo', use: 'Bojuje zblízka, jen na vodě.' },
  shipbow: { folk: 'Plavidlo se střelci', beast: 'Plavidlo se střelci', use: 'Střílí z vody, i na břeh a na města.' },
}

/** Role jednotky, u civilních null. */
export function roleOf(type: UnitId): RoleId | null {
  const d = UNITS[type]
  if (d.civilian) return null
  if (d.naval) return d.ranged ? 'shipbow' : 'ship'
  if (d.engine) return 'ram'
  if (d.siege) return 'siege'
  if (d.ranged) return d.mounted ? 'fastbow' : 'bow'
  if (d.mounted) return 'fast'
  if (d.antiMounted) return 'spike'
  if (d.antiSpear) return 'heavy'
  return d.ignoreTerrain ? 'scout' : 'foot'
}

export type Target = 'foot' | 'spike' | 'fast' | 'bow' | 'city'
export const TARGETS: Target[] = ['foot', 'spike', 'fast', 'bow', 'city']
/** Jednotka, která skupinu zastupuje ve výpočtu protivah. */
const SAMPLE: Record<Exclude<Target, 'city'>, UnitId> = { foot: 'warrior', spike: 'spearman', fast: 'horseman', bow: 'archer' }

/**
 * Násobek útoku jednotky proti skupině cílů – jen z protivah, bez síly, terénu a povýšení: 1 = běžný účinek.
 * Null = jednotka na takový cíl neútočí (kláda; loď pro boj zblízka bojuje jen s plavidly).
 */
export function matchup(type: UnitId, target: Target): number | null {
  const d: UnitDef = UNITS[type]
  if (d.civilian || d.engine || (d.naval && !d.ranged)) return null
  if (target === 'city') return d.ranged ? (d.siege ? SIEGE_VS_CITY : SHOT_VS_CITY) : d.mounted ? MOUNTED_VS_CITY : 1
  const foe = UNITS[SAMPLE[target]]
  return (1 + counterBonus(d, foe)) / (1 + counterBonus(foe, d)) * (d.siege ? SIEGE_VS_UNIT : 1)
}
/** Slovní stupeň účinku: silná, běžná, slabá. */
export const grade = (m: number): 'up' | 'even' | 'down' => (m >= 1.15 ? 'up' : m <= 0.88 ? 'down' : 'even')

/** Kam jednotka za celý tah dojde (`move`) a kam z místa, kde stojí, dostřelí (`fire`), podle toho, co hráč `viewer` zná. */
export function unitReach(s: GameState, u: Unit, viewer: number): { move: number[]; fire: number[] } {
  const me = s.players[viewer], d = UNITS[u.type], here = idx(s, u.x, u.y)
  const move: number[] = [], fire: number[] = []
  const pm = pathMap(s, u, maxMoves(s, u), me)
  for (let i = 0; i < pm.dist.length; i++) if (i !== here && pm.dist[i] !== Infinity && pm.stop[i] && me.explored[i]) move.push(i)
  if (d.ranged && !isEmbarked(s, u)) for (const [x, y] of tilesWithin(s, u.x, u.y, d.range!)) {
    const i = idx(s, x, y)
    if (!inMap(s, x, y) || !hexDist(x, y, u.x, u.y) || !me.explored[i]) continue
    if (d.range! < 3 && !lineOfSight(s, u.x, u.y, x, y)) continue
    fire.push(i)
  }
  return { move, fire }
}
