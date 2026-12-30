// Pravidla hry: výnosy, města, pohyb, boj, průběh tahu. Bez závislosti na Phaseru.
import { ratVoice, verminVoice, voice } from './voice.ts'
import {
  MARVEL, isMarvel, OAK, acornWord, PROMO_DRILL, PROMO_GUARD, ERAS, GOLDEN_TURNS, WAR_TRADITION, UNIQUE_SCALE, NATION_BUILDING, nationBuilding, buildingName, SCI, BASE_TURNS, EUREKA, EUREKA_SHARE, EUREKA_BONUS, REPEAT_STEP, TUNE, techEra, TRADITIONS, TRADITION_IDS, BRANCHES, BRANCH_IDS, branchOf, type BranchId, traditionCost, type TraditionId, SCENARIOS, BUILDINGS, BUILDING_IDS, DIFFICULTY, IMPROVEMENTS, CLEAR, REPAIR, REPLACE_TURNS, PILLAGE_GOLD, LINK_TECH, NATIONS, PROMO_IDS, PROMO_MAX, RESOURCES, ROAD, TECHS, TECH_IDS, TERRAIN, TRADE, UNITS, UNIT_IDS, XP_LEVELS, unitFor,
  type BuildingId, type NationId, type ImprovementId, type PromoId, type ResourceId, type TechId, type UnitDef, type UnitId, type Yields,
  PERSONAS, type PersonaId, PROJECTS, type ProjectId, SUNFLOWER, SWAN } from './data.ts'
import { hexDist, neighborXY } from './hex.ts'
import { rand } from './rng.ts'
import { log } from './log.ts'
import { discoverStates, guardStrength, questBuilding, questCamp, questTech, settleFates, stateAttacked, stateBonus, stateCaptured, stateFallen, stateHostile } from './states.ts'
import { cityMarvel, tileMarvel, marvelsOf, hasMarvel, marvelAt, marvelBlock, marvelBusy, marvelCityLost, marvelDone, marvelLoot, marvelSiteOk, marvelSpot, sackMarvel } from './marvel.ts'
import { spotOaks, fellOaks, oakSync, oakTick, isWild, oakBuildBlock, oakBuilt, oakBusy, oakCityLost, sackSling, slingAt } from './oak.ts'
import { establishRoute, pruneRoutes, raidRoute, routeFree, routeGoods, routeIncome, routeSlots, routeSources, routeToRaid, routesBetween, tradeBlock, tradesWith } from './trade.ts'
import { barbId, type BuildItem, type City, type GameEvent, type GameState, type JobId, type Note, type Player, type Tile, type Unit } from './types.ts'

// ---------------------------------------------------------------- události

const events: GameEvent[] = []
export function emit(ev: GameEvent): void { events.push(ev) }
export function drainEvents(): GameEvent[] { return events.splice(0) }

/** Lidští hráči, kteří jsou ještě ve hře. */
export function humans(s: GameState): Player[] { return s.players.filter(p => p.human && p.alive) }

export function note(s: GameState, pid: number, text: string, kind: Note['kind'] = 'info', x?: number, y?: number, img?: string): void {
  if (!s.players[pid]?.human) return
  s.notes.push({ pid, turn: s.turn, text, kind, x, y, ...(img ? { img } : {}) })
  // Každému hráči zůstává posledních 60 zpráv.
  let n = 0
  for (const o of s.notes) if (o.pid === pid) n++
  for (let i = 0; n > 60 && i < s.notes.length; i++) if (s.notes[i].pid === pid) { s.notes.splice(i--, 1); n-- }
}

/**
 * Zpráva, která čeká na hráčovo rozhodnutí: ve výpisu má výstražný trojúhelník.
 * Stejná zpráva se neopakuje častěji než jednou za `every` tahů.
 */
export function noteAct(s: GameState, pid: number, text: string, x?: number, y?: number, every = 1, kind: Note['kind'] = 'info'): void {
  if (s.notes.some(n => n.pid === pid && n.text === text && s.turn - n.turn < every)) return
  note(s, pid, text, kind, x, y)
  const n = s.notes[s.notes.length - 1]
  if (n && n.pid === pid && n.text === text) n.act = true
}

/** Zpráva všem lidským hráčům. `own` přepíše text pro jednotlivé hráče (null = tomuto hráči nic), `only` omezí příjemce. */
/** Město přišlo o obyvatele: zapíše se kdy a proč, ať to hráč na mapě nepřehlédne. */
export function shrink(s: GameState, c: City, n: number, why: NonNullable<City['shrunk']>['why']): void {
  c.pop -= n
  c.shrunk = { t: s.turn, n, why }
  emit({ e: 'shrink', city: c.id, x: c.x, y: c.y, n, why })
}

export function noteAll(s: GameState, text: string | null, kind: Note['kind'] = 'info', x?: number, y?: number, own: Record<number, string | null> = {}, only?: (p: Player) => boolean, img?: string): void {
  for (const h of humans(s)) {
    const t = h.id in own ? own[h.id] : only && !only(h) ? null : text
    if (t) note(s, h.id, t, kind, x, y, img)
  }
}

// ---------------------------------------------------------------- mapa

export const idx = (s: GameState, x: number, y: number): number => y * s.W + x
export const inMap = (s: GameState, x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.W && y < s.H
export function tileAt(s: GameState, x: number, y: number): Tile | null { return inMap(s, x, y) ? s.tiles[y * s.W + x] : null }

export function neighbors(s: GameState, x: number, y: number): [number, number][] {
  const out: [number, number][] = []
  for (let d = 0; d < 6; d++) {
    const n = neighborXY(x, y, d)
    if (inMap(s, n[0], n[1])) out.push(n)
  }
  return out
}

export function tilesWithin(s: GameState, x: number, y: number, r: number): [number, number][] {
  const out: [number, number][] = []
  for (let yy = Math.max(0, y - r); yy <= Math.min(s.H - 1, y + r); yy++) {
    for (let xx = Math.max(0, x - r - 1); xx <= Math.min(s.W - 1, x + r + 1); xx++) {
      if (hexDist(x, y, xx, yy) <= r) out.push([xx, yy])
    }
  }
  return out
}

// ---------------------------------------------------------------- dotazy

export const isCivilian = (u: Unit): boolean => !!UNITS[u.type].civilian
/** Kláda a věž: samy neútočí a jezdí s pěchotou. */
export const isEngine = (u: Unit): boolean => !!UNITS[u.type].engine
/**
 * Místo na poli. Na jedno pole se vejde od každého druhu jedna vlastní jednotka: civilista, stroj (kláda, věž)
 * a bojová jednotka, která je kryje.
 */
export type Slot = 'civ' | 'eng' | 'mil'
export const slotOf = (u: Unit): Slot => (isCivilian(u) ? 'civ' : isEngine(u) ? 'eng' : 'mil')
export function unitsAt(s: GameState, x: number, y: number): Unit[] { return s.units.filter(u => u.x === x && u.y === y) }
/** Vojenská jednotka na poli: bojová, a když tam žádná nestojí, stroj (osamělé kláda či věž se dá napadnout). */
export function militaryAt(s: GameState, x: number, y: number): Unit | undefined {
  let eng: Unit | undefined
  for (const u of s.units) if (u.x === x && u.y === y && !isCivilian(u)) { if (!isEngine(u)) return u; eng ??= u }
  return eng
}
/** Stroj (kláda, věž) na poli. */
export function engineAt(s: GameState, x: number, y: number): Unit | undefined { return s.units.find(u => u.x === x && u.y === y && isEngine(u)) }
/** Stroj kryje vlastní bojová jednotka na stejném poli: palisády ani soupeř na něj nemíří, dokud ona stojí. */
export function engineCovered(s: GameState, u: Unit): boolean {
  return isEngine(u) && s.units.some(o => o.owner === u.owner && o.x === u.x && o.y === u.y && slotOf(o) === 'mil')
}
export function civilianAt(s: GameState, x: number, y: number): Unit | undefined { return s.units.find(u => u.x === x && u.y === y && isCivilian(u)) }
export function cityAt(s: GameState, x: number, y: number): City | undefined { return s.cities.find(c => c.x === x && c.y === y) }
export function cityById(s: GameState, id: number): City | undefined { return s.cities.find(c => c.id === id) }
export function unitById(s: GameState, id: number): Unit | undefined { return s.units.find(u => u.id === id) }
export function citiesOf(s: GameState, pid: number): City[] { return s.cities.filter(c => c.owner === pid) }
export function unitsOf(s: GameState, pid: number): Unit[] { return s.units.filter(u => u.owner === pid) }
export const hasTech = (p: Player, t: TechId): boolean => p.techs.includes(t)

export const isWater = (t: Tile): boolean => !TERRAIN[t.t].land
export const isNaval = (u: Unit): boolean => !!UNITS[u.type].naval
/** Zamrzlá pobřežní voda (zima ve zvířecím světě): led unese pozemní jednotky, plavidla v něm uvíznou. Oceán nezamrzá. */
export function isIce(s: GameState, t: Tile): boolean { return t.t === 'coast' && isWinter(s) }
/** Plavidlo zamrzlé v ledu: do jara se nehne (střílet a bránit se může dál). */
export function iceBound(s: GameState, u: Unit): boolean { return isNaval(u) && isIce(s, s.tiles[idx(s, u.x, u.y)]) }
/** Voda, po které se pluje: všechna kromě ledu. */
export function isOpenWater(s: GameState, t: Tile): boolean { return isWater(t) && !isIce(s, t) }
/** Pozemní jednotka na vodě pluje na člunech: nemůže útočit a brání se slabě. Na ledu stojí jako na souši. */
export function isEmbarked(s: GameState, u: Unit): boolean { return !isNaval(u) && isOpenWater(s, s.tiles[idx(s, u.x, u.y)]) }
export function isCoastal(s: GameState, x: number, y: number): boolean { return neighbors(s, x, y).some(n => isWater(s.tiles[idx(s, n[0], n[1])])) }

/** Smí jednotka na dané pole (bez ohledu na obsazení)? Naloďovat se umí jen hráč; soupeři vodu nechávají plavidlům. */
export function canEnterTile(s: GameState, u: Unit, t: Tile): boolean {
  const d = UNITS[u.type]
  if (isWater(t)) {
    if (d.naval) return t.t === 'coast' || !!d.ocean
    // Po ledu přejde každý, i bez Vorařství a i jednotky počítače; jen těžké stroje by se probořily.
    // Stroj, který na voru zastihl mráz, zůstane zamrzlý, kde je: dál po ledu nemůže, na břeh ano.
    if (isIce(s, t)) return !d.siege || s.tiles[idx(s, u.x, u.y)] === t
    const p = s.players[u.owner]
    // Koho na pobřežní vodě zastihlo tání, pluje po ní dál, i když se jinak naloďovat neumí.
    const adrift = t.t === 'coast' && isWater(s.tiles[idx(s, u.x, u.y)])
    if (!p.human && !u.sea && !adrift) return false
    if (u.owner === barbId(s)) return t.t === 'coast'
    // Vydry a bobři plavou a sovy létají: na pobřežní vodu smějí i bez Vorařství.
    if (t.t === 'coast' && (adrift || kin(p, 'thal') || kin(p, 'lume') || kin(p, 'aur'))) return true
    return hasTech(p, t.t === 'coast' ? 'sailing' : 'navigation')
  }
  return !d.naval && TERRAIN[t.t].passable
}

/** Pohyb na začátku tahu: naloděné jednotky plují pevnou rychlostí. */
/** Rychlost naloděných jednotek. */
/** Válečná tradice může pozemnímu vojsku přidat pohyb (viz WAR_TRADITION.move). */
function warMove(s: GameState, u: Unit): number {
  return WAR_TRADITION.move && !isCivilian(u) && !UNITS[u.type].naval && s.players[u.owner]?.traditions.includes('warrior') ? WAR_TRADITION.move : 0
}
export function embarkSpeed(p: Player): number { return (hasTech(p, 'navigation') ? 4 : 3) + (p.nation === 'thal' ? 1 : 0) + (p.traditions.includes('sea') ? 1 : 0) }

export function maxMoves(s: GameState, u: Unit): number {
  // Medvědí vojsko se v zimním spánku nehne z místa (civilní jednotky nespí).
  if (unitAsleep(s, u)) return 0
  const p = s.players[u.owner]
  if (isEmbarked(s, u)) return embarkSpeed(p)
  return UNITS[u.type].move + promoCount(u, 'march') + warMove(s, u) + (UNITS[u.type].mounted && p.nation === 'tark' ? 1 : 0) + (isNaval(u) && p.nation === 'thal' ? 1 : 0) + (isNaval(u) && hasMarvel(s, u.owner, 'beacon') ? 1 : 0) + (isNaval(u) && p.traditions.includes('sea') ? 1 : 0)
}

export function atWar(s: GameState, a: number, b: number): boolean {
  if (a === b) return false
  if (a === barbId(s) || b === barbId(s)) return true
  return s.players[a].war.includes(b)
}

export function resourceVisible(p: Player, r: ResourceId): boolean {
  const t = RESOURCES[r].tech
  return !t || hasTech(p, t)
}

/** Kolik jednotek uživí jeden zdroj strategické suroviny. */
export const UNITS_PER_SOURCE = 2

/** Počet vlastních zdrojů suroviny: pole ve vlastním území s patřičným vylepšením nebo pod městem. */
export function ownSources(s: GameState, pid: number, r: ResourceId): number {
  let n = 0
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i]
    if (t.owner !== pid || t.res !== r) continue
    if ((t.imp === RESOURCES[r].improvement && !t.ruin) || s.cities.some(c => c.y * s.W + c.x === i)) n++
  }
  return n
}

/** Vlastní zdroj suroviny (bez nakoupených). */
export function ownsResource(s: GameState, pid: number, r: ResourceId): boolean { return ownSources(s, pid, r) > 0 }

/** Kolik jednotek může hráč se surovinou držet: vlastní zdroje + nakoupené − prodané, krát jednotek na zdroj. */
export function resourceCap(s: GameState, pid: number, r: ResourceId): number {
  let n = ownSources(s, pid, r) + routeSources(s, pid, r)
  for (const d of s.deals) {
    if (d.res !== r) continue
    if (d.buyer === pid && ownsResource(s, d.seller, r)) n++
    if (d.seller === pid) n--
  }
  return Math.max(0, n) * UNITS_PER_SOURCE
}

/** Kolik kapacity už je zabrané: existující jednotky a všechny, které má hráč ve výrobě nebo ve frontě kteréhokoli města. */
export function resourceUsed(s: GameState, pid: number, r: ResourceId): number {
  let n = 0
  for (const u of s.units) if (u.owner === pid && UNITS[u.type].needs === r) n += unitSize(u)
  for (const c of s.cities) {
    if (c.owner !== pid) continue
    for (const it of [c.build, ...c.queue]) if (it?.kind === 'unit' && UNITS[it.id].needs === r) n++
  }
  return n
}

export function resourceFree(s: GameState, pid: number, r: ResourceId): number {
  return resourceCap(s, pid, r) - resourceUsed(s, pid, r)
}

/** Má hráč k surovině vůbec nějaký přístup (vlastní zdroj nebo koupi)? */
export function hasResource(s: GameState, pid: number, r: ResourceId): boolean { return resourceCap(s, pid, r) > 0 }

// ---------------------------------------------------------------- výnosy

export function tileYield(s: GameState, i: number, pid: number): Yields {
  const t = s.tiles[i]
  const p = s.players[pid]
  const nation = p.nation
  const td = TERRAIN[t.t]
  let food = td.food, prod = td.prod, gold = td.gold
  if (t.forest) { food = Math.min(food, 1); prod += 1 }
  if (t.res && resourceVisible(p, t.res)) { const r = RESOURCES[t.res]; food += r.food; prod += r.prod; gold += r.gold; if (t.res === 'stone' && nation === 'morv') prod += 1 }
  if (t.imp && !t.ruin) {
    const im = IMPROVEMENTS[t.imp]
    food += im.food; prod += im.prod; gold += im.gold
    // Zavlažování pomáhá jen záhonům u řeky; pile řeka plaví dřevo; ves vynáší víc ve městě spojeném s hlavním.
    if (t.imp === 'farm') {
      if (nation === 'aur') food += 1; if (hasTech(p, 'irrigation') && t.river) food += 1; if (t.river && kin(p, 'aur')) food += KIN_RULES.damFood
      // Roční období: na podzim sklizeň, v zimě pole skoro nerodí – kromě křeččích zásob a bobřích hrází.
      const sn = seasonOf(s)
      if (sn === 'autumn') food += SEASON.harvest
      else if (sn === 'winter' && !kin(p, 'zahi') && !(t.river && kin(p, 'aur')) && !(SEASON.badgerStore && kin(p, 'lume')) && !hasMarvel(s, pid, 'honey')) food = Math.max(0, food - SEASON.winterFarm)
    }
    // Slunečnice: v létě semínka k jídlu, na podzim olej (výroba) a žaludy za sklizeň, na jaře a v zimě nic.
    if (t.imp === 'sunflower') {
      const sn = seasonOf(s)
      if (sn === 'summer') food += SUNFLOWER.summerFood
      else if (sn === 'autumn') { prod += SUNFLOWER.autumnProd; gold += SUNFLOWER.harvestGold }
      else if (!sn) food += SUNFLOWER.flat
    }
    if (t.imp === 'lumber' && t.river) prod += 1
    // Lišky: les jim vynáší víc, až když v něm stojí dřevárna (dřív +1 výroba z každého lesního pole od prvního tahu).
    if (t.imp === 'lumber' && nation === 'sylv') prod += 1
    if (t.imp === 'village' && hasTech(p, LINK_TECH) && cityById(s, t.city)?.linked) gold += 1
    if (t.imp === 'village' && p.traditions.includes('merchants')) gold += 1
    if (t.imp === 'fishery' && p.traditions.includes('fishers')) food += 1
    if (t.imp === 'mine' && nation === 'khar') prod += 1
    if (t.imp === 'pasture' && nation === 'tark') food += 1
  }
  if (t.t === 'coast' && nation === 'thal') gold += KIN_RULES.otterCoast
  if (t.t === 'desert' && nation === 'zahi') gold += 1
  if (t.river && td.land) gold += 1
  // Divy: bobří hráz živí pole u řeky, strašák hlídá záhony (jen v sídle, na jehož území stojí).
  if (s.marvels?.length && t.owner === pid) {
    if (t.river && td.land && tileMarvel(s, t, pid, 'dam')) food += 1
    if (t.imp === 'farm' && !t.ruin && tileMarvel(s, t, pid, 'scarecrow')) food += 1
  }
  // Sníh na úrodné zemi mimo les a záhony; led na lovištích je ladicí pravidlo (výchozí vypnuto, vydry loví i pod ledem).
  if ((SEASON.winterSnow || SEASON.winterSea) && seasonOf(s) === 'winter') {
    if (td.land) { if (SEASON.winterSnow && !t.forest && t.imp !== 'farm' && food >= 2) food -= SEASON.winterSnow }
    else if (SEASON.winterSea && !kin(p, 'thal')) food = Math.max(0, food - SEASON.winterSea)
  }
  return { food, prod, gold }
}

/** Observatoř je silnější ve městě na pahorkatině nebo hned u hor. */
export function observatorySite(s: GameState, c: City): boolean {
  return s.tiles[idx(s, c.x, c.y)].t === 'hills' || neighbors(s, c.x, c.y).some(n => s.tiles[idx(s, n[0], n[1])].t === 'mountain')
}

export interface CityYields { food: number; prod: number; gold: number; sci: number; culture: number; foodNet: number }

/** Pole břehu, ze kterých labuť žere: sousední souš na území některého rodu. */
export function swanShore(s: GameState, u: Unit): number[] {
  return neighbors(s, u.x, u.y).map(n => idx(s, n[0], n[1])).filter(i => { const t = s.tiles[i]; return !isWater(t) && t.owner >= 0 && t.owner !== barbId(s) })
}
/** Sídlo, kterému pole patří: to, které ho má přidělené, jinak nejbližší sídlo vlastníka. */
function tileCity(s: GameState, i: number): City | null {
  const t = s.tiles[i], x = i % s.W, y = (i / s.W) | 0
  let best: City | null = null, bd = Infinity
  for (const c of s.cities) {
    if (c.owner !== t.owner || c.state) continue
    if (c.id === t.city) return c
    const d = hexDist(c.x, c.y, x, y)
    if (d < bd) { bd = d; best = c }
  }
  return best
}
/** Sídla, kterým labuť stojí u břehu. */
export function swanCities(s: GameState, u: Unit): City[] {
  return [...new Set(swanShore(s, u).map(i => tileCity(s, i)))].filter((c): c is City => !!c)
}
/** Kolik by labutě tento tah sežraly sídlu: `SWAN.eat` za každé pole jeho břehu, se kterým některá sousedí. */
export function swanAppetite(s: GameState, c: City): number {
  let n = 0
  for (const u of s.units) if (UNITS[u.type].swan) for (const i of swanShore(s, u)) if (tileCity(s, i) === c) n += SWAN.eat
  return n
}
/**
 * Labutě žerou při zpracování sídla, hned po sklizni: ze zásoby i z přírůstku toho tahu, ale ne pod nulu – sídlo kvůli
 * nim nehladoví, jen přestane růst. Obyvatele ze sousedních polí břehu vyženou na jiná (viz `cityWorkable`). Vrací, kolik sežraly.
 */
export function swanBite(s: GameState, c: City): number {
  const want = swanAppetite(s, c)
  if (!want) return 0
  const n = Math.min(want, Math.max(0, Math.floor(c.food)))
  c.food -= n
  const u = s.units.find(o => UNITS[o.type].swan && swanShore(s, o).some(i => tileCity(s, i) === c))!
  noteAct(s, c.owner, `Labuť žere ze břehu u\u00a0města ${c.name} a\u00a0obyvatelé před ní utekli z\u00a0polí. Dokud ji nezabijete, sežere každý tah až ${want}\u00a0jídla ze zásoby i\u00a0z\u00a0přírůstku. Labuť: „${verminVoice('eat', u.x + u.y + c.id)}“`, u.x, u.y, 5, 'bad')
  if (n && s.players[c.owner].human) emit({ e: 'sound', id: 'steal' })
  u.loot = (u.loot ?? 0) + n
  log(s, c.owner, 'havěť', () => `labuť sežrala ${n} jídla u města ${c.name}`)
  return n
}

export function cityWorkable(s: GameState, c: City): number[] {
  const out: number[] = []
  // Pole břehu vedle labutě nejde obdělávat: obyvatelé před ní utekli na jiná.
  const swans = s.units.filter(u => UNITS[u.type].swan)
  for (const [x, y] of tilesWithin(s, c.x, c.y, BORDER_MAX)) {
    if (x === c.x && y === c.y) continue
    const i = idx(s, x, y)
    const t = s.tiles[i]
    if (t.owner !== c.owner || t.t === 'mountain' || isWild(s, t)) continue
    if (t.city !== c.id && t.city !== -1) continue
    if (swans.length && !isWater(t) && swans.some(u => hexDist(u.x, u.y, x, y) === 1)) continue
    // Pole s divem nebo jeho staveništěm se neobdělává.
    if (marvelBusy(s, i)) continue
    out.push(i)
  }
  return out
}

/** Automaticky rozmístí obyvatele na nejlepší pole. */
export function assignWorkers(s: GameState, c: City): void {
  const cand = cityWorkable(s, c).filter(i => !s.cities.some(o => o.id !== c.id && o.owner === c.owner && o.worked.includes(i)))
  // Zabraná pole nepřítelem (stojí na nich nepřátelská jednotka) nelze obdělávat.
  const free = cand.filter(i => { const u = s.units.find(v => v.y * s.W + v.x === i && !isCivilian(v)); return !u || !atWar(s, u.owner, c.owner) })
  const needFood = c.pop <= 3 ? 3.2 : 2.6
  // Zaměření města dá zvolenému výnosu výraznou přednost; ostatní výnosy rozhodují mezi stejně dobrými poli.
  // Vyvážené sídlo na stropu obyvatel už jídlem neroste: obyvatelé jdou za výrobou, ať je strouha či stoka dřív. Hlad hlídá smyčka níž.
  const capped = !c.focus && c.pop >= popCap(s, c)
  const w = c.focus === 'food' ? [8, 1.2, 0.8] : c.focus === 'prod' ? [1.5, 8, 0.8] : c.focus === 'gold' ? [1.5, 1.2, 8] : capped ? [0.8, 2.6, 1.2] : [needFood, 2.3, 1.2]
  // Pole se hodnotí i s tím, co k němu přidají stavby města (kotviště, mlýn, sušárna, pila).
  const score = (i: number) => { const y = workedYield(s, c, i); return y.food * w[0] + y.prod * w[1] + y.gold * w[2] }
  free.sort((a, b) => score(b) - score(a))
  c.worked = free.slice(0, c.pop)
  if (c.focus === 'food') return
  // Žádné rozmístění nesmí město vyhladovět, ani to bez zaměření. Dokud jídlo nevychází, mění se vždy to pole, jehož
  // výměna stojí nejméně zvoleného výnosu na každé získané jídlo – a jen tolikrát, kolikrát je potřeba.
  const food = (i: number) => workedYield(s, c, i).food
  for (let n = 0, net = 0; n < c.pop * 2 && (net = cityYields(s, c).foodNet) < 0; n++) {
    const rest = free.filter(i => !c.worked.includes(i))
    let best: [number, number] | null = null, bestCost = Infinity
    for (const out of c.worked) for (const into of rest) {
      // Jídlo nad to, co chybí, se nepočítá: jinak vyhraje výměna, která přinese zbytečně moc jídla za zbytečně moc výnosu.
      const gain = Math.min(food(into) - food(out), -net)
      if (gain <= 0) continue
      const cost = (score(out) - score(into)) / gain
      if (cost < bestCost) { bestCost = cost; best = [out, into] }
    }
    if (!best) break
    c.worked[c.worked.indexOf(best[0])] = best[1]
  }
}

/** Co dá městu jedno obdělávané pole včetně příspěvku staveb (kotviště, mlýn, sušárna, pila). */
function workedYield(s: GameState, c: City, i: number): { food: number; prod: number; gold: number } {
  const y = tileYield(s, i, c.owner), t = s.tiles[i]
  const has = (b: BuildingId) => c.buildings.includes(b)
  let food = y.food, prod = y.prod
  if (has('harbor') && isWater(t)) food += 1
  if (has('mill') && t.river && TERRAIN[t.t].land) prod += RIVER_CITY.millProd
  // Sušárna a pila: bonus za každé obdělávané (nevypleněné) pole s daným vylepšením.
  const imp = t.ruin ? null : t.imp
  if (has('dryer') && (imp === 'farm' || imp === 'pasture')) food += 1
  if (has('sawmill') && (imp === 'lumber' || imp === 'mine')) prod += 1
  return { food, prod, gold: y.gold }
}

export function cityYields(s: GameState, c: City): CityYields {
  const p = s.players[c.owner]
  const centre = tileYield(s, idx(s, c.x, c.y), c.owner)
  let food = Math.max(2, centre.food), prod = Math.max(1, centre.prod), gold = centre.gold + 1
  const has = (b: BuildingId) => c.buildings.includes(b)
  for (const i of c.worked) { const y = workedYield(s, c, i); food += y.food; prod += y.prod; gold += y.gold }
  let sci = Math.ceil(c.pop * SCI.perPop)
  // Výhody od svobodných kmenů se sbíhají v hlavním městě.
  const sb = c.capital ? stateBonus(s, c.owner) : null
  // Stezka do svobodného kmene nosí jeho zboží sídlu, ze kterého vede.
  const rg = routeGoods(s, c)
  const culture = cultureSources(c, p, s.turn, (sb?.culture ?? 0) + (rg?.culture ?? 0)).reduce((a, x) => a + x[1], 0)
  if (c.capital) { prod += 1; gold += 2; sci += 2 }
  if (sb) { prod += sb.prod; gold += sb.gold; sci += sb.sci; food += sb.food }
  if (rg) { prod += rg.prod; sci += rg.sci; food += rg.food }
  const tr = (id: TraditionId) => p.traditions.includes(id)
  if (tr('craft')) prod += 1
  if (tr('stores')) food += 1
  if (tr('trade')) gold += 2
  if (tr('scribes')) sci += has('library') ? 2 : 1
  if (tr('stargazers')) sci += has('observatory') ? 3 : 1
  if (tr('fishers') && has('harbor')) gold += 1
  if (s.turn < p.goldenUntil) { prod += 1; gold += 1 }
  if (has('harbor')) gold += 2
  if (has('granary')) food += 2
  food += TUNE.cityFood
  if (has('pantry')) food += 3
  if (has('workshop')) prod += 2
  if (has('guildhall')) prod += 2 + Math.floor(c.pop / 4)
  if (has('caravanserai') && c.linked) gold += 3
  gold += p.empire ?? 0
  // Rodová stavba přidává něco navíc k běžné, kterou nahrazuje.
  const nb = NATION_BUILDING[p.nation]
  if (nb && has(nb.base)) { food += nb.food ?? 0; prod += nb.prod ?? 0; gold += nb.gold ?? 0; sci += nb.sci ?? 0 }
  if (has('library')) sci += SCI.library
  if (has('university')) { sci += SCI.university; prod += SCI.universityProd }
  if (has('observatory')) sci += SCI.observatory + (observatorySite(s, c) ? SCI.observatorySite : 0)
  // Sovy: síň svitků i svatyně dají pevnou vědu navíc a každá zvedá vědu celého sídla (násobí se až nakonec, po dutině mudrců).
  const owlHalls = p.nation === 'lume' ? Number(has('library')) + Number(has('temple')) : 0
  sci += owlHalls * SCI.owlFlat
  if (has('temple')) gold += 1
  if (has('academy')) sci = Math.round((sci + 3) * (1 + SCI.academy))
  if (owlHalls) sci = Math.round(sci * (1 + owlHalls * SCI.owlShare))
  if (has('court')) gold += 4
  if (has('market')) gold = Math.round((gold + 2) * 1.25)
  if (has('bank')) gold = Math.round((gold + 3) * 1.2)
  if (!p.human && c.owner !== barbId(s)) {
    const m = DIFFICULTY[s.difficulty].aiMult
    prod = Math.max(1, Math.round(prod * m)); sci = Math.max(1, Math.round(sci * m)); food = Math.round(food * (0.5 + m / 2))
  }
  // Výuka: hráčova města vyrábějí třikrát rychleji a mají 2 jídla navíc, ať nováček na první jednotky nečeká desítky tahů.
  if (s.scenario === 'tutorial' && p.human) { prod *= 3; food += 2 }
  // Běžící projekt mění část výroby na žaludy nebo kulturu.
  // Medvědí sídla v zimním spánku vyrábějí jen zčásti (i projekty a převod výroby na žaludy).
  // Divy na území sídla.
  if (s.marvels?.length) {
    if (cityMarvel(s, c, 'anthill')) prod += Math.floor(c.pop / 3)
    if (cityMarvel(s, c, 'honey')) food += 2
    if (cityMarvel(s, c, 'beacon')) gold += 3
    if (cityMarvel(s, c, 'owlnest')) sci += 4
    // Rezavý stroj: dobývací stroje staví sídlo dvojnásobnou výrobou.
    if (c.build?.kind === 'unit' && UNITS[c.build.id].siege && cityMarvel(s, c, 'machine')) prod = Math.round(prod * (1 + MARVEL.machine))
  }
  if (asleep(s, c.owner)) prod = Math.ceil(prod * KIN_RULES.sleepProd)
  const pj = projectYield(c, prod)
  // Spící medvědi jedí méně.
  const eat = asleep(s, c.owner) ? Math.ceil(c.pop * 2 * KIN_RULES.sleepEat) : c.pop * 2
  return { food, prod, gold: gold + pj.gold, sci, culture: culture + pj.culture + (cityMarvel(s, c, 'circle') ? 4 : 0), foodNet: food - eat }
}

/** Odkud město bere kulturu (pro výpočet i pro nápovědu). */
export function cultureSources(c: City, p?: Player, turn = 0, states = 0): [string, number][] {
  const out: [string, number][] = [['Město', 1]]
  // Velké město dává víc kultury než několik malých.
  if (c.pop >= 4) out.push(['Obyvatelé', Math.floor(c.pop / 4)])
  if (p?.traditions.includes('feasts')) out.push([TRADITIONS.feasts.name, 2])
  if (p && turn < p.goldenUntil) out.push(['Zlatý věk', 1])
  if (c.capital) out.push(['Hlavní město', 1])
  if (c.buildings.includes('monument')) out.push([BUILDINGS.monument.name, 2])
  if (c.buildings.includes('temple')) out.push([BUILDINGS.temple.name, 3])
  if (c.buildings.includes('amphitheater')) out.push([BUILDINGS.amphitheater.name, 4])
  if (p?.nation === 'lume') { const n = Number(c.buildings.includes('library')) + Number(c.buildings.includes('temple')); if (n) out.push([NATIONS.lume.trait, n]) }
  { const nb = p ? NATION_BUILDING[p.nation] : undefined; if (nb?.culture && c.buildings.includes(nb.base)) out.push([nb.name, nb.culture]) }
  if (c.buildings.includes('wonder')) out.push(['Velký sněm', 4])
  if (states) out.push(['Svobodné kmeny', states])
  return out
}

/** Kolik nastřádané kultury je třeba na 2. a 3. okruh hranic. */
/** Nejdál od města, kam jeho hranice dosáhnou. */
export const BORDER_MAX = 3
/** Cena dalšího pole v kultuře: základ a příplatek za každé pole, které už město zabralo. */
export const BORDER_BASE = 8
export const BORDER_STEP = 2
/** Nejmenší vzdálenost dvou měst. */
export const CITY_GAP = 5
/** Strop obyvatel: bez strouhy, s strouhou bez stoky. */
export const POP_CAP = [6, 12]

/** Kolik obyvatel město nejvýš uživí se svými stavbami. */
/** Řeka u sídla: sladká voda zvedá strop obyvatel bez strouhy a mlýnek dá výrobu za každé obdělávané pole u řeky. */
export const RIVER_CITY = { cap: 2, millProd: 1 }

/** Stojí sídlo na poli, kolem kterého teče řeka (sladká voda)? */
export function freshWater(s: GameState, c: { x: number; y: number }): boolean {
  return !!s.tiles[idx(s, c.x, c.y)].river
}

export function popCap(s: GameState, c: City): number {
  return !c.buildings.includes('aqueduct') ? POP_CAP[0] + (freshWater(s, c) ? RIVER_CITY.cap : 0) : !c.buildings.includes('sewer') ? POP_CAP[1] : Infinity
}

/** Kolik kultury stojí další pole města. */
export function borderCost(s: GameState, c: City): number {
  const base = BORDER_BASE + BORDER_STEP * (c.grown ?? 0)
  return s.players[c.owner].traditions.includes('chroniclers') ? Math.ceil(base * 0.75) : base
}

/** Pole, která může město zabrat: volná, do tří polí od města a sousedící s jeho územím. */
export function borderOptions(s: GameState, c: City): number[] {
  const out: number[] = []
  for (const [x, y] of tilesWithin(s, c.x, c.y, BORDER_MAX)) {
    const i = idx(s, x, y)
    if (s.tiles[i].owner !== -1) continue
    if (neighbors(s, x, y).some(n => s.tiles[idx(s, n[0], n[1])].city === c.id)) out.push(i)
  }
  return out
}

/** Jak moc město o pole stojí: suroviny napřed, pak řeka a výnos, bližší dřív, hory nakonec. */
export function borderValue(s: GameState, c: City, i: number): number {
  const t = s.tiles[i], p = s.players[c.owner]
  const y = tileYield(s, i, c.owner)
  let v = y.food * 1.4 + y.prod + y.gold * 0.6
  if (t.res && resourceVisible(p, t.res)) v += RESOURCES[t.res].strategic ? 40 : 20
  if (t.river) v += 1.5
  if (t.t === 'mountain') v -= 30
  if (t.t === 'ocean') v -= 4
  return v - hexDist(c.x, c.y, i % s.W, (i / s.W) | 0) * 3
}

/** Které pole město zabere příště: hráčova volba, jinak nejcennější. −1 = není co, nebo se čeká na hráče. */
export function borderTarget(s: GameState, c: City): number {
  const opts = borderOptions(s, c)
  if (c.nextTile !== undefined && opts.includes(c.nextTile)) return c.nextTile
  if (c.border === 'manual' && s.players[c.owner].human) return -1
  let best = -1, bv = -Infinity
  for (const i of opts) { const v = borderValue(s, c, i); if (v > bv) { bv = v; best = i } }
  return best
}

/** Připojí pole k městu. */
function claimTile(s: GameState, c: City, i: number): void {
  const t = s.tiles[i]
  t.owner = c.owner; t.city = c.id
  c.radius = Math.max(c.radius, hexDist(c.x, c.y, i % s.W, (i / s.W) | 0))
  if (s.players[c.owner].human && t.res && RESOURCES[t.res].strategic && resourceVisible(s.players[c.owner], t.res)) {
    const need = unitsNeeding(s, c.owner, t.res)
    note(s, c.owner, `${c.name} zabralo pole se surovinou ${RESOURCES[t.res].name.toLowerCase()}. ${need.length ? `Pošlete tam hrabáče postavit ${RESOURCES[t.res].improvement === 'mine' ? 'lom' : 'ohradu'} – pak půjde stavět: ${need.join(', ')}.` : ''}`, 'good', i % s.W, (i / s.W) | 0)
  }
}

/** Růst hranic: za nastřádanou kulturu město zabírá pole po jednom. */
export function growBorders(s: GameState, c: City): void {
  for (let guard = 0; guard < 4; guard++) {
    const cost = borderCost(s, c)
    if (c.culture < cost) return
    const i = borderTarget(s, c)
    if (i < 0) {
      if (c.border === 'manual' && s.players[c.owner].human && borderOptions(s, c).length) noteAct(s, c.owner, `${c.name} má dost kultury na další pole. Otevřete město a vyberte, které zabrat.`, c.x, c.y)
      return
    }
    c.culture -= cost
    c.grown = (c.grown ?? 0) + 1
    delete c.nextTile
    claimTile(s, c, i)
    updateVisibility(s, c.owner)
  }
}

export function growthNeed(s: GameState, c: City): number {
  const base = Math.floor((11 + 6 * (c.pop - 1) + Math.pow(c.pop - 1, 1.5)) * TUNE.growthCost)
  const need = s.players[c.owner].nation === 'aur' ? Math.round(base * 0.85) : base
  // Vlčí ležení rostou pomaleji: smečka se drží pohromadě a města zůstávají menší.
  return kin(s.players[c.owner], 'tark') ? Math.round(need * KIN_RULES.wolfGrowth) : need
}

export function freeUnits(s: GameState, pid: number): number { return 3 + citiesOf(s, pid).length * 2 }

export interface Income { gold: number; sci: number; upkeep: number; maint: number; trade: number; /** Z toho obchodní cesty. */ routes: number }
export function playerIncome(s: GameState, pid: number): Income {
  let gold = 0, sci = 0, maint = 0
  for (const c of citiesOf(s, pid)) {
    const y = cityYields(s, c)
    gold += y.gold; sci += y.sci
    for (const b of c.buildings) maint += BUILDINGS[b].maint
  }
  const mil = headcount(unitsOf(s, pid).filter(u => !isCivilian(u)))
  const upkeep = Math.max(0, mil - freeUnits(s, pid))
  let trade = 0
  for (const d of s.deals) { if (d.seller === pid) trade += d.gpt; if (d.buyer === pid) trade -= d.gpt }
  const routes = routeIncome(s, pid)
  return { gold: gold - maint - upkeep + trade + routes, sci, upkeep, maint, trade, routes }
}

// ---------------------------------------------------------------- území a viditelnost

export function claimTiles(s: GameState, c: City): void {
  for (const [x, y] of tilesWithin(s, c.x, c.y, c.radius)) {
    const t = s.tiles[idx(s, x, y)]
    if (t.owner !== -1) continue
    t.owner = c.owner; t.city = c.id
    // Strategická surovina v novém území stojí za zprávu.
    if (s.players[c.owner].human && t.res && RESOURCES[t.res].strategic && resourceVisible(s.players[c.owner], t.res) && !cityAt(s, x, y)) {
      const imp = RESOURCES[t.res].improvement
      const need = unitsNeeding(s, c.owner, t.res)
      note(s, c.owner, `Na území města ${c.name} je surovina ${RESOURCES[t.res].name.toLowerCase()}. ${need.length ? `Pošlete tam hrabáče postavit ${imp === 'mine' ? 'lom' : 'ohradu'} – pak půjde stavět: ${need.join(', ')}.` : `Vaše vojsko ji nepotřebuje, ale s vylepšením (${imp === 'mine' ? 'lom' : 'ohrada'}) ji můžete prodávat v Diplomacii.`}`, 'good', x, y)
    }
  }
}

/** Jména jednotek hráče, které vyžadují danou surovinu. */
export function unitsNeeding(s: GameState, pid: number, r: ResourceId): string[] {
  const nation = s.players[pid].nation
  return UNIT_IDS.filter(id => UNITS[id].needs === r && (!UNITS[id].nation || UNITS[id].nation === nation) && unitFor(nation, id) === id).map(id => UNITS[id].name)
}

export interface ResourceInfo { res: ResourceId; known: boolean; improved: number[]; raw: number[]; bought: boolean; sold: boolean; cap: number; used: number }

/** Přehled surovin na území hráče: pole s vylepšením (surovina se využívá) a pole bez něj. */
export function resourceReport(s: GameState, pid: number): ResourceInfo[] {
  const p = s.players[pid]
  const out = new Map<ResourceId, ResourceInfo>()
  const get = (r: ResourceId) => { let o = out.get(r); if (!o) { o = { res: r, known: resourceVisible(p, r), improved: [], raw: [], bought: s.deals.some(d => d.buyer === pid && d.res === r), sold: s.deals.some(d => d.seller === pid && d.res === r), cap: resourceCap(s, pid, r), used: resourceUsed(s, pid, r) }; out.set(r, o) } return o }
  for (const r of Object.keys(RESOURCES) as ResourceId[]) if (RESOURCES[r].strategic) get(r)
  for (let i = 0; i < s.tiles.length; i++) {
    const t = s.tiles[i]
    if (t.owner !== pid || !t.res || !resourceVisible(p, t.res)) continue
    const def = RESOURCES[t.res]
    const used = !def.improvement || t.imp === def.improvement || s.cities.some(c => c.y * s.W + c.x === i)
    ;(used ? get(t.res).improved : get(t.res).raw).push(i)
  }
  return [...out.values()].sort((a, b) => Number(!!RESOURCES[b.res].strategic) - Number(!!RESOURCES[a.res].strategic))
}

export function updateVisibility(s: GameState, pid: number): void {
  const p = s.players[pid]
  const n = s.W * s.H
  if (p.visible.length !== n) p.visible = new Array(n).fill(0)
  else p.visible.fill(0)
  if (p.explored.length !== n) p.explored = new Array(n).fill(0)
  const see = (x: number, y: number, r: number) => {
    for (const [tx, ty] of tilesWithin(s, x, y, r)) { const i = idx(s, tx, ty); p.visible[i] = 1; p.explored[i] = 1 }
  }
  const owl = kin(s.players[pid], 'lume') ? KIN_RULES.owlSight : 0
  for (const u of s.units) if (u.owner === pid) see(u.x, u.y, (UNITS[u.type].sight ?? 2) + owl)
  const nest = hasMarvel(s, pid, 'owlnest') ? MARVEL.sight : 0
  for (const c of s.cities) if (c.owner === pid) see(c.x, c.y, c.radius + 1 + nest)
  if (pid !== barbId(s)) for (const q of s.players) {
    if (q.id === pid || q.id === barbId(s) || !q.alive) continue
    // Spojenci vidí, co vidí ten druhý: jeho jednotky i města.
    if (allied(s, pid, q.id)) {
      const qOwl = kin(q, 'lume') ? KIN_RULES.owlSight : 0
      for (const u of s.units) if (u.owner === q.id) see(u.x, u.y, (UNITS[u.type].sight ?? 2) + qOwl)
      for (const c of s.cities) if (c.owner === q.id) see(c.x, c.y, c.radius + 1)
    } else if (hasEmbassy(s, pid, q.id)) {
      // Vyslanectví: trvalý výhled na jejich hlavní město.
      const cap = s.cities.find(c => c.owner === q.id && c.capital)
      if (cap) see(cap.x, cap.y, EMBASSY_SIGHT)
    }
  }
  // Setkání s jinými rody.
  if (pid !== barbId(s)) {
    for (const u of s.units) if (u.owner !== pid && u.owner !== barbId(s) && p.visible[idx(s, u.x, u.y)]) meet(s, pid, u.owner)
    for (const c of s.cities) if (c.owner !== pid && !c.state && p.visible[idx(s, c.x, c.y)]) meet(s, pid, c.owner)
    discoverStates(s, pid)
    spotOaks(s, pid)
  }
}

export function meet(s: GameState, a: number, b: number): void {
  const pa = s.players[a], pb = s.players[b]
  if (pa.met.includes(b)) return
  pa.met.push(b); pb.met.push(a)
  note(s, a, `Setkali jste se s rodem ${NATIONS[pb.nation].name}. Vládne mu ${NATIONS[pb.nation].leader}.`, 'info')
  note(s, b, `Setkali jste se s rodem ${NATIONS[pa.nation].name}. Vládne mu ${NATIONS[pa.nation].leader}.`, 'info')
  if (atWar(s, a, b)) return
  // Výměna pohledu na města: dva počítače si je ukážou, když k sobě nejsou nedůvěřiví; počítač ji člověku nabídne sám.
  if (!pa.human && !pb.human) { if ((pa.attitude[b] ?? 0) >= 0 && (pb.attitude[a] ?? 0) >= 0) exchangeView(s, a, b) }
  else for (const [ai, h] of [[a, b], [b, a]]) {
    const p = s.players[ai]
    if (!p.human && s.players[h].human && (p.attitude[h] ?? 0) >= 0 && !s.offers.some(o => o.kind === 'view' && o.from === ai && o.to === h)) s.offers.push({ from: ai, to: h, kind: 'view' })
  }
}

// ---------------------------------------------------------------- pohyb

export function hasRoad(s: GameState, i: number): boolean {
  return (!!s.tiles[i].road && !s.tiles[i].roadRuin) || s.cities.some(c => c.y * s.W + c.x === i)
}

/** Stojí mezi dvěma poli s cestou lávka? Umí ho rod s Tesařstvím, kterému aspoň jedno z polí patří. */
export function bridged(s: GameState, from: number, to: number): boolean {
  for (const i of [from, to]) { const o = s.tiles[i].owner; if (o >= 0 && o !== barbId(s) && hasTech(s.players[o], ROAD.bridgeTech)) return true }
  return false
}

/** Teče mezi dvěma sousedními poli řeka? */
export function riverBetween(s: GameState, from: number, to: number): boolean {
  const r = s.tiles[from].river
  if (!r) return false
  const x = from % s.W, y = (from / s.W) | 0
  for (let d = 0; d < 6; d++) if (r & (1 << d)) { const n = neighborXY(x, y, d); if (n[1] * s.W + n[0] === to && inMap(s, n[0], n[1])) return true }
  return false
}

/** Cena kroku ze sousedního pole `from` na `to`. Po cestě stojí krok půl bodu, brod přes řeku bod navíc. */
export function moveCost(s: GameState, u: Unit, from: number, to: number): number {
  const t = s.tiles[to]
  // Bludný kořen: vojsko ve válce s majitelem divu platí na jeho území za každý krok víc.
  const maze = s.marvels?.length && t.owner >= 0 && t.owner !== u.owner && !isWater(t) && hasMarvel(s, t.owner, 'mazeroot') && atWar(s, u.owner, t.owner) ? MARVEL.mazeStep : 0
  return plainMoveCost(s, u, from, to) + maze
}
function plainMoveCost(s: GameState, u: Unit, from: number, to: number): number {
  const d = UNITS[u.type]
  const t = s.tiles[to]
  if (isWater(t)) return 1
  // Sovy řeku přeletí.
  // Roční období: zamrzlou řeku přejde každý suchou nohou, rozvodněná jarní zdrží víc.
  const sn = seasonOf(s)
  const ford = sn !== 'winter' && riverBetween(s, from, to) && !kin(s.players[u.owner], 'lume') ? 1 + (sn === 'spring' ? SEASON.flood : 0) : 0
  // Po cestě půl bodu; přes řeku jen po mostě, jinak se brodí jako bez cesty.
  if (hasRoad(s, from) && hasRoad(s, to) && (!ford || bridged(s, from, to))) return 0.5
  // Sovy létají: kopce, les ani houští je nezdrží (řeky a pobřežní vodu přelétají už výš).
  // Pochodník: terén ani brod ho nezdrží.
  if (promoCount(u, 'march') > 0) return 1
  if (d.ignoreTerrain || kin(s.players[u.owner], 'lume')) return 1 + ford
  const nation = s.players[u.owner].nation
  let c = TERRAIN[t.t].move
  if (t.t === 'hills' && nation === 'khar') c = 1
  if (t.forest && nation !== 'sylv') c = Math.max(c, 2)
  return c + ford
}

/** 0 = volno, 1 = lze projít, ale ne zastavit, 2 = neprůchodné. */
function blockLevel(s: GameState, u: Unit, x: number, y: number, occ: Map<number, Unit[]>): number {
  const i = idx(s, x, y)
  const t = s.tiles[i]
  if (!canEnterTile(s, u, t) || closedBorder(s, u, i) >= 0) return 2
  const city = s.cities.find(c => c.x === x && c.y === y)
  // Do cizího města se nevstupuje; do svobodného kmene ani krysáci, kterým formálně patří.
  if (city && (city.owner !== u.owner || city.state)) return 2
  const here = occ.get(i)
  if (!here) return 0
  const civ = isCivilian(u), slot = slotOf(u)
  let level = 0
  for (const o of here) {
    if (o.id === u.id) continue
    if (o.owner !== u.owner) {
      if (!isCivilian(o)) return 2
      // Cizí civilista: voják ve válce ho zajme, jinak blokuje.
      if (civ || isEngine(u) || !atWar(s, u.owner, o.owner)) return 2
    } else if (slotOf(o) === slot) level = 1
  }
  return level
}

/** Nalodění a vylodění spotřebuje zbytek pohybu. */
function stepEndsTurn(s: GameState, u: Unit, from: number, to: number): boolean {
  // Vydry a bobři plavou a sovy létají: vstup do vody ani výstup z ní je nezdrží.
  if (tunnelStep(s, u, from, to)) return true
  // Zdivočelý hvozd po dopadu žaludu: prodrat se do něj stojí celý zbytek pohybu.
  if (isWild(s, s.tiles[to]) && !kin(s.players[u.owner], 'lume')) return true
  return !isNaval(u) && isOpenWater(s, s.tiles[from]) !== isOpenWater(s, s.tiles[to]) && !crossesWater(s, u)
}

/** Jezevčí chodba: krok z vlastního města rovnou do jiného vlastního města do šesti polí. Stojí celý zbytek pohybu. */
function tunnelStep(s: GameState, u: Unit, from: number, to: number): boolean {
  const badger = kin(s.players[u.owner], 'khar'), burrow = hasMarvel(s, u.owner, 'burrow')
  if ((!badger && !burrow) || isNaval(u)) return false
  const a = s.tiles[from], b = s.tiles[to]
  if (a.city < 0 || b.city < 0 || from === to) return false
  const d = hexDist(from % s.W, (from / s.W) | 0, to % s.W, (to / s.W) | 0)
  return d > 1 && d <= KIN_RULES.tunnel + (badger && burrow ? MARVEL.burrowFar : 0) && cityById(s, a.city)?.owner === u.owner && cityById(s, b.city)?.owner === u.owner
}
/** Města, kam z daného pole vede jezevčí chodba (čísla polí). */
function tunnelsFrom(s: GameState, u: Unit, from: number): number[] {
  if ((!kin(s.players[u.owner], 'khar') && !hasMarvel(s, u.owner, 'burrow')) || s.tiles[from].city < 0) return []
  return citiesOf(s, u.owner).map(c => idx(s, c.x, c.y)).filter(to => tunnelStep(s, u, from, to))
}

function occupancy(s: GameState): Map<number, Unit[]> {
  const m = new Map<number, Unit[]>()
  for (const u of s.units) { const i = idx(s, u.x, u.y); const a = m.get(i); if (a) a.push(u); else m.set(i, [u]) }
  return m
}

export interface PathMap { dist: Float32Array; prev: Int32Array; stop: Uint8Array; /** Kolikátý tah od teď jednotka na pole dorazí (0 = letos). */ turns: Uint16Array }

/**
 * Mapa cest jednotky: pro každé pole nejlepší cesta ze současného místa. „Nejlepší“ znamená co nejdřívější tah
 * příchodu a při shodě co nejvíc zbylého pohybu – ne nejmenší součet bodů pohybu. Počítá se stejně, jako jednotka
 * opravdu chodí: letos jí zbývá `u.moves`, každý další tah začíná s plným pohybem, na pole smí vstoupit s jakýmkoli
 * zbytkem pohybu (zaplatí nejvýš to, co má) a nalodění či vylodění tah ukončí. Dvě drahá pole na konci tahů tak
 * vyjdou líp než pět levných, když ušetří tah.
 *
 * `dist` = body pohybu skutečně utracené cestou (pro pole dosažitelná letos tedy nejvýš `u.moves`), `turns` = kolikátý
 * tah od teď jednotka dorazí (0 = letos), `stop` = lze na poli zastavit.
 * `budget` = jen letošní tah s tímto pohybem. `fogFor` = hráč, podle jehož znalostí se plánuje (neznámé pole se bere
 * jako průchozí). `avoidOwn` = pole s vlastní jednotkou, na kterém nejde zastavit, se bere jako neprůchodné: objížďka
 * pro jednotku, které vlastní jednotky ucpaly cestu.
 */
export function pathMap(s: GameState, u: Unit, budget?: number, fogFor?: Player, avoidOwn = false): PathMap {
  const n = s.W * s.H
  const dist = new Float32Array(n).fill(Infinity)
  const prev = new Int32Array(n).fill(-1)
  const stop = new Uint8Array(n)
  const turns = new Uint16Array(n)
  const left = new Float32Array(n)
  const best = new Int32Array(n).fill(0x7fffffff)
  const occ = occupancy(s)
  const start = idx(s, u.x, u.y)
  const pl = s.players[u.owner], naval = isNaval(u), d = UNITS[u.type]
  // Plný pohyb na začátku tahu: na souši podle jednotky, pozemní jednotce na vodě podle umění plavby rodu.
  const onLand = d.move + promoCount(u, 'march') + warMove(s, u) + (d.mounted && pl.nation === 'tark' ? 1 : 0) + (naval && pl.nation === 'thal' ? 1 : 0) + (naval && pl.traditions.includes('sea') ? 1 : 0)
  const afloat = embarkSpeed(pl)
  const refill = (i: number): number => (!naval && isOpenWater(s, s.tiles[i]) ? afloat : onLand)
  const m0 = budget ?? u.moves
  const burrower = kin(pl, 'khar') && !naval
  // Přihrádky po půlbodech pohybu (cesty stojí 0,5): klíč roste s tahem a uvnitř tahu s utraceným pohybem.
  const K = Math.round(Math.max(onLand, afloat, m0) * 2) + 1
  const key = (t: number, l: number): number => t * K + (K - 1 - Math.round(l * 2))
  const buckets: number[][] = []
  dist[start] = 0; left[start] = m0; best[start] = key(0, m0)
  ;(buckets[best[start]] ??= []).push(start)
  for (let c = 0; c < buckets.length; c++) {
    const b = buckets[c]
    if (!b) continue
    for (let k = 0; k < b.length; k++) {
      const i = b[k]
      if (best[i] !== c) continue
      let t = turns[i], l = left[i]
      // Pohyb došel: s omezením na letošní tah se dál nejde, jinak začíná další tah.
      if (l <= 0) { if (budget !== undefined) continue; t++; l = refill(i) }
      const x = i % s.W, y = (i / s.W) | 0
      // Sousedé pole; jezevcům k nim přibývají města spojená chodbou.
      const steps: number[] = []
      for (let dir = 0; dir < 6; dir++) { const [nx, ny] = neighborXY(x, y, dir); if (inMap(s, nx, ny)) steps.push(idx(s, nx, ny)) }
      if (burrower) for (const to of tunnelsFrom(s, u, i)) steps.push(to)
      for (const ni of steps) {
        const nx = ni % s.W, ny = (ni / s.W) | 0
        let lvl: number
        if (fogFor && !fogFor.explored[ni]) lvl = 0
        else if (fogFor && !fogFor.visible[ni]) lvl = canEnterTile(s, u, s.tiles[ni]) && closedBorder(s, u, ni) < 0 && !s.cities.some(ct => ct.x === nx && ct.y === ny && ct.owner !== u.owner) ? 0 : 2
        else lvl = blockLevel(s, u, nx, ny, occ)
        if (lvl === 2 || (avoidOwn && lvl === 1) || iceBlocks(s, u, i, ni)) continue
        const spend = stepEndsTurn(s, u, i, ni) ? l : Math.min(l, moveCost(s, u, i, ni))
        const nk = key(t, l - spend)
        if (nk < best[ni]) {
          best[ni] = nk; turns[ni] = t; left[ni] = l - spend
          dist[ni] = dist[i] + spend; prev[ni] = i; stop[ni] = lvl === 0 ? 1 : 0
          ;(buckets[nk] ??= []).push(ni)
        }
      }
    }
  }
  return { dist, prev, stop, turns }
}

export function pathTo(s: GameState, pm: PathMap, tx: number, ty: number): [number, number][] | null {
  let i = idx(s, tx, ty)
  if (pm.dist[i] === Infinity) return null
  const out: [number, number][] = []
  while (pm.prev[i] !== -1) { out.push([i % s.W, (i / s.W) | 0]); i = pm.prev[i] }
  return out.reverse()
}

/** Pole, kam jednotka letos dojde a může tam zastavit. */
export function reachable(s: GameState, u: Unit): number[] {
  if (u.moves <= 0) return []
  const pm = pathMap(s, u, u.moves)
  const out: number[] = []
  for (let i = 0; i < pm.dist.length; i++) if (pm.dist[i] !== Infinity && pm.dist[i] > 0 && pm.stop[i]) out.push(i)
  // dist 0 je jen start; pole s cenou zaokrouhlenou na rozpočet jsou zahrnuta.
  return out
}

/** Cizí jednotky, které má jednotka `u` právě na dohled (do tří polí na viditelných polích; lišku v lese jen zblízka). */
export function strangersInSight(s: GameState, u: Unit): Unit[] {
  const p = s.players[u.owner]
  return s.units.filter(o => {
    if (o.owner === u.owner) return false
    const d = hexDist(o.x, o.y, u.x, u.y), i = idx(s, o.x, o.y)
    if (d > 3 || !p.visible[i]) return false
    return !(kin(s.players[o.owner], 'sylv') && s.tiles[i].forest && !isWinter(s) && d > 1)
  })
}

function clearOrders(u: Unit): void { delete u.thaw; u.fortified = false; delete u.fortWait; delete u.heal; u.sleep = false; u.work = null; u.workLeft = 0 }
/** Zruší cestu i frontu průjezdních bodů. */
export function stopUnit(u: Unit): void { u.goto = null; u.way = []; u.todo = null; u.roadTo = null; delete u.stuck; delete u.tradeTo }

/** Vojenská jednotka, která doprovází civilní jednotku `ward`. */
export function escortOf(s: GameState, ward: Unit): Unit | undefined {
  return s.units.find(o => o.escort === ward.id && o.owner === ward.owner)
}
/** Civilní jednotka, kterou `u` doprovází; zaniklou nebo zajatou vazbu rovnou zruší. */
export function wardOf(s: GameState, u: Unit): Unit | undefined {
  if (u.escort === undefined) return undefined
  const w = s.units.find(o => o.id === u.escort && o.owner === u.owner)
  if (!w) delete u.escort
  return w
}
/** Proč jednotka nemůže civilistu doprovázet, nebo null. */
export function escortBlock(s: GameState, u: Unit, ward: Unit | undefined): string | null {
  if (slotOf(u) !== 'mil' || isNaval(u)) return 'Doprovázet může jen pozemní bojová jednotka.'
  if (!ward || ward.owner !== u.owner || slotOf(ward) === 'mil') return 'Doprovázet lze jen vlastní civilní jednotku nebo stroj.'
  if (hexDist(u.x, u.y, ward.x, ward.y) > 1) return 'Jednotka musí stát u té, kterou má doprovázet.'
  return null
}
/** Doprovod dojde za svým chráněncem, kam až mu pohyb stačí. */
export function follow(s: GameState, u: Unit): void {
  const w = wardOf(s, u)
  if (!w) return
  u.goto = null; u.way = []
  if (u.x === w.x && u.y === w.y) return
  moveUnit(s, u, w.x, w.y)
  // Co nedošel letos, dožene příště podle toho, kde chráněnec zrovna bude.
  u.goto = null
}
/** Všechny doprovody hráče doženou své chráněnce. */
export function followAll(s: GameState, pid: number): void {
  for (const u of unitsOf(s, pid)) if (u.escort !== undefined) follow(s, u)
}

/** Kolikátý tah od teď jednotka dorazí na konec cesty (0 = ještě v tomto tahu). */
export function pathTurns(s: GameState, u: Unit, path: [number, number][]): number {
  let turns = 0, moves = u.moves
  let cur = idx(s, u.x, u.y)
  const pl = s.players[u.owner]
  const speed = (i: number) => (!isNaval(u) && isOpenWater(s, s.tiles[i]) ? embarkSpeed(pl) : UNITS[u.type].move + promoCount(u, 'march') + warMove(s, u) + (UNITS[u.type].mounted && pl.nation === 'tark' ? 1 : 0) + (isNaval(u) && pl.nation === 'thal' ? 1 : 0) + (isNaval(u) && pl.traditions.includes('sea') ? 1 : 0))
  for (const [x, y] of path) {
    const ni = idx(s, x, y)
    if (moves <= 0) { turns++; moves = speed(cur) }
    moves = stepEndsTurn(s, u, cur, ni) ? 0 : moves - Math.min(moves, moveCost(s, u, cur, ni))
    cur = ni
  }
  return turns
}

/** Kolik tahů jednotka počká, než vzdá cestu, kterou jí ucpaly vlastní jednotky. */
export const STUCK_TURNS = 3

/**
 * Jednotky hráče, které čekají na uvolnění cesty, to zkusí znovu (po cizím přesunu se mohla uvolnit).
 * `aging` = volá se jednou za tah: čekání se počítá, aby po STUCK_TURNS tazích skončilo.
 */
export function retryStuck(s: GameState, pid: number, aging = false): void {
  // Dokud se někdo pohne, může se uvolnit cesta dalšímu: opakovat, nejvýš tolikrát, kolik jednotek čeká.
  for (let pass = 0; pass < 8; pass++) {
    let moved = false
    for (const u of unitsOf(s, pid)) {
      if (!u.stuck || !u.goto || u.moves <= 0 || u.escort !== undefined) continue
      if (moveUnit(s, u, u.goto[0], u.goto[1])) moved = true
    }
    if (!moved) break
  }
  if (aging) for (const u of unitsOf(s, pid)) if (u.stuck && u.goto) u.stuck++
}

/** Posune jednotku směrem k cíli, kam až letos dojde. Vrací true, pokud se pohnula. */
export function moveUnit(s: GameState, u: Unit, tx: number, ty: number, detour = false): boolean {
  if (u.x === tx && u.y === ty) { u.goto = null; const m = nextWaypoint(s, u); if (!u.goto) doTodo(s, u); return m }
  const p = s.players[u.owner]
  // `detour` = druhý pokus téhož volání: cesta, která se vlastním jednotkám vyhne (viz níže). Když neexistuje,
  // nic se nemění a rozhodne první pokus.
  const pm = pathMap(s, u, undefined, p.human ? p : undefined, detour)
  const path = pathTo(s, pm, tx, ty)
  if (!path) { if (!detour) stopUnit(u); return false }
  const walked: [number, number][] = [[u.x, u.y]]
  let lastStop = 0
  let moves = u.moves
  const occ = occupancy(s)
  const costs: number[] = []
  for (let k = 0; k < path.length && moves > 0; k++) {
    const [nx, ny] = path[k]
    const lvl = blockLevel(s, u, nx, ny, occ)
    if (lvl === 2) break
    const last = walked[walked.length - 1]
    const c = stepEndsTurn(s, u, idx(s, last[0], last[1]), idx(s, nx, ny)) ? moves : Math.min(moves, moveCost(s, u, idx(s, last[0], last[1]), idx(s, nx, ny)))
    moves -= c
    walked.push([nx, ny]); costs.push(c)
    if (lvl === 0) lastStop = walked.length - 1
  }
  if (lastStop === 0) {
    if (detour) return false
    // Jednotka se letos nehne. Bez pohybu rozkaz prostě trvá.
    if (u.moves <= 0) { u.goto = [tx, ty]; return false }
    // Stojí-li v cestě jen vlastní jednotky (první krok je průchozí, jen na něm nejde zastavit), rozkaz trvá a jednotka
    // počká: ty druhé se nejspíš hnou. Zkusí to znovu, jakmile se něco pohne, a nejdéle tři tahy.
    // Počítač si ucpanou cestu řeší po svém (úkrok, prohození), u něj se rozkaz ruší hned jako dřív.
    if (!p.human) { stopUnit(u); return false }
    const waited = u.stuck ?? 0
    // Když už jednou čekala a cesta je ucpaná dál (typicky jednotkou, která sama došla do cíle a stojí), obejde je.
    if (walked.length > 1 && waited >= 1 && moveUnit(s, u, tx, ty, true)) return true
    if (walked.length > 1 && waited < STUCK_TURNS) { u.goto = [tx, ty]; u.stuck = waited || 1; return false }
    // Jinak (cesta opravdu neprůchodná, nebo čekání nepomohlo) se rozkaz ruší – a hráč se to dozví.
    const todo = u.todo
    stopUnit(u); delete u.stuck
    if (p.human) note(s, u.owner, todo ? 'Hrabáči se na místo práce nedostali, cesta je zablokovaná.' : `${UNITS[u.type].name}: cesta k cíli je zablokovaná, jednotka čeká na nový rozkaz.`, 'info', u.x, u.y)
    return false
  }
  delete u.stuck
  walked.length = lastStop + 1
  let spent = 0
  for (let k = 0; k < lastStop; k++) spent += costs[k]
  clearOrders(u)
  u.moves = Math.max(0, u.moves - spent)
  const [fx, fy] = walked[lastStop]
  u.x = fx; u.y = fy
  if (lastStop > 0) u.moved = true
  u.goto = fx === tx && fy === ty ? null : [tx, ty]
  emit({ e: 'move', unit: u.id, owner: u.owner, path: walked })
  arrive(s, u)
  updateVisibility(s, u.owner)
  if (!u.goto) nextWaypoint(s, u)
  if (!u.goto) doTodo(s, u)
  return true
}

/**
 * Proč si dvě jednotky nemohou prohodit místa, nebo null. Prohazují se jen vlastní sousední jednotky stejného druhu
 * (dvě bojové, dva stroje, nebo dvě civilní – různé druhy se na poli snesou a prohazovat nepotřebují), obě musí mít ještě
 * pohyb a každá musí smět na pole té druhé.
 */
export function swapBlock(s: GameState, u: Unit, o: Unit | undefined): string | null {
  if (!o || o.id === u.id || o.owner !== u.owner) return 'Prohodit se dá jen s vlastní jednotkou.'
  if (hexDist(u.x, u.y, o.x, o.y) !== 1) return 'Jednotky musí stát hned vedle sebe.'
  if (slotOf(u) !== slotOf(o)) return 'Tyto jednotky se na jedno pole vejdou, není co prohazovat.'
  if (u.moves <= 0 || o.moves <= 0) return 'Na prohození musí mít obě jednotky ještě pohyb.'
  if (!canEnterTile(s, u, s.tiles[idx(s, o.x, o.y)]) || !canEnterTile(s, o, s.tiles[idx(s, u.x, u.y)])) return 'Jedna z jednotek na pole té druhé nesmí.'
  if (closedBorder(s, u, idx(s, o.x, o.y)) >= 0 || closedBorder(s, o, idx(s, u.x, u.y)) >= 0) return 'Hranice jsou zavřené: na cizí území vojsko v míru nesmí.'
  return null
}

/**
 * Prohodí dvě sousední jednotky, aby se nemusely obcházet. Každá zaplatí běžnou cenu kroku na pole té druhé
 * (nalodění a vylodění stojí jako vždy celý zbytek pohybu). Vrací true, když k prohození došlo.
 */
export function swapUnits(s: GameState, u: Unit, o: Unit): boolean {
  if (swapBlock(s, u, o)) return false
  const a = idx(s, u.x, u.y), b = idx(s, o.x, o.y)
  const cost = (w: Unit, from: number, to: number) => (stepEndsTurn(s, w, from, to) ? w.moves : Math.min(w.moves, moveCost(s, w, from, to)))
  const cu = cost(u, a, b), co = cost(o, b, a)
  const at: [number, number] = [u.x, u.y], bt: [number, number] = [o.x, o.y]
  for (const w of [u, o]) { clearOrders(w); stopUnit(w); w.auto = false; w.moved = true }
  u.moves = Math.max(0, u.moves - cu); o.moves = Math.max(0, o.moves - co)
  u.x = bt[0]; u.y = bt[1]; o.x = at[0]; o.y = at[1]
  // Dvě události pohybu za sebou v opačném směru přehraje mapa naráz.
  emit({ e: 'move', unit: u.id, owner: u.owner, path: [at, bt] })
  emit({ e: 'move', unit: o.id, owner: o.owner, path: [bt, at] })
  arrive(s, u); arrive(s, o)
  updateVisibility(s, u.owner)
  return true
}

/** Hrabáči po příchodu na místo začnou s naplánovanou prací. */
function doTodo(s: GameState, u: Unit): void {
  if (u.tradeTo !== undefined && s.units.includes(u)) {
    // Krosnář došel k městu a založí obchodní cestu.
    const to = cityById(s, u.tradeTo)
    delete u.tradeTo
    const err = tradeBlock(s, u, to)
    if (err) noteAct(s, u.owner, `${UNITS[u.type].name} dorazil, ale obchodní stezku založit nejde. ${err}`, u.x, u.y, 1, 'bad')
    else establishRoute(s, u, to!)
    return
  }
  const job = u.todo
  if (!job || !s.units.includes(u)) return
  u.todo = null
  if (job === 'found') {
    // Stěhovaví došli na vybrané místo a usadí se.
    if (!foundCity(s, u)) noteAct(s, u.owner, 'Stěhovaví dorazili, ale město tu už založit nejde. Vyberte jim jiné místo.', u.x, u.y, 1, 'bad')
    return
  }
  if (!startWork(s, u, job)) note(s, u.owner, 'Hrabáči dorazili, ale naplánovanou práci už tu provést nejde.', 'info', u.x, u.y)
}

/** Po dosažení cíle pokračuje k dalšímu bodu fronty. */
function nextWaypoint(s: GameState, u: Unit): boolean {
  if (!u.way?.length || !s.units.includes(u)) return false
  const [nx, ny] = u.way.shift()!
  if (u.moves > 0) return moveUnit(s, u, nx, ny)
  u.goto = [nx, ny]
  return false
}

/** Důsledky vstupu na pole: zajetí civilistů, trosky, krysí brloh. */
function arrive(s: GameState, u: Unit): void {
  const t = s.tiles[idx(s, u.x, u.y)]
  // Veverka nikoho nezajímá a nic nepálí: jde jen po žaludech.
  if (!isCivilian(u) && !UNITS[u.type].thief) {
    for (const o of unitsAt(s, u.x, u.y)) {
      if (o.owner !== u.owner && isCivilian(o)) {
        // Krysák s brlohem hrabáče nezabije: odvleče je domů, kde brlohu přidávají výrobu (viz lairWork v ai.ts).
        const lair = u.owner === barbId(s) && u.home >= 0 && s.tiles[u.home].special === 'camp'
        if (o.type === 'worker' && (u.owner !== barbId(s) || lair)) {
          note(s, o.owner, lair ? 'Krysáci zajali vaše hrabáče a vlečou je do brlohu. Osvobodíte je, když na jejich pole vstoupíte vojskem.' : 'Vaši hrabáči byli zajati!', 'bad', o.x, o.y)
          note(s, u.owner, o.owner === barbId(s) ? 'Osvobodili jste hrabáče z krysího zajetí.' : 'Zajali jste nepřátelské hrabáče.', 'good', o.x, o.y)
          o.owner = u.owner; o.home = lair ? u.home : -1; clearOrders(o); stopUnit(o); o.auto = false; o.sea = false; o.moves = 0
        } else {
          note(s, o.owner, `${UNITS[o.type].name}: jednotka byla zničena nepřítelem.`, 'bad', o.x, o.y)
          killUnit(s, o)
        }
      }
    }
    if (t.special === 'camp' && u.owner !== barbId(s)) {
      t.special = null; delete t.make; delete t.made
      const pl = s.players[u.owner]
      pl.gold += 35
      for (const b of s.units) if (b.owner === barbId(s) && b.home === idx(s, u.x, u.y)) b.home = -1
      note(s, u.owner, `Krysí brloh vypálen! Kořist: 35 žaludů. Krysáci: „${ratVoice('burnt', s.turn + u.x + u.y)}“`, 'good', u.x, u.y)
      emit({ e: 'sound', id: 'camp' })
      s.mission.campsDestroyed++
      // Vedlejší úkol si plní každý hráč sám: počítají se jen brlohy, které vypálil on.
      pl.camps = (pl.camps ?? 0) + 1
      questCamp(s, u.owner, idx(s, u.x, u.y))
      if (pl.human) {
        if (pl.camps >= 2 && !pl.questCamps) {
          pl.questCamps = true
          pl.gold += 60
          note(s, pl.id, 'Vedlejší úkol splněn: kraj je bezpečnější. Odměna 60 žaludů.', 'good')
        }
      }
    }
  }
  if (t.special === 'hut' && u.owner !== barbId(s)) { t.special = null; hutGift(s, u) }
  if (t.special === 'ruins' && u.owner !== barbId(s)) {
    t.special = null
    s.mission.ruinsBy = u.owner
    const pl = s.players[u.owner]
    pl.gold += 50
    const tech = cheapestTech(pl)
    if (tech) grantTech(s, pl, tech)
    if (pl.human) { s.mission.questRuins = true; emit({ e: 'sound', id: 'quest' }) }
    note(s, pl.id, `V troskách lidské vsi jste našli žaludy (50) a staré svitky${tech ? ` – objevena technologie ${TECHS[tech].name}` : ''}.`, 'good', u.x, u.y)
    noteAll(s, `${NATIONS[pl.nation].name} vyplenili trosky lidské vsi dřív než vy.`, 'bad', u.x, u.y, { [pl.id]: null })
  }
}

/** Co poustevna dává; všechny dary mají být zhruba stejně cenné, aby o rané hře nerozhodovalo štěstí. */
export const HUT = { gold: 40, culture: 18, science: 0.3, food: 12, xp: 8, reveal: 5 }

/**
 * Dar kmenové vesnice prvnímu příchozímu: žaludy, kultura, pokrok ve výzkumu, zásoby pro nejbližší město,
 * zkušenost pro jednotku, nebo znalost okolí. Losuje se jen z darů, které mají pro příchozího smysl.
 */
function hutGift(s: GameState, u: Unit): void {
  const p = s.players[u.owner]
  const city = citiesOf(s, p.id).filter(c => hexDist(c.x, c.y, u.x, u.y) <= 10).sort((a, b) => hexDist(a.x, a.y, u.x, u.y) - hexDist(b.x, b.y, u.x, u.y))[0]
  const gifts: (() => string)[] = [
    () => { p.gold += HUT.gold; return `darovali vám ${HUT.gold} žaludů` },
    () => { p.culture += HUT.culture; return `naučili vás své písně a příběhy (+${HUT.culture} kultury)` },
    () => {
      for (const [x, y] of tilesWithin(s, u.x, u.y, HUT.reveal)) p.explored[idx(s, x, y)] = 1
      return 'popsali vám kraj široko daleko (odkryta mapa v okolí)'
    },
  ]
  if (p.research) gifts.push(() => {
    const n = Math.ceil(techCost(p, p.research!, s) * HUT.science)
    p.progress += n
    return `podělili se o své vědění (+${n} vědy na ${TECHS[p.research!].name})`
  })
  if (city) gifts.push(() => { city.food += HUT.food; return `poslali zásoby do města ${city.name} (+${HUT.food} jídla)` })
  if (!isCivilian(u)) gifts.push(() => { u.hp = 100; gainXp(s, u, HUT.xp); return `ošetřili a vycvičili vaši jednotku ${UNITS[u.type].name} (plné životy, +${HUT.xp} zkušeností)` })
  const what = gifts[Math.floor(rand(s) * gifts.length)]()
  if (p.human) emit({ e: 'sound', id: 'quest' })
  note(s, p.id, `Poustevníci vás přijali: ${what}.`, 'good', u.x, u.y)
  log(s, p.id, 'vesnice', () => `poustevna na ${u.x},${u.y}: ${what}`)
}

// ---------------------------------------------------------------- technologie

/** Cena technologie pro hráče: opakovatelná s každým dokončením zdraží. */
/** Kolikrát je národní jednotka silnější a dražší než ve věku svého objevu (běžné jednotky 1). */
export function uniqueScale(p: Player | undefined, type: UnitId): number {
  const d = UNITS[type]
  if (!p || !d.nation || d.nation !== p.nation) return 1
  const born = d.tech ? techEra(d.tech) : 0
  return 1 + UNIQUE_SCALE * Math.max(0, p.era - born)
}
/** Síla a střelba druhu jednotky v rukou daného rodu (národní jednotky sílí s věkem). */
export function unitStats(p: Player | undefined, type: UnitId): { str: number; ranged: number } {
  const d = UNITS[type], k = uniqueScale(p, type)
  return { str: Math.round(d.str * k * 10) / 10, ranged: Math.round((d.ranged ?? 0) * k * 10) / 10 }
}

// ---------------------------------------------------------------- zvířecí svět: čím druhy hrají jinak (viz ZVIRATA.md)

/** Je hráč ve zvířecím světě druhem, který odpovídá danému rodu? (Bobři = aur, jezevci = khar, vydry = thal, lišky = sylv, vlci = tark, křečci = zahi, medvědi = morv, sovy = lume.) */
export function kin(p: Player | undefined, nation: NationId): boolean { return TUNE.kin && !!p && p.nation === nation }
/** Čísla zvířecích pravidel na jednom místě, ať se dají ladit. */
export const KIN_RULES = {
  /** Bobři: záhon u řeky je hráz a dává tolik jídla navíc. */
  damFood: 2,
  /** Jezevci: jak daleko od sebe smějí být města spojená chodbou. */
  tunnel: 6,
  /** Lišky: bonus k útoku vedenému z lesa. */
  ambush: 0.3,
  /** Vlci: bonus za každou sousední vlastní bojovou jednotku a jeho strop; o kolik víc jídla potřebují města k růstu; sleva na Stěhovavé. */
  pack: 0.15, packMax: 0.45, wolfGrowth: 1.25, wolfSettler: 0.75,
  /** Křečci: úrok z pokladny a jeho strop, sleva na nákup, oslabení jednotek. */
  interest: 0.03, interestMax: 15, hoardBuy: 0.8, hoardWeak: 0.9,
  /** Medvědi: cena a síla jednotek; zimní spánek – jak často, o kolik líp se pak brání města a jaký díl výroby jim zbude. */
  bearCost: 1.5, bearStr: 1.4, sleepEvery: 20, sleepDefense: 1.5, sleepProd: 0.75,
  /** Zimní spánek: 1 = civilní jednotky (hrabáči, stěhovaví, krosnáři) nespí a pracují dál; jaký díl jídla spící sídla snědí. Změřeno 13. 12. 2026 (NAPADY.md): se spícími civilisty a poloviční výrobou medvědi nevyhrávali. */
  sleepCivil: 1, sleepEat: 1,
  /** Sovy: oslabení v boji zblízka a rozhled navíc. */
  owlMelee: 0.9, owlSight: 1,
  /** Sovy loví hlodavce: o tolik jsou silnější proti krysákům a veverkám (útok i obrana). */
  owlVermin: 0.5,
  /** Vydry: násobek ceny nákupu a přezbrojení za žaludy; žaludy navíc z obdělávaného pobřežního pole. */
  otterBuy: 0.85,
  otterCoast: 1,
}
/** Spí právě medvědi zimním spánkem? Spí celou zimu (od 20. tahu prvních pět tahů každé dvacítky). */
export function bearsAsleep(s: GameState): boolean { return seasonAt(s.turn) === 'winter' }
/** Spí rod zimním spánkem? Medvědí vojsko se v zimě nehne z místa a neútočí (bránit se smí), každý tah se doléčí naplno; sídla vyrábějí o čtvrtinu méně. Civilní jednotky nespí. */
export function asleep(s: GameState, pid: number): boolean { return kin(s.players[pid], 'morv') && bearsAsleep(s) }
/** Spí tahle jednotka? Civilní jednotky medvědů můžou podle `KIN_RULES.sleepCivil` zůstat vzhůru. */
export function unitAsleep(s: GameState, u: Unit): boolean { return asleep(s, u.owner) && !(KIN_RULES.sleepCivil > 0 && isCivilian(u)) }
export const SLEEP_ATTACK = 'Medvědi spí zimním spánkem: útočit začnou až na jaře, bránit se ale můžou.'
export const SLEEP_MOVE = 'Medvědí vojsko spí zimním spánkem: do jara se nehne z místa. Každý tah se doléčí naplno a bránit se můžou.'

// ---------------------------------------------------------------- zvířecí svět: roční období

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export const SEASON_NAMES: Record<Season, string> = { spring: 'Jaro', summer: 'Léto', autumn: 'Podzim', winter: 'Zima' }
/**
 * Rok má dvacet tahů, každé období pět: zima (medvědi ji celou prospí), jaro, léto, podzim. Hra začíná na jaře, první zima přijde
 * ve 20. tahu. Čísla pravidel jsou tady pohromadě, ať se dají ladit.
 */
export const SEASON = {
  /** Délka zimy, jara a léta v tazích; podzim je zbytek roku. Medvědi prospí celou zimu. */
  winter: 5, spring: 5, summer: 5,
  /** Zima: o kolik méně jídla dá pole (záhon); léčení mimo vlastní území se zastaví, řeky a pobřeží zamrznou. */
  winterFarm: 1,
  /** Podzim: sklizeň – o kolik víc jídla dá pole. */
  harvest: 1,
  /** Jaro: rozvodněné řeky – o kolik bodů pohybu je brod dražší. */
  flood: 1,
  /** Vlci: zimní smečka – o kolik jsou v zimě silnější. */
  wolfWinter: 0.1,
  /** Zima: kolik zdraví ztratí za tah jednotka mimo vlastní území a mimo sídlo (mráz; 0 = vypnuto). Nezabije, nechá 10. */
  frostbite: 0,
  /** Lišky: jakou část bonusu za útok z lesa si nechají v zimě (stopy ve sněhu je prozradí; 1 = celý). */
  foxWinter: 1,
  /** Jezevci: 1 = zásoby v norách, záhony v zimě neztrácejí jídlo. */
  badgerStore: 0,
  /** Sníh: o kolik méně jídla dá v zimě úrodná země (2 a víc jídla) mimo les a záhony; od 20. 12. 2026 zapnuto, měření v NAPADY.md. Led na vodě (vydry loví dál) zůstává vypnutý. 0 = vypnuto. */
  winterSnow: 1, winterSea: 0,
}
/** Roční období v daném tahu (bez ohledu na svět). */
export function seasonAt(turn: number): Season {
  const k = turn % KIN_RULES.sleepEvery
  if (k < SEASON.winter) return turn >= KIN_RULES.sleepEvery ? 'winter' : 'spring'
  return k < SEASON.winter + SEASON.spring ? 'spring' : k < SEASON.winter + SEASON.spring + SEASON.summer ? 'summer' : 'autumn'
}
/** Roční období, které právě platí; v lidském světě (a při vypnutých obdobích) žádné. */
export function seasonOf(s: GameState): Season | null { return TUNE.seasons ? seasonAt(s.turn) : null }
/** Kolik tahů zbývá do konce období (včetně tohoto) a které přijde po něm. */
export function seasonLeft(s: GameState): { left: number; next: Season } {
  const now = seasonAt(s.turn)
  let n = 1
  while (seasonAt(s.turn + n) === now) n++
  return { left: n, next: seasonAt(s.turn + n) }
}
/** Kolikátý rok hry běží (od 1). */
export function yearOf(s: GameState): number { return Math.floor(s.turn / KIN_RULES.sleepEvery) + 1 }
/** Je zima? Řeky jsou zamrzlé (přejdou se suchou nohou a útok přes ně není těžší) a ve sněhu jsou vidět stopy lišek. */
export function isWinter(s: GameState): boolean { return seasonOf(s) === 'winter' }
/**
 * Zima na vodě: pobřeží je led. Plavidlo v ledu stojí a do ledu nevpluje; pozemní jednotka po ledu chodí, ale z ledu
 * ani ze souše se na volnou vodu (oceán) nenalodí. Kdo už na volné vodě pluje, smí plout dál a vystoupit na led či břeh.
 */
export function iceBlocks(s: GameState, u: Unit, from: number, to: number): boolean {
  if (!isWinter(s)) return false
  const a = s.tiles[from], b = s.tiles[to]
  if (isNaval(u)) return isIce(s, a) || isIce(s, b)
  return isOpenWater(s, b) && !isOpenWater(s, a)
}
/** Co období přináší, pro zprávy a nápovědu. */
export const SEASON_TEXT: Record<Season, string> = {
  spring: 'Řeky jsou rozvodněné: brod stojí o\u00a0bod pohybu víc.',
  summer: `Čas tažení: nic nebrání pohybu ani úrodě. Slunečnice dozrály: každé jejich pole dává +${SUNFLOWER.summerFood} jídlo.`,
  autumn: `Sklizeň: každé pole dává +${SEASON.harvest} jídlo. Ze slunečnic se lisuje olej: místo jídla dávají +${SUNFLOWER.autumnProd} výrobu a\u00a0+${SUNFLOWER.harvestGold} ${acornWord(SUNFLOWER.harvestGold)}.`,
  winter: `Záhony dávají −${SEASON.winterFarm} jídlo${SEASON.winterSnow ? ` a\u00a0úrodná země mimo les a\u00a0záhony leží pod sněhem (−${SEASON.winterSnow} jídlo)` : ''}, řeky zamrzly (přejdete je bez zdržení a\u00a0neztěžují útok), pobřežní voda je led: jednotky po něm přejdou pěšky, plavidla v\u00a0něm stojí. Jednotky se léčí jen na vlastním území. Slunečnicová pole do léta nic nedávají.`,
}
/**
 * Jak druh prožívá rok: co pro něj které období znamená (pro encyklopedii a nápovědu). Jen to, co z pravidel opravdu
 * plyne – zvláštní pravidlo druhu, nebo jak se ho týká pravidlo obecné.
 */
export function kinSeasons(nation: NationId): Record<Season, string> | null {
  const wolf = Math.round(SEASON.wolfWinter * 100), amb = Math.round(KIN_RULES.ambush * 100)
  const all: Partial<Record<NationId, Record<Season, string>>> = {
    aur: {
      spring: 'Led povolil a bobři zase plavou bez voru. Rozvodněný brod je zdrží jako každého.',
      summer: 'Nic je neomezuje: plavou podél břehů a hráze dávají plný užitek.',
      autumn: `Sklizeň se sčítá s hrází: záhon u řeky dá +${KIN_RULES.damFood} jídlo za hráz a k tomu +${SEASON.harvest} za sklizeň.`,
      winter: 'Hráze drží vodu: záhony u řeky o jídlo nepřijdou, ostatní ano. Pobřeží je led: přejdou ho pěšky jako všichni.',
    },
    khar: {
      spring: 'Chodby vedou pod řekami, takže přesun mezi sídly velká voda nezdrží. Na povrchu se brodí jako každý.',
      summer: 'Nic zvláštního: čas tažení přes kopce.',
      autumn: `Sklizeň jako u ostatních: každý záhon +${SEASON.harvest} jídlo.`,
      winter: `Zvláštní pravidlo nemají: záhony dají o ${SEASON.winterFarm} jídlo méně, louky jsou pod sněhem a mimo vlastní území se neléčí. Chodbou se ale raněná jednotka vrátí mezi sídly za jediný tah.`,
    },
    thal: {
      spring: 'Voda je zase volná: plavou bez voru a vstup do vody je nezdrží. Rozvodněný brod přes řeku je zdrží jako každého.',
      summer: 'Nic je neomezuje: po vodě se dostanou tam, kam jiní potřebují vor.',
      autumn: 'Sklizeň jako u ostatních. Plavidla ať do zimy doplují, kam mají: v ledu uvíznou až do jara.',
      winter: 'Pobřeží je led: jejich výhoda na vodě do jara neplatí, protože po něm přejde každý, a plavidla v ledu stojí.',
    },
    sylv: {
      spring: 'Sníh roztál a stopy s ním: v lese je soupeř zase nevidí, dokud s nimi nesousedí.',
      summer: `Čas záloh: v lese jsou skryté a útok z lesa má +${amb} % síly.`,
      autumn: 'Záloha platí dál; sklizeň jako u ostatních.',
      winter: `Stopy ve sněhu: v lese jsou vidět i z dálky. Útok z lesa má dál +${amb} % síly.`,
    },
    tark: {
      spring: 'Zimní síla pomine. Rozvodněné řeky zdrží i rychlou smečku: brod stojí o bod pohybu víc.',
      summer: 'Nic zvláštního: smečka má volné pláně.',
      autumn: 'Sklizeň jako u ostatních – a poslední tahy na přípravu zimního tažení.',
      winter: `Zimní smečka: +${wolf} % síly navíc k výhodě smečky. Řeky jsou zamrzlé, takže útok přes ně není slabší.`,
    },
    zahi: {
      spring: 'Nic zvláštního: rozvodněný brod je zdrží jako každého.',
      summer: 'Nic zvláštního; úrok z pokladny běží v každém období stejně.',
      autumn: `Sklizeň plní spižírny: každý záhon +${SEASON.harvest} jídlo.`,
      winter: 'Zásoby: jejich záhony o jídlo nepřijdou, sníh na loukách ale platí i pro ně. Mimo vlastní území se ale neléčí jako každý.',
    },
    morv: {
      spring: 'Probouzejí se: jednotky se zase hýbou, sídla vyrábějí naplno a vojsko je po spánku doléčené.',
      summer: 'Nic zvláštního: čas stavět a táhnout.',
      autumn: 'Poslední tahy před spánkem: kde jednotky zastihne zima, tam ji prospí. Vojsko rozestavte včas; hrabáči a\u00a0stěhovaví pracují i\u00a0v\u00a0zimě, výroba klesne o\u00a0čtvrtinu.',
      winter: 'Zimní spánek po celou zimu: bojové jednotky se nehnou z\u00a0místa a\u00a0neútočí, jen se brání, a\u00a0každý tah se doléčí naplno, ať stojí kdekoli. Hrabáči, stěhovaví a\u00a0krosnáři nespí. Sídla vyrábějí o\u00a0čtvrtinu méně a\u00a0brání se o\u00a0polovinu lépe.',
    },
    lume: {
      spring: 'Rozvodněné řeky je nezdrží: přeletí je.',
      summer: 'Nic je neomezuje: létají přes řeky i nad pobřežní vodou.',
      autumn: 'Sklizeň jako u ostatních. Kdo je za vodou, ať se do zimy vrátí.',
      winter: 'Nad volnou vodu nevzlétnou; po zamrzlém pobřeží přejdou jako všichni. Řeky přelétají dál.',
    },
  }
  return all[nation] ?? null
}
/** Čím se zima či jiné období týká právě tohoto druhu. */
export function seasonKinText(p: Player | undefined, sn: Season): string {
  if (sn === 'spring') return kin(p, 'lume') ? 'Sovy rozvodněné řeky přeletí bez zdržení.' : kin(p, 'khar') ? 'Jezevčí chodby vedou pod řekami: přesun mezi sídly velká voda nezdrží.' : ''
  if (sn !== 'winter') return ''
  if (kin(p, 'morv')) return 'Medvědi spí: bojové jednotky se nehnou a\u00a0neútočí, jen se brání, a\u00a0každý tah se doléčí naplno; civilní jednotky pracují dál; sídla vyrábějí o\u00a0čtvrtinu méně a\u00a0brání se o\u00a0polovinu lépe.'
  if (kin(p, 'zahi')) return 'Křečci mají zásoby: jejich pole o\u00a0jídlo nepřijdou.'
  if (kin(p, 'tark')) return `Zimní smečka: vlci jsou o\u00a0${Math.round(SEASON.wolfWinter * 100)}\u00a0% silnější.`
  if (kin(p, 'sylv')) return 'Stopy ve sněhu: lišky v\u00a0lese jsou vidět i\u00a0z\u00a0dálky.'
  if (kin(p, 'aur')) return 'Hráze drží vodu: bobří pole u\u00a0řeky o\u00a0jídlo nepřijdou.'
  if (kin(p, 'thal')) return 'Vydry v\u00a0zimě neplavou: po ledu chodí jako všichni.'
  if (kin(p, 'lume')) return 'Sovy v\u00a0zimě nad volnou vodu nelétají.'
  if (kin(p, 'khar')) return 'Jezevci se chodbou vrátí mezi sídly za jediný tah.'
  return ''
}
/** Po posunu tahu: lidští hráči se dozvědí, že se změnilo roční období. */
export function seasonNote(s: GameState): void {
  const sn = seasonOf(s)
  if (!sn || s.over || seasonAt(s.turn - 1) === sn) return
  for (const h of humans(s)) {
    const own = seasonKinText(h, sn)
    note(s, h.id, `${sn === 'winter' ? 'Přišla zima' : sn === 'spring' ? 'Přišlo jaro' : sn === 'summer' ? 'Přišlo léto' : 'Přišel podzim'}. ${SEASON_TEXT[sn]}${own ? ` ${own}` : ''}`, sn === 'winter' ? 'bad' : 'info')
  }
  // Tání: kdo stál na ledu, je teď na vodě. Počítač smí takovou jednotku dovést po vodě ke břehu.
  if (sn === 'spring' && s.turn >= KIN_RULES.sleepEvery) {
    const wet = s.units.filter(u => !isNaval(u) && isWater(s.tiles[idx(s, u.x, u.y)]))
    for (const h of humans(s)) {
      const n = wet.filter(u => u.owner === h.id).length
      if (n) note(s, h.id, `Led roztál: ${n === 1 ? 'jednotka, která na něm stála, je teď na voru' : `jednotky, které na něm stály (${n}), jsou teď na vorech`}. Na vodě se skoro neubrání – dostaňte ${n === 1 ? 'ji' : 'je'} ke břehu.`, 'bad')
    }
  }
  // Mapa se přemaluje do barev nového období.
  emit({ e: 'season', season: sn })
}
/** Plave či létá jednotka přes vodu bez nalodění? (Vydry a bobři plavou, sovy létají.) */
function crossesWater(s: GameState, u: Unit): boolean { const p = s.players[u.owner]; return kin(p, 'thal') || kin(p, 'lume') || kin(p, 'aur') }
/** Smí druh na tomto poli založit město? Bobři jen u řeky či vody, jezevci jen na pahorkatině nebo hned u ní. Vrací důvod, proč ne. */
export function kinSiteBlock(s: GameState, pid: number, x: number, y: number): string | null {
  const p = s.players[pid]
  // První sídlo smí stát kdekoli: start si druh nevybírá.
  if (!s.cities.some(c => c.founder === pid)) return null
  const near = (f: (t: Tile) => boolean) => f(s.tiles[idx(s, x, y)]) || neighbors(s, x, y).some(n => f(s.tiles[idx(s, n[0], n[1])]))
  if (kin(p, 'aur') && !s.tiles[idx(s, x, y)].river && !neighbors(s, x, y).some(n => isWater(s.tiles[idx(s, n[0], n[1])]))) return 'Bobři zakládají sídla jen u řeky nebo u vody.'
  if (kin(p, 'khar') && !near(t => t.t === 'hills' || t.t === 'mountain')) return 'Jezevci zakládají sídla jen na pahorkatině nebo hned u ní.'
  return null
}

/** O jaký díl heuréka rodu zlevňuje technologii. */
export function eurekaShare(p: Player): number { return p.nation === EUREKA_BONUS.nation ? EUREKA_BONUS.share : EUREKA_SHARE }

/** Má rod splněný úkol heuréky dané technologie? */
export function eurekaMet(s: GameState, p: Player, t: TechId): boolean {
  const cities = citiesOf(s, p.id)
  const tiles = (f: (x: Tile) => boolean) => { let n = 0; for (const x of s.tiles) if (x.owner === p.id && f(x)) n++; return n }
  const built = (b: BuildingId) => cities.filter(c => c.buildings.includes(b)).length
  const units = (f: (u: Unit) => boolean) => unitsOf(s, p.id).filter(f).length
  switch (t) {
    case 'agriculture': return tiles(x => x.res === 'wheat') >= 1
    case 'husbandry': return tiles(x => x.res === 'horses' || x.res === 'deer') >= 1
    case 'mining': return tiles(x => x.t === 'hills') >= 3
    case 'archery': return (p.kills ?? 0) >= 1
    case 'sailing': return cities.some(c => isCoastal(s, c.x, c.y))
    case 'pottery': return tiles(x => x.imp === 'farm' && !x.ruin) >= 1
    case 'wheel': return cities.length >= 2
    case 'bronze': return (p.camps ?? 0) >= 1
    case 'masonry': return tiles(x => x.imp === 'mine' && !x.ruin) >= 1
    case 'forestry': return tiles(x => !!x.forest) >= 4
    case 'writing': return p.met.some(m => m !== barbId(s))
    case 'fishing': return tiles(x => x.res === 'fish') >= 1
    case 'mysticism': return built('monument') >= 1
    case 'riding': return tiles(x => x.imp === 'pasture' && !x.ruin) >= 1
    case 'iron': return tiles(x => x.imp === 'mine' && !x.ruin) >= 2
    case 'tactics': return units(u => u.promos.length > 0) >= 1
    case 'construction': return cities.some(c => c.pop >= 6)
    case 'currency': return p.gold >= 100
    case 'navigation': return built('harbor') >= 1
    case 'philosophy': return p.traditions.length >= 3
    case 'commerce': return built('market') >= 1
    case 'armory': return built('barracks') >= 1
    case 'math': return built('library') >= 2
    case 'irrigation': return tiles(x => x.imp === 'farm' && !x.ruin) >= 3
    case 'law': return cities.length >= 4
    case 'shipbuilding': return units(u => !!UNITS[u.type].naval) >= 2
    case 'education': return built('academy') >= 1
    case 'steel': return tiles(x => x.res === 'iron' && x.imp === 'mine' && !x.ruin) >= 1
    case 'engineering': return built('aqueduct') >= 1
    case 'guilds': return tiles(x => x.imp === 'village' && !x.ruin) >= 3
    case 'architecture': return built('temple') >= 2
    case 'astronomy': return built('university') >= 1
    case 'chivalry': return units(u => !!UNITS[u.type].mounted) >= 2
    case 'siegecraft': return units(u => !!UNITS[u.type].siege && !UNITS[u.type].engine) >= 2
    case 'banking': return p.gold >= 300
    case 'calendar': return built('observatory') >= 1
    default: return false
  }
}

/** Projde heuréky rodu: nově splněné úkoly zlevní své technologie (i už rozpracovanou). Volá se každý tah. */
export function checkEurekas(s: GameState, p: Player): void {
  if (!p.alive || p.id === barbId(s)) return
  for (const t of TECH_IDS) {
    if (!EUREKA[t] || p.techs.includes(t) || p.eureka?.includes(t) || !eurekaMet(s, p, t)) continue
    ;(p.eureka ??= []).push(t)
    log(s, p.id, 'výzkum', () => `heuréka: ${TECHS[t].name}`)
    note(s, p.id, `Heuréka! ${TECHS[t].name} je o ${Math.round(eurekaShare(p) * 100)} % levnější (${EUREKA[t]!.replace(/\.$/, '')}).`, 'good')
  }
}

/** Tempo hry podle zvolené délky: 1 = běžných 200 tahů. */
export function gamePace(s: GameState): number { return s.maxTurns / BASE_TURNS }
export function techCost(p: Player, t: TechId, s?: GameState): number {
  const base = Math.round((TECHS[t].cost + (TECHS[t].repeat ? REPEAT_STEP * (p.empire ?? 0) : 0)) * (p.eureka?.includes(t) ? 1 - eurekaShare(p) : 1))
  // Volitelné pravidlo (TUNE.techEra, ve hře zatím vypnuté): technologie z věku, kam svět ještě nedošel, je dražší, ze staršího věku levnější.
  if (!s) return base
  // Délka hry mění tempo výzkumu: v delší hře stojí technologie úměrně víc, v kratší méně, aby strom vyšel na celou partii.
  let paced = Math.max(1, Math.round(base * gamePace(s)))
  // Paměť kořenů: co už znají aspoň dva jiné rody, stojí méně.
  if (hasMarvel(s, p.id, 'roots') && s.players.filter(q => q.id !== p.id && q.id !== barbId(s) && q.alive && q.techs.includes(t)).length >= MARVEL.rootsKnown) paced = Math.max(1, Math.round(paced * (1 - MARVEL.roots)))
  if (!TUNE.techEra) return paced
  const alive = s.players.filter(q => q.alive && q.id !== barbId(s))
  const world = Math.floor(alive.reduce((x, q) => x + q.era, 0) / Math.max(1, alive.length))
  const era = techEra(t)
  return Math.round(paced * (era > world ? 1 + TUNE.techEra : era < world ? 1 - TUNE.techEra : 1))
}

export function availableTechs(p: Player): TechId[] {
  return TECH_IDS.filter(t => !p.techs.includes(t) && TECHS[t].req.every(r => p.techs.includes(r)))
}

function cheapestTech(p: Player): TechId | null {
  const a = availableTechs(p).sort((x, y) => TECHS[x].cost - TECHS[y].cost)
  if (p.research && a.includes(p.research)) return p.research
  return a[0] ?? null
}

export function grantTech(s: GameState, p: Player, t: TechId): void {
  if (p.techs.includes(t)) return
  log(s, p.id, 'výzkum', () => `${TECHS[t].name} (technologií ${p.techs.length + 1})`)
  if (TECHS[t].repeat) {
    // Opakovatelná technologie se mezi objevené nepočítá; jen zvedá úroveň a zůstává v nabídce.
    p.empire = (p.empire ?? 0) + 1
    if (p.research === t) { p.research = null; p.progress = 0 }
    nextResearch(p)
    if (p.human) emit({ e: 'sound', id: 'tech' })
    return
  }
  p.techs.push(t)
  if (p.research === t) { p.research = null; p.progress = 0 }
  p.techQueue = p.techQueue.filter(q => q !== t)
  nextResearch(p)
  questTech(s, p.id, t)
  if (p.human) emit({ e: 'sound', id: 'tech' })
  if (p.id === barbId(s)) return
  if (p.human) {
    // Která vojska teď půjde přezbrojit.
    // Nově viditelné suroviny (křemen po objevu bronzu).
    for (const r of Object.keys(RESOURCES) as ResourceId[]) {
      if (RESOURCES[r].tech !== t) continue
      const mine: number[] = []
      for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].res === r && s.tiles[i].owner === p.id) mine.push(i)
      note(s, p.id, `Na mapě se objevila ložiska: ${RESOURCES[r].name.toLowerCase()}. ${mine.length ? `Na vašem území: ${mine.length} – postavte na nich lom.` : 'Na vašem území žádné není; hledejte je v okolí, založte u nich město, nebo surovinu kupte v Diplomacii.'}`, 'good', mine.length ? mine[0] % s.W : undefined, mine.length ? (mine[0] / s.W) | 0 : undefined)
    }
    const up = new Set<string>()
    for (const u of unitsOf(s, p.id)) { const to = upgradeTarget(s, u); if (to && UNITS[to].tech === t) up.add(`${UNITS[u.type].name} → ${UNITS[to].name}`) }
    if (up.size) note(s, p.id, `Nová výzbroj: ${[...up].join(', ')}. Jednotku vyberte na vlastním území a zvolte Přezbrojit (klávesa U).`, 'good')
  }
  const e = eraOf(p)
  if (e <= p.era) return
  p.era = e
  const first = s.eraFirst[e] === undefined
  if (first) { s.eraFirst[e] = p.id; p.goldenUntil = s.turn + GOLDEN_TURNS }
  const gold = 30 * e, cult = 15 * e
  p.gold += gold; p.culture += cult
  const name = ERAS[e].name
  if (p.human) {
    emit({ e: 'sound', id: 'quest' })
    s.popups.push({ pid: p.id, title: `Nový věk: ${name}`, text: `Váš rod vstoupil do nového věku. Milník přináší ${gold} žaludů a ${cult} bodů kultury.${first ? ` Jste v něm první ze všech rodů – nastává zlatý věk: po ${GOLDEN_TURNS} tahů dává každé vaše město +1 výrobu, +1 žalud a +1 kulturu.` : ` Jiný rod vás ale předběhl, zlatý věk připadl jemu.`}` })
    note(s, p.id, `Nový věk: ${name}.${first ? ' Zlatý věk!' : ''}`, 'good')
  }
  noteAll(s, `${NATIONS[p.nation].name} vstoupili do nového věku: ${name}${first ? ' (jako první – mají zlatý věk)' : ''}.`, 'info', undefined, undefined, { [p.id]: null }, h => h.met.includes(p.id))
}

/** Když se nic nezkoumá, vezme první dostupnou technologii z fronty. */
function nextResearch(p: Player): void {
  if (p.research) return
  const avail = availableTechs(p)
  const i = p.techQueue.findIndex(q => avail.includes(q))
  if (i >= 0) p.research = p.techQueue.splice(i, 1)[0]
  // Zbývá-li jen opakovatelná technologie, není z čeho vybírat: zkoumá se dál sama.
  else if (avail.length === 1 && TECHS[avail[0]].repeat) p.research = avail[0]
}

/** Technologie, které je třeba objevit před `t` (včetně ní), v pořadí, v jakém to jde. */
export function techPath(p: Player, t: TechId): TechId[] {
  const out: TechId[] = []
  const visit = (id: TechId) => {
    if (p.techs.includes(id) || out.includes(id)) return
    for (const r of TECHS[id].req.slice().sort((a, b) => TECHS[a].cost - TECHS[b].cost)) visit(r)
    out.push(id)
  }
  visit(t)
  return out
}

/** Naplánuje výzkum až k technologii `t`: nahradí dosavadní plán, nebo (append) se zařadí za něj. */
export function planResearch(p: Player, t: TechId, append = false): boolean {
  if (p.techs.includes(t)) return false
  const path = techPath(p, t)
  if (append && p.research) {
    for (const id of path) if (id !== p.research && !p.techQueue.includes(id)) p.techQueue.push(id)
  } else {
    // Rozpracovaný výzkum neztrácí body: přejde se na první krok nové cesty.
    p.research = null
    p.techQueue = path
  }
  nextResearch(p)
  return true
}

export function eraOf(p: Player): number { return ERAS.filter(e => p.techs.length >= e.techs).length - 1 }

/** Může si rod vybrat další tradici? */
export function traditionReady(p: Player): boolean {
  return p.traditions.length < TRADITION_IDS.length && p.culture >= traditionCost(p.traditions.length)
}

/** Tradice, které jsou právě na řadě: v každé větvi ta nejvyšší dosud nepřijatá. */
export function openTraditions(p: Player): TraditionId[] {
  return BRANCH_IDS.map(b => branchOf(b).find(t => !p.traditions.includes(t))).filter((t): t is TraditionId => !!t)
}

/** Má rod celou větev? */
export const branchDone = (p: Player, b: BranchId): boolean => branchOf(b).every(t => p.traditions.includes(t))

/** Která tradice se rodu právě hodí nejvíc (volba soupeřů i tip pro hráče): ve válce a výbojným bojové, jinak hospodářské. */
export function traditionAdvice(p: Player, mode?: 'peace' | 'war'): TraditionId | null {
  // Hráč dostává obě rady zvlášť (`mode`); počítač volí podle své povahy.
  const martial = mode ? mode === 'war' : (PERSONAS[p.personality as PersonaId]?.martial ?? false) || (p.human && p.war.length > 0)
  const pref: TraditionId[] = martial
    ? ['militia', 'warrior', 'stores', 'settlers', 'raiders', 'builders', 'craft', 'campaign', 'trade', 'scribes', 'merchants', 'feasts', 'chroniclers', 'sea', 'stargazers', 'fishers']
    : ['stores', 'settlers', 'scribes', 'builders', 'craft', 'feasts', 'trade', 'chroniclers', 'merchants', 'stargazers', 'militia', 'sea', 'fishers', 'warrior', 'raiders', 'campaign']
  // Přijmout jde jen tradice, která je ve své větvi na řadě.
  const open = openTraditions(p)
  const own = mode ? undefined : PERSONAS[p.personality as PersonaId]?.traditions
  return (own ? [...own, ...pref] : pref).find(x => open.includes(x)) ?? null
}

/** Domobrana: město dostane zdarma pěší posádku – kopiníka, zná-li rod Bodce, jinak válečníka (či jejich národní obdobu). */
function militiaGarrison(s: GameState, c: City): void {
  const p = s.players[c.owner]
  const spot = spawnSpot(s, c, 'mil')
  if (!spot) return
  const u = makeUnit(s, c.owner, unitFor(p.nation, hasTech(p, 'bronze') ? 'spearman' : 'warrior'), spot[0], spot[1])
  u.moves = 0
  emit({ e: 'spawn', unit: u.id, x: u.x, y: u.y })
}

export function adoptTradition(s: GameState, p: Player, id: TraditionId): boolean {
  if (!traditionReady(p) || !openTraditions(p).includes(id)) return false
  p.culture -= traditionCost(p.traditions.length)
  p.traditions.push(id)
  log(s, p.id, 'tradice', () => `${TRADITIONS[id].name} (${p.traditions.length}.)`)
  if (id === 'militia') for (const c of citiesOf(s, p.id)) militiaGarrison(s, c)
  // Dokončená větev spustí zlatý věk (běžící se prodlouží).
  const b = TRADITIONS[id].branch
  if (branchDone(p, b)) {
    p.goldenUntil = Math.max(p.goldenUntil, s.turn) + GOLDEN_TURNS
    note(s, p.id, `Větev ${BRANCHES[b].name} je úplná! Začíná zlatý věk na ${GOLDEN_TURNS} tahů.`, 'good')
  }
  return true
}

// ---------------------------------------------------------------- města

/** Životy obránců města. Palisády jsou zvláštní vrstva navíc (viz `wallMax`). */
export function cityMaxHp(_c: City): number { return TUNE.cityHp }
/** Body palisád za stavbu Palisády a za Bašty. */
export const WALL_HP = 100
/** Jaký díl běžné škody berou stojící palisády: od pěchoty, od střelců a od dobývacích strojů. S jednotkou Kláda u města má pěchota plnou. */
export const WALL_MELEE = 0.2
export const WALL_RANGED = 0.5
export const WALL_SIEGE = 1
/** Kolikrát stojící palisády a trnitý val násobí obranu města. */
export const WALL_DEFENSE = 1.4
export const BASTION_DEFENSE = 1.25
/** Kolik životů obránců zůstane městu po dobytí (díl plného stavu). */
export const CAPTURE_HP = 0.25
export function wallMax(c: City): number { return (c.buildings.includes('walls') ? WALL_HP : 0) + (c.buildings.includes('bastion') ? WALL_HP : 0) }
/** Obránci a palisády dohromady: kolik městu zbývá a kolik má v plném stavu. */
export function cityTotal(c: City): number { return c.hp + cityWalls(c) }
export function cityFull(c: City): number { return cityMaxHp(c) + wallMax(c) }
/** Kolik bodů palisád městu právě zbývá. */
export function cityWalls(c: City): number { return Math.max(0, wallMax(c) - (c.wallDmg ?? 0)) }
/** Díl škody, kterou hradbám způsobí daný útok. */
export function wallFactor(ranged: boolean, siege: boolean, ram: boolean): number {
  return ranged ? (siege ? WALL_SIEGE : WALL_RANGED) : ram ? 1 : WALL_MELEE
}
/**
 * Rozdělí škodu `raw` mezi palisády a obránce: dokud palisády stojí, berou ránu ony (zmenšenou podle útočníka);
 * co palisády nepoberou, projde na obránce. Kdo palisády přelézá (`overWalls`), bije rovnou do obránců.
 */
export function cityHit(c: City, raw: number, factor: number, overWalls = false): { wall: number; hp: number } {
  const w = cityWalls(c)
  if (w <= 0 || overWalls) return { wall: 0, hp: raw }
  const wd = Math.round(raw * factor)
  if (wd <= w) return { wall: wd, hp: 0 }
  return { wall: w, hp: Math.round(raw * (wd - w) / Math.max(1, wd)) }
}

function avgTechs(s: GameState): number {
  const ps = s.players.filter(p => p.id !== barbId(s) && p.alive)
  return ps.length ? ps.reduce((n, p) => n + p.techs.length, 0) / ps.length : 0
}

/**
 * Obrana města. `overWalls`: útočník palisády přelézá (z jednotky Posed), takže mu palisády a trnitý val obranu nezvyšují.
 */
export function cityStrength(s: GameState, c: City, overWalls = false): number {
  return cityDefense(s, c, overWalls).total
}

/** Jedna položka rozpisu obrany města: násobek (`mul`), nebo přičtená síla (`add`). */
export interface DefensePart { label: string; mul?: number; add?: number }
/**
 * Obrana města rozepsaná po položkách, jak ji vidí hráč: základ z obyvatel a technologií, násobky (palisády, trnitý val,
 * Domobrana, rod) a přičtená posádka. `cityStrength` z ní bere součet, takže rozpis a boj nemohou nesouhlasit.
 */
export function cityDefense(s: GameState, c: City, overWalls = false): { base: number; pop: number; tech: number; parts: DefensePart[]; total: number; garrison: Unit | null } {
  // Svobodný kmen drží krok s dobou: počítá se mu průměrná vyspělost rodů.
  const techs = c.state || c.throne ? avgTechs(s) : s.players[c.owner].techs.length
  const pop = c.pop * 0.9, tech = techs * 0.15
  const base = 7 + pop + tech
  const parts: DefensePart[] = []
  // Palisády a trnitý val násobí obranu, jen dokud aspoň zčásti stojí.
  if (cityWalls(c) > 0 && !overWalls) {
    if (c.buildings.includes('walls')) parts.push({ label: buildingName('walls', s.players[c.owner].nation), mul: WALL_DEFENSE })
    if (c.buildings.includes('bastion')) parts.push({ label: buildingName('bastion', s.players[c.owner].nation), mul: BASTION_DEFENSE })
  }
  const p = s.players[c.owner]
  if (p.traditions.includes('militia')) parts.push({ label: TRADITIONS.militia.name, mul: 1 + WAR_TRADITION.cityDefense })
  if (p.nation === 'morv') parts.push({ label: NATIONS.morv.name, mul: 1.25 })
  if (hasMarvel(s, c.owner, 'belfry')) parts.push({ label: BUILDINGS.belfry.name, mul: 1 + MARVEL.belfry })
  if (kin(p, 'morv') && bearsAsleep(s)) parts.push({ label: 'zimní spánek', mul: KIN_RULES.sleepDefense })
  // Posádka: bojová jednotka ve městě přidá díl své síly (stroje ani civilisté ne).
  const g = s.units.find(u => u.x === c.x && u.y === c.y && u.owner === c.owner && slotOf(u) === 'mil') ?? null
  if (g) parts.push({ label: `posádka: ${UNITS[g.type].name}`, add: UNITS[g.type].str * GARRISON_SHARE })
  // Svobodný kmen hájí posádka z bývalého brlohu.
  const guard = guardStrength(c)
  if (guard) parts.push({ label: 'stráž svobodného kmene', add: guard })
  let total = base
  for (const q of parts) if (q.mul) total *= q.mul
  for (const q of parts) if (q.add) total += q.add
  return { base, pop, tech, parts, total, garrison: g }
}
/** Jaký díl své síly přidá městu posádka. */
export const GARRISON_SHARE = 0.3

export function canFoundCity(s: GameState, u: Unit): string | null {
  if (u.type !== 'settler') return 'Město zakládají jen stěhovaví.'
  return foundBlock(s, u.owner, u.x, u.y)
}

/** Proč hráč `pid` na poli město založit nemůže, nebo null. */
export function foundBlock(s: GameState, pid: number, x: number, y: number): string | null {
  const t = s.tiles[idx(s, x, y)]
  if (!TERRAIN[t.t].passable) return 'Zde město stát nemůže.'
  if (t.owner !== -1 && t.owner !== pid) return 'Toto území patří jinému rodu.'
  if (t.special) return 'Zde město stát nemůže.'
  for (const c of s.cities) if (hexDist(c.x, c.y, x, y) < CITY_GAP) return `Příliš blízko jiného města (nejméně ${CITY_GAP - 1} pole mezi městy).`
  return kinSiteBlock(s, pid, x, y)
}

export function foundCity(s: GameState, u: Unit): City | null {
  if (canFoundCity(s, u)) return null
  const p = s.players[u.owner]
  const names = NATIONS[p.nation].cities
  const name = names[p.cityNames % names.length] + (p.cityNames >= names.length ? ' II' : '')
  p.cityNames++
  const first = !s.cities.some(c => c.founder === u.owner)
  const c: City = {
    id: s.nextId++, owner: u.owner, founder: u.owner, name, x: u.x, y: u.y, pop: p.traditions.includes('settlers') ? 2 : 1, food: 0, prod: 0, culture: 0, radius: 1, grown: 0,
    build: null, queue: [], buildings: [], hp: 200, capital: first, seat: first ? u.owner : -1, worked: [],
  }
  const t = s.tiles[idx(s, u.x, u.y)]
  t.forest = false; t.imp = null; t.owner = u.owner; t.city = c.id
  s.cities.push(c)
  log(s, u.owner, 'město', () => `založeno ${c.name} na ${c.x},${c.y} (měst ${citiesOf(s, u.owner).length})`)
  s.units.splice(s.units.indexOf(u), 1)
  claimTiles(s, c)
  assignWorkers(s, c)
  settleTension(s, c)
  updateVisibility(s, c.owner)
  emit({ e: 'found', city: c.id, x: c.x, y: c.y })
  if (p.traditions.includes('militia')) militiaGarrison(s, c)
  if (p.human) {
    note(s, p.id, `Založili jste město ${c.name}.`, 'good', c.x, c.y)
    if (!p.questCities && citiesOf(s, p.id).length >= 3) {
      p.questCities = true
      p.gold += 60
      note(s, p.id, 'Vedlejší úkol splněn: tři města pod vaší vládou. Odměna 60 žaludů.', 'good')
      emit({ e: 'sound', id: 'quest' })
    }
  }
  noteAll(s, `${NATIONS[p.nation].name} založili město ${c.name}.`, 'info', c.x, c.y, { [p.id]: null }, h => !!h.visible[idx(s, c.x, c.y)])
  return c
}

/** Cena položky ve výrobě; s hráčem `p` včetně slevy jeho rodu (Morvané stavějí budovy o 15 % levněji). */
/** Jaký díl ceny stojí oprava stavby poškozené při dobytí města a s jakou pravděpodobností se stavba poškodí. */
export const REPAIR_COST = 0.35
export const CAPTURE_RUIN = 0.5
/** Je stavba ve městě poškozená (stojí, ale nefunguje, dokud se neopraví)? */
export function isRuined(c: City | undefined, it: BuildItem): boolean { return !!c && it.kind === 'building' && !!c.ruined?.includes(it.id) }

/** Cena položky; s městem `c` počítá i s tím, že poškozená stavba se jen opravuje. */
export function itemCost(it: BuildItem, p?: Player, c?: City): number {
  // Projekt se nikdy nedokončí: běží, dokud ho hráč nevymění.
  if (it.kind === 'project') return Infinity
  if (it.kind === 'unit') {
    const d = UNITS[it.id]
    let k = uniqueScale(p, it.id)
    if (p?.traditions.includes('warrior') && !d.civilian) k *= 1 - WAR_TRADITION.unitDiscount
    if (kin(p, 'morv') && !d.civilian) k *= KIN_RULES.bearCost
    if (kin(p, 'tark') && it.id === 'settler') k *= KIN_RULES.wolfSettler
    const nb = p && c ? NATION_BUILDING[p.nation] : undefined
    if (nb?.mountedDiscount && d.mounted && c!.buildings.includes(nb.base)) k *= 1 - nb.mountedDiscount
    return Math.round(d.cost * k)
  }
  const cost = BUILDINGS[it.id].cost
  const full = p?.nation === 'morv' && it.id !== 'wonder' ? Math.round(cost * 0.85) : cost
  return isRuined(c, it) ? Math.ceil(full * REPAIR_COST) : full
}
export function itemName(it: BuildItem, nation?: NationId): string { return it.kind === 'unit' ? UNITS[it.id].name : it.kind === 'project' ? PROJECTS[it.id].name : buildingName(it.id, nation) }
/** Kolik žaludů nebo kultury za tah městu dává projekt, který právě běží (jinak 0). */
export function projectYield(c: City, prod: number): { gold: number; culture: number } {
  const pr = c.build?.kind === 'project' ? PROJECTS[c.build.id] : null
  const n = pr ? Math.floor(prod * pr.rate) : 0
  return { gold: pr?.gives === 'gold' ? n : 0, culture: pr?.gives === 'culture' ? n : 0 }
}

/**
 * Může město jednotku stavět? `held` = položka už ve výrobě či frontě je, takže si surovinu drží sama
 * (ptáme se, jestli smí pokračovat); jinak jde o novou položku a surovina na ni musí být volná.
 */
/** Bere dokončená jednotka sídlu obyvatele? Stěhovaví vždy, ostatní podle TUNE.unitPop. */
export const takesPop = (id: UnitId): boolean => id === 'settler' || TUNE.unitPop === 1 || (TUNE.unitPop === 2 && !UNITS[id].civilian)

export function canBuildUnit(s: GameState, c: City, id: UnitId, held = false, anyPop = false): boolean {
  const d = UNITS[id]
  const p = s.players[c.owner]
  if (d.nation && d.nation !== p.nation) return false
  // Běžná jednotka, kterou rod nahrazuje unikátní, není dostupná.
  if (unitFor(p.nation, id) !== id) return false
  if (d.tech && !hasTech(p, d.tech)) return false
  if (d.needs && resourceFree(s, c.owner, d.needs) < (held ? 0 : 1)) return false
  if (!anyPop && takesPop(id) && c.pop < 2) return false
  // Krosnář jen tehdy, když pro jeho cestu zbývá místo.
  if (id === 'trader' && routeFree(s, c.owner) < 1) return false
  if (d.naval && !isCoastal(s, c.x, c.y)) return false
  return true
}

export function canBuildBuilding(s: GameState, c: City, id: BuildingId): boolean {
  const d = BUILDINGS[id]
  const p = s.players[c.owner]
  if (c.buildings.includes(id)) return false
  // Poškozenou stavbu opraví i ten, kdo by ji sám postavit neuměl.
  if (d.tech && !hasTech(p, d.tech) && !c.ruined?.includes(id)) return false
  if ((id === 'harbor' || id === 'shipyard') && !isCoastal(s, c.x, c.y)) return false
  if (id === 'mill' && !freshWater(s, c)) return false
  // Přestavba (trnitý val, stoka, vysoká síň…) jen v sídle, kde stojí nižší stavba řady.
  if (d.upgrades && !c.buildings.includes(d.upgrades)) return false
  // Velký sněm se nestaví (stojí jen v Dubové tvrzi); cílem výzkumu je Projekt Starý dub.
  if (id === 'wonder') return false
  if ((id === 'oak' || id === 'sling') && oakBuildBlock(s, c, id)) return false
  if (isMarvel(id) && marvelBlock(s, c, id)) return false
  return true
}

/** Smí město projekt spustit? Projekty odemyká výzkum (obchodování Měna, slavnosti Mystika). */
export function canRunProject(s: GameState, c: City, id: ProjectId): boolean { return hasTech(s.players[c.owner], PROJECTS[id].tech) }

export function availableBuilds(s: GameState, c: City): BuildItem[] {
  const out: BuildItem[] = []
  for (const id of UNIT_IDS) if (canBuildUnit(s, c, id)) out.push({ kind: 'unit', id })
  for (const id of BUILDING_IDS) if (canBuildBuilding(s, c, id)) out.push({ kind: 'building', id })
  for (const id of Object.keys(PROJECTS) as ProjectId[]) if (canRunProject(s, c, id)) out.push({ kind: 'project', id })
  return out
}

/** Proč jednotku zatím nelze stavět (pro nápovědu v UI), nebo null. */
export function unitBlockReason(s: GameState, c: City, id: UnitId): string | null {
  const d = UNITS[id]
  const p = s.players[c.owner]
  if (d.tech && !hasTech(p, d.tech)) return `Vyžaduje technologii ${TECHS[d.tech].name}`
  if (d.needs && !hasResource(s, c.owner, d.needs)) return `Vyžaduje surovinu ${RESOURCES[d.needs].name} (s vylepšením ve vašem území)`
  if (d.needs && resourceFree(s, c.owner, d.needs) <= 0) return `Zdroje suroviny ${RESOURCES[d.needs].name.toLowerCase()} jsou vytížené (${resourceUsed(s, c.owner, d.needs)} / ${resourceCap(s, c.owner, d.needs)} jednotek včetně rozestavěných a zařazených ve frontě). Každý zdroj uživí ${UNITS_PER_SOURCE} jednotky – získejte další ložisko`
  if (takesPop(id) && c.pop < 2) return 'Město musí mít alespoň 2 obyvatele'
  if (id === 'trader' && routeFree(s, c.owner) < 1) return `Všechny obchodní stezky jsou obsazené (${routeSlots(s, c.owner)}); další přidá stavba ${BUILDINGS[TRADE.slotBuilding].name}`
  if (d.naval && !isCoastal(s, c.x, c.y)) return 'Plavidla lze stavět jen v pobřežním městě'
  return null
}

export function setBuild(_s: GameState, c: City, it: BuildItem | null): void {
  c.build = it
}

export const sameItem = (a: BuildItem | null, b: BuildItem | null): boolean => !!a && !!b && a.kind === b.kind && a.id === b.id
export const QUEUE_MAX = 8

function stillValid(s: GameState, c: City, it: BuildItem, held = false): boolean {
  if (it.kind === 'project') return canRunProject(s, c, it.id)
  if (it.kind === 'building' && isMarvel(it.id)) {
    // Div: položka bez pole si vybere nejlepší místo; pole musí pořád vyhovovat.
    if (!canBuildBuilding(s, c, it.id)) return false
    const own = [c.build, ...c.queue].includes(it)
    if (it.tile === undefined) { const spot = marvelSpot(s, c, it.id); if (spot === undefined) return false; it.tile = spot }
    return marvelSiteOk(s, c, it.id, it.tile, own)
  }
  return it.kind === 'unit' ? canBuildUnit(s, c, it.id, held, true) : canBuildBuilding(s, c, it.id)
}

/** Zařadí položku do výroby: na konec fronty, nebo (front) hned na řadu. Vrací důvod odmítnutí, nebo null. */
export function enqueue(s: GameState, c: City, it: BuildItem, front = false): string | null {
  if (!stillValid(s, c, it)) return 'Tuto položku teď město stavět nemůže.'
  if (it.kind === 'building' && (sameItem(c.build, it) || c.queue.some(q => sameItem(q, it)))) return 'Tato budova už ve frontě je.'
  // Projekt (obchodování, slavnosti) nikdy neskončí, proto ve výrobě smí být jen jeden a vždy až za vším ostatním:
  // běží, když město nemá co stavět, a po dokončení čehokoli dalšího se k němu město samo vrátí.
  const project = (q: BuildItem | null) => q?.kind === 'project'
  if (project(it)) {
    c.queue = c.queue.filter(q => !project(q))
    if (!c.build || project(c.build)) { c.build = it; return null }
    if (front) { c.queue.unshift(c.build); c.build = it } else c.queue.push(it)
    return null
  }
  if (!c.build) { c.build = it; return null }
  if (project(c.build)) {
    // Skutečná stavba projekt vystřídá; projekt počká na konci fronty.
    const waiting = c.build
    c.build = it
    c.queue = c.queue.filter(q => !project(q))
    c.queue.push(waiting)
    return null
  }
  if (c.queue.length >= QUEUE_MAX) return 'Fronta výroby je plná.'
  if (front) { c.queue.unshift(c.build); c.build = it }
  else if (project(c.queue[c.queue.length - 1])) c.queue.splice(c.queue.length - 1, 0, it)
  else c.queue.push(it)
  return null
}

/** Odebere položku z fronty; i = −1 znamená právě stavěnou. */
export function dequeue(s: GameState, c: City, i: number): void {
  if (i < 0) c.build = nextQueued(s, c)
  else c.queue.splice(i, 1)
}

/** Položka fronty se začne stavět hned, dosavadní výroba se zařadí za ni. */
export function promote(_s: GameState, c: City, i: number): void {
  const [it] = c.queue.splice(i, 1)
  if (!it) return
  if (c.build) c.queue.unshift(c.build)
  c.build = it
}

function nextQueued(s: GameState, c: City): BuildItem | null {
  while (c.queue.length) {
    const it = c.queue.shift()!
    if (stillValid(s, c, it)) return it
  }
  return null
}

export function buyCost(s: GameState, c: City): number {
  if (!c.build || c.build.kind === 'project') return 0
  const left = Math.max(0, itemCost(c.build, s.players[c.owner], c) - c.prod)
  const m = (s.players[c.owner].nation === 'thal' ? KIN_RULES.otterBuy : 1) * (kin(s.players[c.owner], 'zahi') ? KIN_RULES.hoardBuy : 1)
  return Math.ceil(left * 2.6 * m)
}

export function canBuy(s: GameState, c: City): boolean {
  if (!c.build) return false
  if (c.build.kind === 'building' && c.build.id === 'wonder') return false
  const cost = buyCost(s, c)
  return cost > 0 && s.players[c.owner].gold >= cost
}

export function buy(s: GameState, c: City): boolean {
  if (!canBuy(s, c)) return false
  s.players[c.owner].gold -= buyCost(s, c)
  c.prod = itemCost(c.build!, s.players[c.owner], c)
  completeBuild(s, c)
  return true
}

/** Cena okamžité koupě libovolné položky: rozestavěné se odečte hotová výroba, ostatní se platí celé. */
export function buyItemCost(s: GameState, c: City, it: BuildItem): number {
  if (sameItem(c.build, it)) return buyCost(s, c)
  const m = s.players[c.owner].nation === 'thal' ? KIN_RULES.otterBuy : 1
  return Math.ceil(itemCost(it, s.players[c.owner], c) * 2.6 * m)
}

/** Proč položku nejde hned koupit, nebo null. */
export function buyItemBlock(s: GameState, c: City, it: BuildItem): string | null {
  if (it.kind === 'project') return 'Projekt se nekupuje, běží průběžně.'
  if (it.kind === 'building' && it.id === 'oak') return 'Projekt Starý dub koupit nelze.'
  if (it.kind === 'building' && isMarvel(it.id)) return 'Div hvozdu koupit nelze, musí se postavit.'
  if (!stillValid(s, c, it)) return 'Tuto položku teď město stavět nemůže.'
  if (it.kind === 'unit') {
    if (takesPop(it.id) && c.pop < 2) return 'Město musí mít alespoň 2 obyvatele.'
    if (!spawnSpot(s, c, unitSlot(it.id), !!UNITS[it.id].naval)) return 'Jednotku není kam postavit: ve městě i okolo už stojí jiné.'
  }
  const cost = buyItemCost(s, c, it)
  if (cost <= 0) return 'Položka je už zaplacená výrobou.'
  if (s.players[c.owner].gold < cost) return `Chybí žaludy: stojí ${cost}, máte ${s.players[c.owner].gold}.`
  return null
}

/** Koupí položku hned, i když se nestaví. Rozestavěná výroba a fronta zůstanou, jak byly. */
export function buyItem(s: GameState, c: City, it: BuildItem): boolean {
  if (buyItemBlock(s, c, it)) return false
  if (sameItem(c.build, it)) return buy(s, c)
  const cost = buyItemCost(s, c, it)
  const keep = { build: c.build, prod: c.prod, queue: c.queue.slice() }
  c.build = it
  c.prod = itemCost(it, s.players[c.owner], c)
  const ok = completeBuild(s, c)
  c.build = keep.build; c.prod = keep.prod; c.queue = keep.queue
  if (!ok) return false
  s.players[c.owner].gold -= cost
  // Koupená budova už ve frontě čekat nemusí.
  if (it.kind === 'building') c.queue = c.queue.filter(q => !sameItem(q, it))
  return true
}

/** Najde pole pro novou jednotku: město, jinak nejbližší volné okolí. */
const unitSlot = (id: UnitId): Slot => (UNITS[id].civilian ? 'civ' : UNITS[id].engine ? 'eng' : 'mil')
function spawnSpot(s: GameState, c: City, slot: Slot, naval = false): [number, number] | null {
  const free = (x: number, y: number) => {
    const t = s.tiles[idx(s, x, y)]
    if (naval ? t.t !== 'coast' : !TERRAIN[t.t].passable) return false
    if (x !== c.x || y !== c.y) { if (cityAt(s, x, y)) return false }
    return !unitsAt(s, x, y).some(o => o.owner !== c.owner || slotOf(o) === slot)
  }
  if (free(c.x, c.y)) return [c.x, c.y]
  for (let r = 1; r <= 2; r++) for (const [x, y] of tilesWithin(s, c.x, c.y, r)) if (free(x, y)) return [x, y]
  return null
}

export function makeUnit(s: GameState, owner: number, type: UnitId, x: number, y: number, vet = false): Unit {
  const u: Unit = {
    id: s.nextId++, owner, type, x, y, hp: 100, moves: UNITS[type].move, fortified: false, attacked: false, skip: false, sleep: false,
    vet, work: null, workLeft: 0, goto: null, way: [], auto: false, home: -1, todo: null, roadTo: null, xp: 0, promos: [], sea: false,
  }
  s.units.push(u)
  return u
}

function completeBuild(s: GameState, c: City): boolean {
  const it = c.build
  if (!it || it.kind === 'project') return false
  if (it.kind === 'unit') {
    const civ = !!UNITS[it.id].civilian
    const spot = spawnSpot(s, c, unitSlot(it.id), !!UNITS[it.id].naval)
    if (!spot) return false // není kam jednotku postavit, počkáme
    if (takesPop(it.id)) {
      if (c.pop < 2) return false
      shrink(s, c, 1, 'settler'); assignWorkers(s, c)
    }
    const u = makeUnit(s, c.owner, it.id, spot[0], spot[1], c.buildings.includes('barracks') && !civ)
    u.moves = 0
    if (it.id === 'trader') u.origin = c.id
    // Thalasské plavidla vyplouvají se zkušenou posádkou.
    if (UNITS[it.id].naval && s.players[c.owner].nation === 'thal') gainXp(s, u, 10)
    if (!civ && s.players[c.owner].traditions.includes('warrior')) u.xp += 5
    if (!civ && c.buildings.includes('armory')) u.xp += 10
    if (!civ && hasMarvel(s, c.owner, 'mound')) u.xp += MARVEL.xp
    { const nb = NATION_BUILDING[s.players[c.owner].nation]; if (!civ && nb?.xp && c.buildings.includes(nb.base)) u.xp += nb.xp }
    emit({ e: 'spawn', unit: u.id, x: u.x, y: u.y })
    note(s, c.owner, `${c.name}: dokončena jednotka ${UNITS[it.id].name}.`, 'info', c.x, c.y)
    c.prod -= UNITS[it.id].cost
    // Pokračuje fronta; počítač si bez fronty vybere znovu (jinak by levnou jednotku stavěl pořád dokola).
    c.build = nextQueued(s, c)
  } else {
    if (it.id === 'oak' || it.id === 'sling') {
      // Strom a prak nejsou stavby v sídle: vyrostou na poli jeho území.
      if (!oakBuilt(s, c, it.id)) return false
      c.prod = Math.max(0, c.prod - itemCost(it, s.players[c.owner], c))
      c.build = nextQueued(s, c)
      return true
    }
    if (isMarvel(it.id)) {
      // Div nestojí v sídle, ale na svém poli; když o pole sídlo mezitím přišlo, stavba počká.
      if (it.tile === undefined || !marvelSiteOk(s, c, it.id, it.tile, true)) { c.build = nextQueued(s, c); return false }
      c.prod = Math.max(0, c.prod - itemCost(it, s.players[c.owner], c))
      c.build = null
      marvelDone(s, c, it.id, it.tile)
      c.build = nextQueued(s, c)
      assignWorkers(s, c)
      return true
    }
    const fixed = isRuined(c, it)
    c.prod -= itemCost(it, s.players[c.owner], c)
    if (fixed) c.ruined = c.ruined!.filter(b => b !== it.id)
    c.buildings.push(it.id)
    c.build = nextQueued(s, c)
    note(s, c.owner, `${c.name}: ${fixed ? 'opravena' : 'dokončena'} stavba ${buildingName(it.id, s.players[c.owner].nation)}.`, 'good', c.x, c.y)
    questBuilding(s, c.owner, it.id)
    if (it.id === 'wonder') {
      s.mission.wonderBy = c.owner
      s.mission.wonderSince = s.turn
      // O sněmu se dozví celý svět: kdo jeho stavitele dosud neznal, teď ho zná (a může mu vyhlásit válku).
      for (const o of s.players) if (o.id !== c.owner && o.id !== barbId(s) && o.alive) meet(s, c.owner, o.id)
      noteAll(s, `${NATIONS[s.players[c.owner].nation].name} dostavěli Velký sněm ve městě ${c.name}! Udrží-li město ${WONDER_TURNS} tahů, zvítězí. Kdo město dobude, získá sněm pro sebe.`, 'war', c.x, c.y, { [c.owner]: `Velký sněm stojí! Udržte ${c.name} ${WONDER_TURNS} tahů a zvítězíte. Soupeři se ho pokusí dobýt.` })
      // Ostatním lidským hráčům to nestačí napsat mezi zprávy: dostanou okno.
      for (const o of s.players) if (o.human && o.alive && o.id !== c.owner) s.popups.push({ pid: o.id, title: 'Velký sněm stojí', text: '', wonder: { by: c.owner } })
      for (const o of s.cities) {
        o.queue = o.queue.filter(q => !(q.kind === 'building' && q.id === 'wonder'))
        if (o.build?.kind === 'building' && o.build.id === 'wonder') o.build = nextQueued(s, o)
      }
      emit({ e: 'sound', id: 'wonder' })
    }
  }
  c.prod = Math.max(0, c.prod)
  return true
}

function processCity(s: GameState, c: City): void {
  const p = s.players[c.owner]
  assignWorkers(s, c)
  const y = cityYields(s, c)
  // Jídlo a růst.
  c.food += y.foodNet
  swanBite(s, c)
  const need = growthNeed(s, c)
  if (c.food >= need && c.pop >= popCap(s, c)) {
    // Město narazilo na strop: zásoby zůstanou plné a čeká se na strouhu či stoku.
    c.food = need
    // Připomíná se jednou za pět tahů, dokud stavba chybí.
    if (p.human) noteAct(s, c.owner, `${c.name} dál neporoste: s ${c.pop} obyvateli potřebuje stavbu ${buildingName(c.buildings.includes('aqueduct') ? 'sewer' : 'aqueduct', p.nation)}.`, c.x, c.y, 5)
  } else if (c.food >= need) {
    c.pop += 1
    c.food = c.buildings.includes('aqueduct') ? Math.floor(need * 0.4) : 0
    assignWorkers(s, c)
    if (c.pop % 3 === 0) note(s, c.owner, `${c.name} roste – už má ${c.pop} obyvatel.`, 'info', c.x, c.y)
  } else if (c.food < 0 && isWinter(s) && c.buildings.includes('pantry')) {
    // Zimní spíž: přes zimu město vyjí zásoby, ale nikdo neodejde.
    c.food = 0
  } else if (c.food < 0) {
    if (c.pop > 1) { shrink(s, c, 1, 'hunger'); noteAct(s, c.owner, `${c.name} hladoví: ubyl obyvatel, zbývá jich ${c.pop}. Obsaďte pole s\u00a0jídlem nebo postavte sýpku.`, c.x, c.y, 1, 'bad'); assignWorkers(s, c) }
    c.food = 0
  }
  // Kultura a hranice.
  c.culture += y.culture
  growBorders(s, c)
  // Výroba.
  if (c.build) {
    // Položka mohla mezitím přestat být dostupná (div dokončil někdo jiný).
    if (!stillValid(s, c, c.build, true)) {
      // Hráč se dozví, že výroba skončila a proč (třeba vypleněný lom nebo konec obchodu se surovinou).
      const it = c.build
      if (s.players[c.owner].human && it.kind === 'unit') {
        const d = UNITS[it.id]
        noteAct(s, c.owner, `${c.name}: výroba jednotky ${d.name} se zastavila${d.needs ? ` – chybí ${RESOURCES[d.needs].name.toLowerCase()}` : ''}. Rozpracovaná výroba přejde na další položku.`, c.x, c.y, 1, 'bad')
      }
      c.build = nextQueued(s, c)
    }
  }
  if (c.build?.kind === 'project') {
    // Projekt výrobu nestřádá: mění ji průběžně na žaludy nebo kulturu (započítáno ve výnosech města, viz cityYields).
  } else if (c.build) {
    // Loděnice staví plavidla o polovinu rychleji.
    const ship = c.build.kind === 'unit' && UNITS[c.build.id].naval && c.buildings.includes('shipyard')
    c.prod += ship ? Math.round(y.prod * 1.5) : y.prod
    if (c.prod >= itemCost(c.build, p, c)) completeBuild(s, c)
  } else {
    // Bez zadání se výroba mění na žaludy.
    p.gold += Math.floor(y.prod / 2)
  }
  // Opravy a střelba z palisád.
  if (!besieged(s, c)) {
    c.hp = Math.min(cityMaxHp(c), c.hp + TUNE.cityHeal)
    if (c.wallDmg) c.wallDmg = Math.max(0, c.wallDmg - TUNE.cityHeal)
  }
  // Kdo si cíl nevybral sám, za toho město vystřelí na konci tahu.
  if (!c.fired) cityShoot(s, c)
  delete c.fired
}

/** Je hráč `pid` nepřítelem města? Svobodný kmen má za nepřátele jen ty, kdo na něj zaútočili. */
export function cityFoe(s: GameState, c: City, pid: number): boolean {
  return c.state ? pid !== c.owner && stateHostile(s, c, pid) : atWar(s, c.owner, pid)
}

/** Nepřátelské vojenské jednotky v dostřelu palisád (2 pole). Stroj krytý pěchotou na stejném poli cílem není. */
export function cityTargets(s: GameState, c: City): Unit[] {
  // Na labuť palisády nestřílejí: neútočí, jen žere. Vyhnat ji musí jednotka.
  return s.units.filter(u => !isCivilian(u) && !UNITS[u.type].swan && !engineCovered(s, u) && cityFoe(s, c, u.owner) && hexDist(c.x, c.y, u.x, u.y) <= 2)
}

/** Výstřel z palisád: na zvolený cíl, jinak na nejslabší jednotku v dostřelu. Vrací true, pokud město vystřelilo. */
export function cityShoot(s: GameState, c: City, pick?: Unit): boolean {
  const all = cityTargets(s, c)
  let target: Unit | null = pick && all.includes(pick) ? pick : null
  if (!target) for (const u of all) if (!target || u.hp < target.hp) target = u
  if (!target) return false
  const a = cityStrength(s, c) * 0.62
  const d = unitStrength(s, target, { defending: true }) * ramCover(s, target, c)
  // Ani dobývací stroj nepadne jedinou salvou z palisád.
  const dmg = Math.min(45, damage(s, a, d))
  target.hp -= dmg
  emit({ e: 'cityShot', from: [c.x, c.y], to: [target.x, target.y], dmg, target: target.id, hp: Math.max(0, target.hp) })
  if (target.hp <= 0) {
    note(s, target.owner, `${UNITS[target.type].name} padl pod palisádami města ${c.name}.`, 'bad', target.x, target.y)
    note(s, c.owner, `${c.name} zničilo nepřátelskou jednotku (${UNITS[target.type].name}).`, 'good', target.x, target.y)
    killUnit(s, target)
  }
  return true
}

// ---------------------------------------------------------------- hrabáči

/** Funguje vylepšení na poli (stojí a není vypleněné)? */
export const impWorks = (t: Tile): boolean => !!t.imp && !t.ruin

export function validImprovements(s: GameState, u: Unit): ImprovementId[] {
  if (u.type !== 'worker') return []
  const t = s.tiles[idx(s, u.x, u.y)]
  if (t.owner !== u.owner || cityAt(s, u.x, u.y) || t.special || oakBusy(s, idx(s, u.x, u.y)) || marvelBusy(s, idx(s, u.x, u.y)) || isWild(s, t)) return []
  return improvementsFor(s, t, s.players[u.owner])
}

/** Vylepšení, která se na pole hodí podle terénu a suroviny (bez ohledu na technologie). První je to hlavní. */
export function impOptions(t: Tile, p: Player): ImprovementId[] {
  const res = t.res && resourceVisible(p, t.res) ? t.res : null
  if (!TERRAIN[t.t].land) return t.t === 'coast' && res === 'fish' ? ['fishery'] : []
  if (!TERRAIN[t.t].passable) return []
  const out: ImprovementId[] = []
  const add = (i: ImprovementId | null) => { if (i && !out.includes(i)) out.push(i) }
  if (res) add(RESOURCES[res].improvement)
  if (t.forest) add('lumber')
  else if (t.t === 'hills') add('mine')
  else if (t.t === 'grass' || t.t === 'plains') { add('farm'); add('village') }
  else if (t.t === 'desert') { if (t.river || res === 'wheat') add('farm'); add('sunflower') }
  return out
}

/** Hlavní vylepšení pole podle terénu a suroviny (bez ohledu na technologie). */
export function impCandidate(t: Tile, p: Player): ImprovementId | null { return impOptions(t, p)[0] ?? null }

/** Vylepšení, která hráč na poli umí postavit a která tam ještě nestojí. */
export function improvementsFor(_s: GameState, t: Tile, p: Player): ImprovementId[] {
  return impOptions(t, p).filter(c => hasTech(p, IMPROVEMENTS[c].tech) && t.imp !== c)
}

/** Název a rozkaz práce hrabáčů. */
export function jobInfo(job: JobId): { name: string; verb: string } {
  return job === 'road' ? ROAD : job === 'clear' ? CLEAR : job === 'repair' ? REPAIR : IMPROVEMENTS[job]
}

/** Kolik tahů trvá cesta na daném poli. */
export function roadTurns(t: Tile): number { return t.forest || t.t === 'hills' ? ROAD.rough : ROAD.turns }

/** O kolik vylepšení změní výnos pole (včetně řeky, rodu a spojení města). */
function impGain(s: GameState, i: number, pid: number, c: ImprovementId): Yields {
  const t = s.tiles[i]
  const keep = { imp: t.imp, ruin: t.ruin }
  t.imp = null; delete t.ruin
  const a = tileYield(s, i, pid)
  t.imp = c
  const b = tileYield(s, i, pid)
  t.imp = keep.imp; if (keep.ruin) t.ruin = true
  return { food: b.food - a.food, prod: b.prod - a.prod, gold: b.gold - a.gold }
}

/** Výnos slunečnicového pole slovy: mění se s ročním obdobím, takže se nedá říct jedním číslem. */
export const SUNFLOWER_TEXT = `v\u00a0létě +${SUNFLOWER.summerFood} jídlo, na podzim +${SUNFLOWER.autumnProd} výroba a\u00a0+${SUNFLOWER.harvestGold} ${acornWord(SUNFLOWER.harvestGold)}, na jaře a\u00a0v\u00a0zimě nic`
const gainText = (y: Yields): string => [y.food ? `${y.food > 0 ? '+' : '−'}${Math.abs(y.food)} jídlo` : '', y.prod ? `${y.prod > 0 ? '+' : '−'}${Math.abs(y.prod)} výroba` : '', y.gold ? `${y.gold > 0 ? '+' : '−'}${Math.abs(y.gold)} ${acornWord(y.gold)}` : ''].filter(Boolean).join(', ')

/** Učení mláďat zkracuje práci hrabáčů o `WORK_TECH_TURNS` tahů, nejníž na `WORK_TECH_MIN`. */
export const WORK_TECH: TechId = 'education', WORK_TECH_TURNS = 2, WORK_TECH_MIN = 3
export interface TileJob { job: JobId; name: string; effect: string; turns: number; ok: boolean; why: string }

/** Co mohou hrabáči hráče `pid` na poli dělat a proč případně ne (pro nápovědu a rozkazy na dálku). */
export function tileJobs(s: GameState, i: number, pid: number): TileJob[] {
  const t = s.tiles[i], p = s.players[pid]
  const out: TileJob[] = []
  const land = TERRAIN[t.t].land
  if ((land && !TERRAIN[t.t].passable) || t.special || s.cities.some(c => c.y * s.W + c.x === i)) return out
  // Na poli se stromem, prakem nebo v houští po dopadu žaludu hrabáči nic nepořídí.
  if (oakBusy(s, i) || isWild(s, t)) return out
  const mine = t.owner !== pid ? 'pole není ve vašem území' : ''
  // Pole s divem: hrabáči na něm jen opraví vypleněný div; staveniště nechávají být.
  if (marvelBusy(s, i)) {
    const m = marvelAt(s, i)
    if (m?.ruin) out.push({ job: 'repair', name: `${REPAIR.name}: ${BUILDINGS[m.id].name}`, effect: 'vypleněný div zase začne platit', turns: t.job === 'repair' && t.jobLeft ? t.jobLeft : MARVEL_REPAIR, ok: !mine, why: mine })
    else if (t.road && t.roadRuin) out.push({ job: 'repair', name: `${REPAIR.name}: stezka`, effect: 'vypleněná stezka zase zrychlí pohyb a spojí města', turns: t.job === 'repair' && t.jobLeft ? t.jobLeft : Math.ceil(roadTurns(t) / 2), ok: !mine, why: mine })
    return out
  }
  // Učení mláďat: vyučení hrabáči jsou s delší prací hotovi dřív (krátké práce se nezkracují).
  const left = (job: JobId, full: number) => t.job === job && t.jobLeft ? t.jobLeft : hasTech(p, WORK_TECH) ? Math.max(Math.min(full, WORK_TECH_MIN), full - WORK_TECH_TURNS) : full
  if (t.imp && t.ruin) {
    out.push({ job: 'repair', name: `${REPAIR.name}: ${IMPROVEMENTS[t.imp].name.toLowerCase()}`, effect: 'vypleněné vylepšení zase začne fungovat', turns: left('repair', Math.ceil(IMPROVEMENTS[t.imp].turns / 2)), ok: !mine, why: mine })
  } else if (t.road && t.roadRuin) {
    const whyR = t.owner !== pid && t.owner !== -1 ? 'cizí území' : ''
    out.push({ job: 'repair', name: `${REPAIR.name}: stezka`, effect: 'vypleněná stezka zase zrychlí pohyb a spojí města', turns: left('repair', Math.ceil(roadTurns(t) / 2)), ok: !whyR, why: whyR })
  }
  for (const c of impOptions(t, p)) {
    const d = IMPROVEMENTS[c]
    const strat = t.res && resourceVisible(p, t.res) && RESOURCES[t.res].strategic
    const eff = [c === 'sunflower' && seasonOf(s) ? SUNFLOWER_TEXT : gainText(impGain(s, i, pid, c)), strat && RESOURCES[t.res!].improvement === c ? `zpřístupní ${RESOURCES[t.res!].name.toLowerCase()}` : '',
      strat && RESOURCES[t.res!].improvement !== c ? `${RESOURCES[t.res!].name.toLowerCase()} zůstane nevyužité` : ''].filter(Boolean).join(', ')
    const why = t.imp === c ? (t.ruin ? 'je vypleněné, opravte ho' : 'už stojí') : mine || (!hasTech(p, d.tech) ? `chybí technologie ${TECHS[d.tech].name}` : '')
    const replace = !!t.imp && t.imp !== c
    out.push({ job: c, name: d.name, effect: eff + (replace ? ` (nahradí: ${IMPROVEMENTS[t.imp!].name.toLowerCase()}, o ${REPLACE_TURNS} tahy déle)` : ''), turns: left(c, d.turns + (replace ? REPLACE_TURNS : 0)), ok: !why, why })
  }
  if (!land) return out
  if (t.forest) {
    const why = mine || (!hasTech(p, CLEAR.tech) ? `chybí technologie ${TECHS[CLEAR.tech].name}` : '')
    const c = cityById(s, t.city)
    out.push({ job: 'clear', name: CLEAR.name, effect: `jednorázově +${CLEAR.prod} výroby${c ? ` pro město ${c.name}` : ''}, les zmizí${t.imp === 'lumber' ? ' i s dřevárnou' : ''}`, turns: left('clear', CLEAR.turns), ok: !why, why })
  }
  if (!(t.road && t.roadRuin)) {
    const whyR = t.road ? 'už stojí' : t.owner !== pid && t.owner !== -1 ? 'cizí území' : !hasTech(p, ROAD.tech) ? `chybí technologie ${TECHS[ROAD.tech].name}` : ''
    out.push({ job: 'road', name: ROAD.name, effect: `pohyb po stezce stojí půl bodu; řeku překlene lávka až s Tesařstvím`, turns: left('road', roadTurns(t)), ok: !whyR, why: whyR })
  }
  return out
}

/** Kolik tahů hrabáči opravují vypleněný div. */
export const MARVEL_REPAIR = 5
/** Zůstala na poli rozdělaná práce hrabáčů? */
export const jobPending = (t: Tile): boolean => !!t.job && !!t.jobLeft

/** Co se na poli vyplatí udělat: rada pro hráče, rozkaz Automaticky i volba počítače. Null = nic. */
export function recommendJob(s: GameState, i: number, pid: number): JobId | null {
  const t = s.tiles[i], p = s.players[pid]
  if (t.owner !== pid || t.special || s.cities.some(c => c.y * s.W + c.x === i) || oakBusy(s, i) || isWild(s, t)) return null
  if (marvelBusy(s, i)) return marvelAt(s, i)?.ruin || (t.road && t.roadRuin) ? 'repair' : null
  if ((t.imp && t.ruin) || (t.road && t.roadRuin)) return 'repair'
  // Rozdělaná stezka se dodělá i na poli, kde už vylepšení stojí: jinak by na něm značka rozdělané práce visela napořád.
  if (jobPending(t) && t.job === 'road' && !t.road && hasTech(p, ROAD.tech)) return 'road'
  if (t.imp) return null
  const opts = improvementsFor(s, t, p)
  const res = t.res && resourceVisible(p, t.res) ? t.res : null
  const main = res ? RESOURCES[res].improvement : null
  // Surovina má přednost; bez technologie na ni pole čeká, ať se nezastaví něčím jiným.
  if (main) return opts.includes(main) ? main : null
  // Rozdělaná práce se nejdřív dodělá: jinak by pole po přerušení (ústup před nepřítelem) zůstalo ležet, nebo se začalo znovu něčím jiným.
  if (jobPending(t) && t.job !== 'road' && (t.job === 'clear' ? t.forest && hasTech(p, CLEAR.tech) : opts.includes(t.job as ImprovementId))) return t.job!
  const c = cityById(s, t.city)
  if (t.forest) {
    if (opts.includes('lumber')) return 'lumber'
    // Bez Dřevařství se mýtí jen tam, kde je lesa nadbytek a není u řeky (tam jednou bude dřevárna silnější).
    if (!hasTech(p, CLEAR.tech) || p.nation === 'sylv' || t.river || !c) return null
    return s.tiles.filter(o => o.city === c.id && o.forest).length > 4 ? 'clear' : null
  }
  if (!opts.length) return null
  if (opts.length === 1) return opts[0]
  // Poušť: u řeky záhon (rodí celý rok), jinde slunečnice.
  if (t.t === 'desert') return opts[0]
  // Záhon, nebo ves: podle zaměření města, jinak podle toho, jestli město roste.
  if (c?.focus === 'gold') return 'village'
  if (c?.focus === 'food' || !c) return 'farm'
  if (t.river && (hasTech(p, 'irrigation') || kin(p, 'aur'))) return 'farm'
  if (cityYields(s, c).foodNet < 2 + c.pop / 4) return 'farm'
  let farms = 0, villages = 0
  for (const o of s.tiles) if (o.city === c.id) { if (o.imp === 'farm') farms++; else if (o.imp === 'village') villages++ }
  return villages * 2 < farms ? 'village' : 'farm'
}

export function canWork(s: GameState, u: Unit, job: JobId): boolean {
  if (u.type !== 'worker') return false
  return tileJobs(s, idx(s, u.x, u.y), u.owner).some(j => j.job === job && j.ok)
}

export function startWork(s: GameState, u: Unit, job: JobId): boolean {
  const j = tileJobs(s, idx(s, u.x, u.y), u.owner).find(o => o.job === job && o.ok)
  if (u.type !== 'worker' || !j || unitAsleep(s, u)) return false
  const t = s.tiles[idx(s, u.x, u.y)]
  stopUnit(u)
  // Rozpracovaná práce na poli pokračuje; nová se zkrátí o tah se Stavitelským bratrstvem.
  const resume = t.job === job && !!t.jobLeft
  u.work = job; u.workLeft = resume ? t.jobLeft! : Math.max(1, j.turns - (s.players[u.owner].traditions.includes('builders') ? 1 : 0) - (hasMarvel(s, u.owner, 'anthill') ? 1 : 0)); u.moves = 0; u.fortified = false; u.sleep = false
  t.job = job; t.jobLeft = u.workLeft
  return true
}

/** Dokončí práci hrabáčů na poli. */
function finishWork(s: GameState, u: Unit, job: JobId): void {
  const t = s.tiles[idx(s, u.x, u.y)], pid = u.owner, p = s.players[pid]
  const c = cityById(s, t.city)
  if (job === 'road') { t.road = true; delete t.roadRuin }
  else if (job === 'repair') { const m = marvelAt(s, idx(s, u.x, u.y)); if (m?.ruin) { delete m.ruin; note(s, pid, `Div ${BUILDINGS[m.id].name} je opraven a\u00a0zase platí.`, 'good', u.x, u.y) } else if (t.imp && t.ruin) delete t.ruin; else delete t.roadRuin }
  else if (job === 'clear') {
    t.forest = false
    if (t.imp === 'lumber') { t.imp = null; delete t.ruin }
    const to = c ?? citiesOf(s, pid).sort((a, b) => hexDist(a.x, a.y, u.x, u.y) - hexDist(b.x, b.y, u.x, u.y))[0]
    if (to) { to.prod += CLEAR.prod; note(s, pid, `Les vymýcen: ${to.name} dostává ${CLEAR.prod} výroby.`, 'info', u.x, u.y) }
  } else { t.imp = job; delete t.ruin }
  delete t.job; delete t.jobLeft
  if (p.human && impWorks(t) && t.res && RESOURCES[t.res].strategic && RESOURCES[t.res].improvement === t.imp && (job === t.imp || job === 'repair') && t.owner === pid) {
    const need = unitsNeeding(s, pid, t.res)
    note(s, pid, `Máte přístup k surovině ${RESOURCES[t.res].name.toLowerCase()}. ${need.length ? `Můžete stavět: ${need.join(', ')}.` : 'Vaše vojsko ji nepotřebuje, ale můžete ji prodávat v Diplomacii.'}`, 'good', u.x, u.y)
  }
  updateLinks(s)
  if (c) assignWorkers(s, c)
}

// ---------------------------------------------------------------- plenění a spojení měst

/** Proč jednotka nemůže plenit pole, na kterém stojí, nebo null. */
export function pillageBlock(s: GameState, u: Unit): string | null {
  if (isCivilian(u) || isEngine(u)) return 'Plenit umějí jen bojové jednotky.'
  const t = s.tiles[idx(s, u.x, u.y)]
  if (cityAt(s, u.x, u.y)) return 'Ve městě se neplení.'
  // Nepřátelskou obchodní cestu lze přepadnout kdekoli na její trase.
  if (routeToRaid(s, u)) return u.moves <= 0 ? 'Jednotka už v tomto tahu nemá pohyb.' : null
  if (t.owner < 0 || t.owner === u.owner || !atWar(s, u.owner, t.owner)) return 'Plenit lze jen na území rodu, se kterým válčíte.'
  if (kin(s.players[t.owner], 'zahi')) return 'Křeččí pole vyplenit nejdou: zásoby mají pod zemí.'
  if (!impWorks(t) && !(t.road && !t.roadRuin) && !slingAt(s, idx(s, u.x, u.y)) && !marvelLoot(s, idx(s, u.x, u.y))) return 'Není tu co plenit.'
  if (u.moves <= 0) return 'Jednotka už v tomto tahu nemá pohyb.'
  return null
}

/** Vyplení pole: nejdřív vylepšení, podruhé cestu. Stojí zbytek tahu a přinese žaludy. */
export function pillage(s: GameState, u: Unit): boolean {
  if (pillageBlock(s, u)) return false
  // Přednost má obchodní cesta: kořist je větší a pole zůstane celé.
  const route = routeToRaid(s, u)
  if (route) { raidRoute(s, u, route); return true }
  const t = s.tiles[idx(s, u.x, u.y)], owner = t.owner
  if (marvelLoot(s, idx(s, u.x, u.y))) {
    // Div nebo jeho staveniště má přednost před vším ostatním na poli.
    const said = sackMarvel(s, idx(s, u.x, u.y), u.owner === barbId(s) ? 'Krysáci' : NATIONS[s.players[u.owner].nation].name)
    u.moves = 0; u.fortified = false; u.sleep = false
    if (said) note(s, u.owner, said, 'good', u.x, u.y)
    return true
  }
  const sling = slingAt(s, idx(s, u.x, u.y))
  if (sling) {
    // Žaludový prak má přednost: po vyplenění z něj nezbude nic.
    sackSling(s, sling)
    u.moves = 0; u.fortified = false; u.sleep = false
    const by = u.owner === barbId(s) ? 'Krysáci' : NATIONS[s.players[u.owner].nation].name
    note(s, owner, `${by} zničili váš Velký žaludový prak.`, 'bad', u.x, u.y)
    note(s, u.owner, 'Velký žaludový prak je zničen.', 'good', u.x, u.y)
    return true
  }
  const what = impWorks(t) ? IMPROVEMENTS[t.imp!].name.toLowerCase() : 'cesta'
  if (impWorks(t)) t.ruin = true; else t.roadRuin = true
  delete t.job; delete t.jobLeft
  u.moves = 0; u.fortified = false; u.sleep = false
  const raid = u.owner !== barbId(s) && s.players[u.owner].traditions.includes('raiders')
  const loot = PILLAGE_GOLD * (raid ? 2 : 1)
  if (u.owner !== barbId(s)) s.players[u.owner].gold += loot
  if (raid) u.hp = Math.min(100, u.hp + 15)
  const who = u.owner === barbId(s) ? 'Krysáci' : NATIONS[s.players[u.owner].nation].name
  note(s, owner, `${who} vyplenili pole: ${what} nefunguje, dokud ji hrabáči neopraví.`, 'bad', u.x, u.y)
  note(s, u.owner, `Vypleněno: ${what}. Kořist ${loot} žaludů.`, 'good', u.x, u.y)
  updateLinks(s)
  const c = cityById(s, t.city)
  if (c) assignWorkers(s, c)
  return true
}

/**
 * Vede mezi sousedními poli `i` a `n` táž řeka? Buď teče přímo mezi nimi, nebo podél jednoho z nich k rohu,
 * který obě pole sdílejí (pak leží na stejném břehu za sebou).
 */
function alongRiver(s: GameState, i: number, n: number): boolean {
  if (!s.tiles[i].river || !s.tiles[n].river) return false
  if (riverBetween(s, i, n)) return true
  const ni = neighbors(s, i % s.W, (i / s.W) | 0).map(([x, y]) => idx(s, x, y))
  for (const [x, y] of neighbors(s, n % s.W, (n / s.W) | 0)) {
    const k = idx(s, x, y)
    if (ni.includes(k) && (riverBetween(s, i, k) || riverBetween(s, n, k))) return true
  }
  return false
}

/** Přepočítá, která města jsou spojená s hlavním městem svého rodu: po cestách, po řece, nebo přístavištěm na přístaviště. */
export function updateLinks(s: GameState): void {
  const road = new Uint8Array(s.tiles.length)
  for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].road && !s.tiles[i].roadRuin) road[i] = 1
  for (const c of s.cities) road[idx(s, c.x, c.y)] = 1
  for (const p of s.players) {
    const cs = citiesOf(s, p.id)
    for (const c of cs) delete c.linked
    const cap = cs.find(c => c.capital) ?? cs[0]
    if (!cap || p.id === barbId(s)) continue
    const seen = new Uint8Array(s.tiles.length)
    const spread = (from: City) => {
      const stack = [idx(s, from.x, from.y)]
      seen[stack[0]] = 1
      while (stack.length) {
        const i = stack.pop()!
        // Po stezce, nebo po řece: břehy téže řeky se spojí navzájem a se stezkou či sídlem hned vedle břehu.
        const ri = !!s.tiles[i].river && TERRAIN[s.tiles[i].t].land
        for (const [nx, ny] of neighbors(s, i % s.W, (i / s.W) | 0)) {
          const n = idx(s, nx, ny)
          if (seen[n]) continue
          const rn = !!s.tiles[n].river && TERRAIN[s.tiles[n].t].land
          if ((road[n] && road[i]) || (road[i] && rn) || (ri && road[n]) || alongRiver(s, i, n)) { seen[n] = 1; stack.push(n) }
        }
      }
    }
    spread(cap)
    for (let again = true; again;) {
      again = false
      const linked = cs.filter(c => seen[idx(s, c.x, c.y)])
      // Přístavy jsou spojené po moři, jakmile je přístaviště i v některém už spojeném městě.
      if (linked.some(c => c.buildings.includes('harbor'))) for (const c of cs) if (!seen[idx(s, c.x, c.y)] && c.buildings.includes('harbor')) { spread(c); again = true }
    }
    for (const c of cs) if (seen[idx(s, c.x, c.y)]) c.linked = true
  }
}

/** Stavba cesty na dálku: hrabáči postaví cestu na poli, kde stojí, a pak popojdou na další pole trasy. */
export function roadStep(s: GameState, u: Unit): void {
  const goal = u.roadTo
  if (!goal || u.work || !s.units.includes(u)) return
  for (let guard = 0; guard < 3; guard++) {
    if (canWork(s, u, 'road')) { startWork(s, u, 'road'); u.roadTo = goal; return }
    if (u.x === goal[0] && u.y === goal[1]) { u.roadTo = null; note(s, u.owner, 'Hrabáči dokončili stezku.', 'good', u.x, u.y); return }
    if (u.moves <= 0) return
    const p = s.players[u.owner]
    const path = pathTo(s, pathMap(s, u, undefined, p.human ? p : undefined), goal[0], goal[1])
    if (!path) { u.roadTo = null; note(s, u.owner, 'Hrabáči se k cíli stezky nedostanou, stavba stezky končí.', 'info', u.x, u.y); return }
    const next = path.find(([x, y]) => tileJobs(s, idx(s, x, y), u.owner).some(j => j.job === 'road' && j.ok)) ?? goal
    const was = idx(s, u.x, u.y)
    moveUnit(s, u, next[0], next[1])
    if (!s.units.includes(u)) return
    u.goto = null; u.roadTo = goal
    if (idx(s, u.x, u.y) === was) return
  }
}

// ---------------------------------------------------------------- boj

export interface StrengthCtx { defending?: boolean; ranged?: boolean; vs?: Unit | null; vsCity?: boolean; river?: boolean; /** U města stojí vlastní kláda. */ ram?: boolean ; /** Obklíčení nebo podpora (díl síly navíc). */ bonus?: number }

/** Kolikrát kláda násobí sílu pěchoty při útoku na město. */
export const RAM_BONUS = 1.5
/** Kolikrát kláda násobí obranu jednotek hned u města proti odvetě a střelbě z palisád. */
export const RAM_COVER = 1.5
/** Střílející dobývací stroje: násobek síly proti městům a proti jednotkám. */
export const SIEGE_VS_CITY = 3
export const SIEGE_VS_UNIT = 0.5

/** Kryje jednotku u města `c` vlastní kláda u města, nebo věž na jejím poli? Vrací násobek její obrany proti městu. */
export function ramCover(s: GameState, u: Unit, c: City): number {
  return !isEngine(u) && hexDist(u.x, u.y, c.x, c.y) === 1 && (ramAt(s, c, u.owner) || towerAt(s, u, c)) ? RAM_COVER : 1
}
/** Stojí jednotka `u` hned u města `c` na poli s vlastní jednotkou Posed? Pak při útoku na ně přeleze palisády. */
export function towerAt(s: GameState, u: Unit, c: City): boolean {
  return slotOf(u) === 'mil' && !UNITS[u.type].ranged && hexDist(u.x, u.y, c.x, c.y) === 1 && s.units.some(o => o.owner === u.owner && o.x === u.x && o.y === u.y && !!UNITS[o.type].tower)
}
/** Kolik nepřátelských jednotek hned u města stačí, aby bylo v obležení a přestalo se opravovat. */
export const SIEGE_UNITS = 3

/** Stojí hned u města kláda hráče `pid`? */
export function ramAt(s: GameState, c: City, pid: number): boolean {
  return s.units.some(u => u.owner === pid && UNITS[u.type].ram && hexDist(u.x, u.y, c.x, c.y) === 1)
}

/** Město v obležení: hned u něj stojí aspoň SIEGE_UNITS bojových jednotek rodů, se kterými válčí (stroje se nepočítají). Takové město se neopravuje. */
export function besieged(s: GameState, c: City): boolean {
  let n = 0
  for (const u of s.units) if (slotOf(u) === 'mil' && hexDist(u.x, u.y, c.x, c.y) === 1 && cityFoe(s, c, u.owner) && ++n >= SIEGE_UNITS) return true
  return false
}

/** O kolik zranění sráží sílu: jednotka na pokraji sil bojuje na 65 %. */
export const HURT_MIN = 0.65
function hurt(u: Unit): number { return HURT_MIN + (1 - HURT_MIN) * u.hp / 100 }
/** Opevnění: bonus k obraně. */
export const FORTIFY = 0.25
/** Obklíčení a podpora: bonus za každou další vlastní jednotku u cíle, resp. vedle obránce. Odemyká je Válečnictví. */
export const FLANK = 0.1
export const FLANK_TECH: TechId = 'tactics'
/** Protiváhy: těžká pěchota proti pěchotě s bodci, rychlí útočníci proti střelcům a strojům. */
export const COUNTER = 0.25
/** Bodce a kopí proti rychlým útočníkům. */
export const ANTI_MOUNTED = 0.5
/** Střelci proti městům a rychlí útočníci zblízka proti městům. */
export const SHOT_VS_CITY = 0.7
export const MOUNTED_VS_CITY = 0.75
/** Bonus k síle jednotky `d` proti jednotce `vs` podle protivah. */
export function counterBonus(d: UnitDef, vs: UnitDef): number {
  let m = 0
  if (d.antiMounted && vs.mounted) m += ANTI_MOUNTED
  if (d.antiSpear && vs.antiMounted) m += COUNTER
  if (d.mounted && !d.ranged && vs.ranged) m += COUNTER
  return m
}

export function unitStrength(s: GameState, u: Unit, ctx: StrengthCtx = {}): number {
  const d = UNITS[u.type]
  const owner = s.players[u.owner]
  // Na vodě se pozemní jednotka skoro neubrání – kromě vyder, které jsou tam doma.
  if (isEmbarked(s, u) && !kin(owner, 'thal')) return (owner.nation === 'thal' ? 8 : 4) * hurt(u)
  let base = (ctx.ranged && d.ranged ? d.ranged : d.str) * uniqueScale(owner, u.type)
  let m = 1
  if (u.vet) m += 0.15
  // Šik a voj: víc síly na jednom poli.
  const formation = FORMATION[unitSize(u)] ?? 1
  const t = s.tiles[idx(s, u.x, u.y)]
  const nation = s.players[u.owner].nation
  if (ctx.defending) {
    m += TERRAIN[t.t].defense
    // Les kryje všechny stejně; lišky v něm mají navíc jen zálohu (útok z lesa) a skrytost.
    if (t.forest) m += 0.25
    // Opevnění platí, až když se jednotka opravdu zakopala (viz rozkaz Opevnit).
    if (u.fortified && !u.fortWait) m += FORTIFY
    // Strážce svitků brání domov.
    if (u.type === 'templar' && t.owner === u.owner) m += 0.25
    // Spojení hoplíté jsou pověstná odolná falanga.
    if (u.type === 'hoplite' && unitSize(u) > 1) m += HOPLITE_FORMATION
  }
  if (nation === 'khar' && t.t === 'hills') m += 0.15
  // Výcvik platí vždy, Zocelení jen napadené jednotce; při napadení se sčítají.
  m += promoCount(u, 'drill') * PROMO_DRILL
  if (ctx.defending) m += promoCount(u, 'guard') * PROMO_GUARD
  if (!ctx.defending && s.players[u.owner].traditions.includes('warrior')) m += WAR_TRADITION.attack
  // Útok zblízka přes řeku je těžší.
  if (ctx.river) m -= 0.2
  if (ctx.vs) m += counterBonus(d, UNITS[ctx.vs.type])
  if (ctx.bonus) m += ctx.bonus
  if (ctx.vsCity && ctx.ranged) m *= d.siege ? SIEGE_VS_CITY : SHOT_VS_CITY
  // Stroje jsou stavěné na palisády; do pohyblivých jednotek se trefují špatně.
  if (!ctx.vsCity && ctx.ranged && d.siege && !ctx.defending) m *= SIEGE_VS_UNIT
  if (ctx.vsCity && d.mounted && !ctx.ranged) m *= MOUNTED_VS_CITY
  if (ctx.vsCity && ctx.ram && !ctx.ranged) m *= RAM_BONUS
  // Čím druhy bojují jinak.
  if (kin(owner, 'sylv') && !ctx.defending && t.forest) m += KIN_RULES.ambush * (isWinter(s) ? SEASON.foxWinter : 1)
  if (kin(owner, 'tark')) {
    let mates = 0
    for (const [nx, ny] of neighbors(s, u.x, u.y)) { const o = militaryAt(s, nx, ny); if (o && o.owner === u.owner) mates++ }
    m += Math.min(KIN_RULES.packMax, mates * KIN_RULES.pack)
    if (isWinter(s)) m += SEASON.wolfWinter
  }
  if (kin(owner, 'zahi')) m *= KIN_RULES.hoardWeak
  if (kin(owner, 'morv')) m *= KIN_RULES.bearStr
  if (kin(owner, 'lume') && !ctx.ranged) m *= KIN_RULES.owlMelee
  if (kin(owner, 'lume') && ctx.vs && ctx.vs.owner === barbId(s)) m *= 1 + KIN_RULES.owlVermin
  if (base <= 0) base = 1
  return base * m * formation * hurt(u)
}

/** O kolik se skutečná škoda může lišit od očekávané (násobek 1 ± tolik). */
export const DAMAGE_SPREAD = 0.15
function damageExpected(a: number, d: number): number {
  return Math.max(4, Math.min(100, 28 * Math.pow(a / d, 1.15)))
}
function damage(s: GameState, a: number, d: number): number {
  return Math.round(damageExpected(a, d) * (1 - DAMAGE_SPREAD + rand(s) * 2 * DAMAGE_SPREAD))
}

export interface AttackPreview { /** Síla útočníka a obránce (města nebo jednotky), ze kterých se škoda počítá. */ att: number; def: number; /** Útok až po přesunu na jiné pole (útok za pochodu). */ after?: boolean; ranged: boolean; city: City | null; target: Unit | null; /** Kolik jednotek útočníkovi pomáhá obklíčením a kolik obránce podporuje. */ flank?: number; support?: number; dmgDef: number; /** Útok na město: kolik z rány vezmou palisády (`dmgDef` je pak škoda obráncům). */ dmgWall?: number; /** Útok na město s jednotkou Kláda u města, resp. z jednotky Posed (přes palisády). */ ram?: boolean; over?: boolean; dmgAtt: number; defHp: number; attHp: number; needWar: number; river: boolean }

/**
 * Stojí na sousedním poli civilní jednotka rodu, se kterým je mír, a `u` by ji po vyhlášení války zajala?
 * Vrací číslo toho rodu, jinak -1.
 */
export function captureNeedsWar(s: GameState, u: Unit, x: number, y: number): number {
  if (isCivilian(u) || u.moves <= 0 || isEmbarked(s, u) || hexDist(u.x, u.y, x, y) !== 1) return -1
  const t = s.tiles[idx(s, x, y)]
  if (!canEnterTile(s, u, t) || isOpenWater(s, t) || cityAt(s, x, y) || militaryAt(s, x, y)) return -1
  const o = unitsAt(s, x, y).find(v => v.owner !== u.owner && isCivilian(v))
  if (!o || atWar(s, u.owner, o.owner)) return -1
  return o.owner
}

/** Kolik dalších vlastních jednotek pro boj zblízka stojí u cíle (útočníka nepočítaje). Bez Válečnictví 0. */
export function flankCount(s: GameState, u: Unit, t: Unit): number {
  if (!hasTech(s.players[u.owner], FLANK_TECH)) return 0
  return s.units.filter(o => o !== u && o.owner === u.owner && slotOf(o) === 'mil' && !UNITS[o.type].ranged && !isEmbarked(s, o) && isNaval(o) === isNaval(u) && hexDist(o.x, o.y, t.x, t.y) === 1).length
}
/** Kolik vlastních bojových jednotek stojí vedle obránce. Bez Válečnictví 0. */
export function supportCount(s: GameState, t: Unit): number {
  if (t.owner === barbId(s) || !hasTech(s.players[t.owner], FLANK_TECH)) return 0
  return s.units.filter(o => o !== t && o.owner === t.owner && slotOf(o) === 'mil' && !isEmbarked(s, o) && hexDist(o.x, o.y, t.x, t.y) === 1).length
}

/** Terén, přes který se nedá střílet: 0 rovina, 1 les nebo pahorkatina, 2 zalesněná pahorkatina a hory. */
function sightLevel(t: Tile): number {
  if (t.t === 'mountain') return 2
  const hill = t.t === 'hills'
  return hill && t.forest ? 2 : hill || t.forest ? 1 : 0
}
/**
 * Vidí střelec z pole `a` na pole `b`? Na sousední pole vždy. Na dvě pole překáží les, pahorkatina a hory mezi nimi;
 * střelec na pahorkatině střílí přes les i přes jiné pahorky, ne však přes zalesněnou pahorkatinu a hory.
 * Vede-li spojnice mezi dvěma poli, stačí jedno volné.
 */
export function lineOfSight(s: GameState, ax: number, ay: number, bx: number, by: number): boolean {
  if (hexDist(ax, ay, bx, by) <= 1) return true
  const from = s.tiles[idx(s, ax, ay)]
  const eye = from.t === 'hills' ? 1 : 0
  const mid = neighbors(s, ax, ay).filter(([x, y]) => hexDist(x, y, bx, by) === 1)
  return mid.some(([x, y]) => sightLevel(s.tiles[idx(s, x, y)]) <= eye && sightLevel(s.tiles[idx(s, x, y)]) < 2)
}

/** Proč jednotka na pole nemůže zaútočit, ač tam stojí nepřítel na dosah – hláška pro hráče, nebo null. */
export function attackBlock(s: GameState, u: Unit, x: number, y: number): string | null {
  const d = UNITS[u.type]
  if (d.civilian || d.engine || isEmbarked(s, u)) return null
  const city = cityAt(s, x, y), target = militaryAt(s, x, y)
  if (!(city && city.owner !== u.owner) && !(target && target.owner !== u.owner)) return null
  const dist = hexDist(u.x, u.y, x, y)
  if (dist === 0 || dist > (d.ranged ? d.range! : 1)) return null
  if (asleep(s, u.owner)) return SLEEP_ATTACK
  if (u.attacked) return 'Jednotka už v tomto tahu útočila.'
  if (u.moves <= 0) return 'Jednotka už nemá pohyb.'
  if (d.ranged) {
    if (d.siege && u.moved) return 'Dobývací stroj se v tomto tahu přesouval – střílet může až v příštím.'
    if (d.range! < 3 && !lineOfSight(s, u.x, u.y, x, y)) return 'Ve výhledu překáží les, pahorkatina nebo hory. Střílet jde ze sousedního pole, nebo z pahorkatiny.'
    return null
  }
  if (!!d.naval !== isOpenWater(s, s.tiles[idx(s, x, y)])) return null
  if (!canCharge(s, u, x, y)) return `Jednotka nemá dost pohybu na útok: vstup na to pole stojí ${meleeCost(s, u, x, y)}, zbývá jí ${Math.round(u.moves * 10) / 10}.`
  return null
}

/** Kolik pohybu stojí útok zblízka: tolik jako vstup na pole cíle. */
export function meleeCost(s: GameState, u: Unit, x: number, y: number): number {
  return moveCost(s, u, idx(s, u.x, u.y), idx(s, x, y))
}
/** Má jednotka na útok zblízka dost pohybu? Jednotka s plným pohybem smí zaútočit vždy. */
export function canCharge(s: GameState, u: Unit, x: number, y: number): boolean {
  return u.moves >= maxMoves(s, u) || u.moves >= meleeCost(s, u, x, y)
}

const lname = (s: GameState, pid: number): string => (pid === barbId(s) ? 'Krysáci' : `${NATIONS[s.players[pid].nation].name}#${pid}`)

/** Lze zaútočit na pole? Vrací náhled (očekávané ztráty), nebo null. */
export function previewAttack(s: GameState, u: Unit, x: number, y: number): AttackPreview | null {
  const d = UNITS[u.type]
  if (d.civilian || d.engine || u.attacked || u.moves <= 0 || asleep(s, u.owner)) return null
  const dist = hexDist(u.x, u.y, x, y)
  const ranged = !!d.ranged
  if (dist === 0 || dist > (ranged ? d.range! : 1)) return null
  // Naloděné jednotky neútočí; zblízka se bojuje jen loď proti lodi a pěšák proti pěšákovi.
  if (isEmbarked(s, u)) return null
  const city = cityAt(s, x, y)
  const target = militaryAt(s, x, y)
  // Výjimka: na labuť u břehu dosáhne ze souše i pěšák.
  if (!ranged && !!d.naval !== isOpenWater(s, s.tiles[idx(s, x, y)]) && !(target && UNITS[target.type].swan)) return null
  const foe = city && city.owner !== u.owner ? city.owner : target && target.owner !== u.owner ? target.owner : -1
  if (foe < 0) return null
  if (ranged && !s.players[u.owner].visible[idx(s, x, y)]) return null
  // Stroje po přesunu nestřílejí; střelcům na dvě pole nesmí nic stát ve výhledu; útok zblízka stojí pohyb jako vstup na pole.
  if (ranged && d.siege && u.moved) return null
  if (ranged && d.range! < 3 && !lineOfSight(s, u.x, u.y, x, y)) return null
  if (!ranged && !canCharge(s, u, x, y)) return null
  // Svobodný kmen: útok je možný kdykoli, ale kdo s ním není v nepřátelství, musí ho potvrdit (jako vyhlášení války).
  const needWar = city?.state && city.owner !== u.owner ? (stateHostile(s, city, u.owner) ? -1 : foe) : atWar(s, u.owner, foe) ? -1 : foe
  const river = !ranged && !isWinter(s) && riverBetween(s, idx(s, u.x, u.y), idx(s, x, y))
  if (city && city.owner !== u.owner) {
    const ram = !ranged && ramAt(s, city, u.owner), over = !ranged && towerAt(s, u, city)
    const a = unitStrength(s, u, { ranged, vsCity: true, river, ram })
    const cs = cityStrength(s, city, over)
    const hit = cityHit(city, Math.round(damageExpected(a, cs)), wallFactor(ranged, !!d.siege, ram), over)
    return { att: a, def: cs, ranged, city, target: null, dmgDef: hit.hp, dmgWall: hit.wall, dmgAtt: ranged ? 0 : Math.round(damageExpected(cs, unitStrength(s, u, {}) * ramCover(s, u, city))), defHp: city.hp, attHp: u.hp, needWar, river, ram, over }
  }
  if (!target) return null
  const flank = ranged ? 0 : flankCount(s, u, target), support = ranged ? 0 : supportCount(s, target)
  const a = unitStrength(s, u, { ranged, vs: target, river, bonus: FLANK * flank })
  const ds = unitStrength(s, target, { defending: true, vs: u, bonus: FLANK * support })
  return { att: a, def: ds, flank, support, ranged, city: null, target, dmgDef: Math.round(damageExpected(a, ds)), dmgAtt: ranged ? 0 : Math.round(damageExpected(ds, a)), defHp: target.hp, attHp: u.hp, needWar, river }
}

/** Vítěz boje zblízka ukořistí stroj, který zůstal na poli bez krytí. Krysáci stroje nepoužívají, rozbijí ho. */
function seizeEngine(s: GameState, by: Unit, e: Unit): void {
  const name = UNITS[e.type].name
  for (const o of s.units) if (o.escort === e.id) delete o.escort
  if (by.owner === barbId(s)) {
    note(s, e.owner, `${name}: stroj zůstal bez krytí a nepřítel ho rozbil.`, 'bad', e.x, e.y)
    killUnit(s, e)
    return
  }
  note(s, e.owner, `${name}: stroj zůstal bez krytí a nepřítel ho ukořistil.`, 'bad', e.x, e.y)
  note(s, by.owner, `Ukořistili jste nepřátelský stroj (${name}).`, 'good', e.x, e.y)
  e.owner = by.owner; clearOrders(e); stopUnit(e); e.auto = false; e.sea = false; e.moves = 0; e.fortified = false; e.sleep = false
}

/** Odebere jednotku z mapy. `leave` = nepadla v boji, jen odešla – na mapě se neskácí, ale odběhne a zmizí. */
export function killUnit(s: GameState, u: Unit, leave = false): void {
  const i = s.units.indexOf(u)
  // Po labuti se obyvatelé hned vracejí na pole břehu.
  const freed = UNITS[u.type].swan ? swanCities(s, u) : []
  if (i >= 0) s.units.splice(i, 1)
  for (const c of freed) assignWorkers(s, c)
  emit(leave ? { e: 'die', unit: u.id, x: u.x, y: u.y, leave: true } : { e: 'die', unit: u.id, x: u.x, y: u.y })
}

/** Rozpuštění jednotky. S TUNE.unitPopBack se ve vlastním sídle její obyvatelé vrátí (do stropu obyvatel). */
export function disbandUnit(s: GameState, u: Unit): void {
  const back = disbandGain(s, u), c = cityAt(s, u.x, u.y)
  if (back > 0 && c) { c.pop += back; assignWorkers(s, c) }
  killUnit(s, u, true)
}

/** Kolik obyvatel vrátí jednotka sídlu, ve kterém stojí, když ji hráč rozpustí. */
export function disbandGain(s: GameState, u: Unit): number {
  const c = cityAt(s, u.x, u.y)
  if (!TUNE.unitPop || !TUNE.unitPopBack || !takesPop(u.type) || !c || c.owner !== u.owner) return 0
  return Math.max(0, Math.min(unitSize(u), popCap(s, c) - c.pop))
}

export function attack(s: GameState, u: Unit, x: number, y: number): boolean {
  const pv = previewAttack(s, u, x, y)
  if (!pv || pv.needWar >= 0) return false
  const d = UNITS[u.type]
  clearOrders(u); stopUnit(u)
  u.attacked = true
  u.moves = d.mounted && !pv.ranged ? Math.max(0, u.moves - 1) : 0
  const from: [number, number] = [u.x, u.y]
  if (pv.city) {
    const c = pv.city
    stateAttacked(s, c, u.owner)
    const a = unitStrength(s, u, { ranged: pv.ranged, vsCity: true, river: pv.river, ram: pv.ram })
    const cs = cityStrength(s, c, pv.over)
    let dmgDef = damage(s, a, cs)
    const dmgAtt = pv.ranged ? 0 : damage(s, cs, unitStrength(s, u, {}) * ramCover(s, u, c))
    const hit = cityHit(c, dmgDef, wallFactor(pv.ranged, !!d.siege, !!pv.ram), pv.over)
    // Střelba město nedorazí: poslední ránu musí dát jednotka zblízka.
    if (pv.ranged) hit.hp = Math.min(hit.hp, Math.max(0, c.hp - 1))
    if (hit.wall) c.wallDmg = (c.wallDmg ?? 0) + hit.wall
    c.hp -= hit.hp
    dmgDef = hit.wall + hit.hp
    u.hp -= dmgAtt
    emit({ e: 'attack', unit: u.id, owner: u.owner, from, to: [x, y], ranged: pv.ranged, dmgDef, dmgAtt, city: true, left: [Math.max(0, c.hp), cityWalls(c)], hp: [-1, Math.max(0, u.hp)], vs: c.owner, siege: !!d.siege, kind: u.type })
    log(s, u.owner, 'boj', () => `${UNITS[u.type].name}${unitSize(u) > 1 ? ` ×${unitSize(u)}` : ''} (síla ${Math.round(a * 10) / 10}) → město ${c.name} (${lname(s, c.owner)}, obrana ${Math.round(cs * 10) / 10}${pv.over ? ', z věže přes palisády' : pv.ram ? ', s jednotkou Kláda' : ''}): palisády −${hit.wall}, obránci −${hit.hp}; zbývá ${Math.max(0, c.hp)} + ${cityWalls(c)}; útočník −${dmgAtt}${u.hp <= 0 ? ' (padl)' : ''}`)
    gainXp(s, u, pv.ranged ? 2 : 4)
    if (u.hp <= 0) {
      note(s, u.owner, `${UNITS[u.type].name} padl při útoku na ${c.name}.`, 'bad', x, y)
      killUnit(s, u)
      if (c.hp <= 0) c.hp = 1
    } else if (c.hp <= 0) {
      captureCity(s, c, u)
    }
    if (c.owner !== u.owner) noteOnce(s, c.owner, `Město ${c.name} je pod útokem!`, 'bad', c.x, c.y)
    return true
  }
  const t = pv.target!
  const a = unitStrength(s, u, { ranged: pv.ranged, vs: t, river: pv.river, bonus: FLANK * (pv.flank ?? 0) })
  const ds = unitStrength(s, t, { defending: true, vs: u, bonus: FLANK * (pv.support ?? 0) })
  const dmgDef = damage(s, a, ds)
  const dmgAtt = pv.ranged ? 0 : damage(s, ds, a)
  t.hp -= dmgDef
  u.hp -= dmgAtt
  emit({ e: 'attack', unit: u.id, owner: u.owner, from, to: [x, y], ranged: pv.ranged, dmgDef, dmgAtt, city: false, target: t.id, hp: [Math.max(0, t.hp), Math.max(0, u.hp)], vs: t.owner, siege: !!d.siege, kind: u.type })
  log(s, u.owner, 'boj', () => `${UNITS[u.type].name}${unitSize(u) > 1 ? ` ×${unitSize(u)}` : ''} (síla ${Math.round(a * 10) / 10}) → ${UNITS[t.type].name} (${lname(s, t.owner)}, síla ${Math.round(ds * 10) / 10}${t.fortified && !t.fortWait ? ', opevněn' : ''})${pv.ranged ? ' střelbou' : ''}: obránce −${dmgDef}${t.hp <= 0 ? ' (zničen)' : `, zbývá ${t.hp}`}; útočník −${dmgAtt}${u.hp <= 0 ? ' (padl)' : ''}${pv.flank ? `; obklíčení ${pv.flank}` : ''}${pv.support ? `; podpora ${pv.support}` : ''}`)
  const an = NATIONS[s.players[u.owner].nation].name, tn = NATIONS[s.players[t.owner].nation].name
  // Napadený průzkumník přestane sám zkoumat a počká na rozkaz.
  if (t.hp > 0 && t.auto && t.type !== 'worker') {
    t.auto = false; delete t.seen; stopUnit(t)
    note(s, t.owner, `${UNITS[t.type].name}: jednotka byla napadena, automatický průzkum končí.`, 'bad', x, y)
  }
  // Napadený se o útoku dozví, i když jednotka přežila.
  if (t.hp > 0) noteOnce(s, t.owner, `${an} napadli vaši jednotku ${UNITS[t.type].name} (${UNITS[u.type].name}${pv.ranged ? ', střelbou' : ''}).`, 'bad', x, y)
  // Oba nemohou padnout zároveň: přežije ten, kdo dopadl lépe.
  if (t.hp <= 0 && u.hp <= 0) { if (t.hp < u.hp) u.hp = 1; else t.hp = 1 }
  if (u.hp > 0) gainXp(s, u, (pv.ranged ? 2 : 4) + (t.hp <= 0 ? 3 : 0))
  if (t.hp > 0) gainXp(s, t, 2)
  if (t.hp <= 0) {
    if (UNITS[t.type].thief) {
      // Chycená veverka vysype, co nakradla – komukoli, ne jen okradenému.
      const loot = t.loot ?? 0
      s.players[u.owner].gold += loot
      emit({ e: 'thief', kind: 'catch', pid: u.owner, n: loot })
      note(s, u.owner, `${loot ? `Veverka chycena! Měla u\u00a0sebe ${loot}\u00a0žaludů, teď jsou vaše.` : 'Veverka chycena dřív, než stačila něco ukrást.'} Veverka: „${verminVoice('caught', s.turn + x + y)}“`, 'good', x, y)
      if (loot && s.players[u.owner].human) emit({ e: 'sound', id: 'camp' })
    } else if (UNITS[t.type].swan) {
      // Za labuť odměna není; pole břehu se hned vrátí sídlu.
      note(s, u.owner, `Labuť je zabita. Obyvatelé se vracejí na pole u\u00a0břehu. Její poslední slova: „${verminVoice('dead', s.turn + x + y)}“`, 'good', x, y)
    } else {
      note(s, t.owner, `Ztratili jste jednotku ${UNITS[t.type].name} (${an}).`, 'bad', x, y)
      note(s, u.owner, `${UNITS[u.type].name} zničil nepřátelskou jednotku ${UNITS[t.type].name} (${tn}).`, 'good', x, y)
    }
    killUnit(s, t)
    s.players[u.owner].kills = (s.players[u.owner].kills ?? 0) + 1
    if (!pv.ranged && !cityAt(s, x, y) && u.hp > 0 && isNaval(u) === isOpenWater(s, s.tiles[idx(s, x, y)])) {
      // Vítěz postoupí na dobyté pole. Stroj, který padlý kryl, tam zůstal sám: vítěz ho ukořistí (krysáci rozbijí).
      const left = unitsAt(s, x, y).filter(o => !isCivilian(o))
      // Postupuje jen tam, kam smí: pobřežní plavidlo za poraženým na širé moře nevypluje, pěší jednotka počítače nevstoupí do vody.
      if (left.every(o => isEngine(o) && o.owner !== u.owner) && canEnterTile(s, u, s.tiles[idx(s, x, y)])) {
        for (const e of left) seizeEngine(s, u, e)
        u.x = x; u.y = y
        emit({ e: 'move', unit: u.id, owner: u.owner, path: [from, [x, y]] })
        arrive(s, u)
        updateVisibility(s, u.owner)
      }
    }
  } else if (u.hp <= 0) {
    note(s, u.owner, `${UNITS[u.type].name} padl v boji (${tn}).`, 'bad', x, y)
    note(s, t.owner, `${UNITS[t.type].name} odrazil útok (${an}).`, 'good', x, y)
    killUnit(s, u)
  }
  return true
}

// ---------------------------------------------------------------- zkušenosti a přezbrojení

export function xpLevel(u: Unit): number { return XP_LEVELS.filter(x => u.xp >= x).length }
/** Kolik povýšení si jednotka může vybrat. */
export function pendingPromos(u: Unit): number { return Math.max(0, Math.min(xpLevel(u), PROMO_IDS.length * PROMO_MAX) - u.promos.length) }
/** Kolikrát už jednotka dané povýšení má. */
export function promoCount(u: Unit, id: PromoId): number { return u.promos.filter(x => x === id).length }
/** Povýšení, která si jednotka ještě smí vybrat (každé nejvýš PROMO_MAX krát). */
export function promoChoices(u: Unit): PromoId[] { return PROMO_IDS.filter(id => promoCount(u, id) < PROMO_MAX) }

function gainXp(s: GameState, u: Unit, n: number): void {
  if (isCivilian(u) || !s.units.includes(u)) return
  const before = pendingPromos(u)
  u.xp += n
  if (pendingPromos(u) <= before) return
  const p = s.players[u.owner]
  if (p.human) { noteAct(s, p.id, `${UNITS[u.type].name} získal zkušenosti a čeká na povýšení.`, u.x, u.y, 1, 'good'); return }
  // Soupeři a krysáci volí sami.
  const pref: PromoId[] = UNITS[u.type].ranged ? ['drill', 'march', 'guard', 'medic'] : p.personality === 'defender' ? ['guard', 'drill', 'medic', 'march'] : ['drill', 'guard', 'medic', 'march']
  // Napřed každé povýšení jednou, teprve potom podruhé to nejžádanější.
  while (pendingPromos(u) > 0) promoteUnit(s, u, pref.find(x => !u.promos.includes(x)) ?? pref.find(x => promoCount(u, x) < PROMO_MAX)!)
}

/** Kolik pohybu stojí hráče výběr povýšení. */
export const PROMO_COST = 1
export const PROMO_NO_MOVES = 'Povýšení stojí bod pohybu a jednotka už v tomto tahu žádný nemá.'

export function promoteUnit(_s: GameState, u: Unit, id: PromoId): boolean {
  if (pendingPromos(u) <= 0 || promoCount(u, id) >= PROMO_MAX) return false
  u.promos.push(id)
  u.hp = Math.min(100, u.hp + 25)
  return true
}

/** Na co lze jednotku přezbrojit (podle technologií a surovin), nebo null. */
export function upgradeTarget(s: GameState, u: Unit): UnitId | null {
  const p = s.players[u.owner]
  // Rodová jednotka nestárne (sílí s věkem), takže se nepřezbrojuje.
  if (UNITS[u.type].nation === p.nation) return null
  for (const base of UNITS[u.type].upgrade ?? []) {
    const id = unitFor(p.nation, base)
    const d = UNITS[id]
    if (id === u.type || (d.tech && !hasTech(p, d.tech)) || (d.needs && resourceFree(s, u.owner, d.needs) <= 0)) continue
    return id
  }
  return null
}

export function upgradeCost(s: GameState, u: Unit): number {
  const t = upgradeTarget(s, u)
  if (!t) return 0
  // Šik a voj se přezbrojují celé, cena roste s počtem jednotek.
  return Math.ceil((Math.max(0, UNITS[t].cost - UNITS[u.type].cost) * 2 + 10) * (s.players[u.owner].nation === 'thal' ? KIN_RULES.otterBuy : 1)) * unitSize(u)
}

/** Proč přezbrojit nejde, nebo null. */
export function upgradeBlock(s: GameState, u: Unit): string | null {
  if (!upgradeTarget(s, u)) return 'Není na co přezbrojit.'
  if (s.tiles[idx(s, u.x, u.y)].owner !== u.owner) return 'Přezbrojit lze jen na vlastním území.'
  if (u.moves <= 0) return 'Jednotka už tento tah nemá pohyb.'
  if (s.players[u.owner].gold < upgradeCost(s, u)) return 'Nemáte dost žaludů.'
  return null
}

export function upgradeUnit(s: GameState, u: Unit): boolean {
  if (upgradeBlock(s, u)) return false
  s.players[u.owner].gold -= upgradeCost(s, u)
  u.type = upgradeTarget(s, u)!
  u.moves = 0; u.fortified = false
  emit({ e: 'sound', id: 'build' })
  return true
}

function noteOnce(s: GameState, pid: number, text: string, kind: Note['kind'], x?: number, y?: number): void {
  if (s.notes.some(n => n.pid === pid && n.turn === s.turn && n.text === text)) return
  note(s, pid, text, kind, x, y)
}

function captureCity(s: GameState, c: City, by: Unit): void {
  const old = c.owner
  log(s, by.owner, 'město', () => `dobyto ${c.name} (${lname(s, old)}), obyvatel ${c.pop}${c.capital ? ', hlavní město' : ''}; dobyla jednotka ${UNITS[by.type].name}`)
  // Město, o jehož osudu předchozí dobyvatel ještě nerozhodl, se mu nejdřív připíše.
  settleFates(s, c.fallen?.by ?? -1, c)
  const oldP = s.players[old], newP = s.players[by.owner]
  // Posádka i civilisté ve městě padnou.
  for (const o of unitsAt(s, c.x, c.y)) if (o.owner === old) killUnit(s, o)
  if (by.owner === barbId(s)) {
    // Krysáci města nedrží – vyplení je.
    c.hp = Math.floor(cityMaxHp(c) / 2)
    c.wallDmg = wallMax(c)
    const gone = c.pop > 1 ? 1 : 0
    if (gone) shrink(s, c, 1, 'raid')
    const loot = Math.min(oldP.gold, 40)
    oldP.gold -= loot
    assignWorkers(s, c)
    note(s, old, `Krysáci vyplenili ${c.name}! Ztratili jste ${loot}\u00a0žaludů${gone ? ` a\u00a0jednoho obyvatele, zbývá jich ${c.pop}` : ''}. Krysáci: „${ratVoice('raid', s.turn + c.x + c.y)}“`, 'bad', c.x, c.y)
    const last = s.notes[s.notes.length - 1]
    if (last && last.pid === old) last.act = true
    return
  }
  const wasState = !!c.state
  stateCaptured(s, c, by.owner)
  oakCityLost(s, c, by.owner)
  marvelCityLost(s, c, old, by.owner)
  c.owner = by.owner
  // Dobyté sídlo si bývalý majitel pamatuje; dobyvatele si všimnou i ostatní, pokud s poraženým sami neválčí.
  if (ATT.capture > 0 && !c.state && old !== barbId(s)) {
    shiftAttitude(s, old, by.owner, -ATT.capture, 'dobyté sídlo')
    for (const q of s.players) if (q.id !== old && q.id !== by.owner && q.alive && q.met.includes(by.owner) && q.met.includes(old) && !atWar(s, q.id, old) && (q.attitude[old] ?? 0) > ATT.loathe) shiftAttitude(s, q.id, by.owner, -Math.round(ATT.capture / 3), 'dobyvatel')
  }
  c.pop = Math.max(1, c.pop - 1)
  // Obráncům zbude čtvrtina; palisády a trnitý val zůstávají stát tak pobořené, jak je útok nechal.
  c.hp = Math.floor(cityMaxHp(c) * CAPTURE_HP)
  c.build = null; c.queue = []; c.prod = 0; c.food = 0
  delete c.seen
  // Při dobývání vezme část staveb za své: stojí dál, ale nefungují, dokud je nový majitel neopraví.
  // Palisády a trnitý val mají vlastní poškození, Velký sněm zůstává vždy celý.
  const hit = c.buildings.filter(b => b !== 'walls' && b !== 'bastion' && b !== 'wonder' && rand(s) < CAPTURE_RUIN)
  if (hit.length) {
    c.buildings = c.buildings.filter(b => !hit.includes(b))
    c.ruined = [...(c.ruined ?? []), ...hit]
    note(s, by.owner, `Při dobývání města ${c.name} byly poškozeny stavby: ${hit.map(b => buildingName(b, s.players[by.owner].nation)).join(', ')}. Opravíte je ve výrobě města za ${Math.round(REPAIR_COST * 100)} % ceny.`, 'info', c.x, c.y)
  }
  if (c.capital) {
    c.capital = false
    const next = citiesOf(s, old).sort((a, b) => b.pop - a.pop)[0]
    if (next) next.capital = true
  }
  if (!citiesOf(s, by.owner).some(o => o.capital)) c.capital = true
  // Dobyvatel získá jen pole, která město už mělo; další si musí zabrat kulturou.
  for (const t of s.tiles) if (t.city === c.id) t.owner = by.owner
  for (const o of s.cities) assignWorkers(s, o)
  const was: [number, number] = [by.x, by.y]
  by.x = c.x; by.y = c.y
  emit({ e: 'move', unit: by.id, owner: by.owner, path: [was, [c.x, c.y]] })
  emit({ e: 'capture', city: c.id, x: c.x, y: c.y, by: by.owner, from: oldP.id })
  const loot = Math.min(oldP.gold, 30 + c.pop * 8)
  oldP.gold -= loot; newP.gold += loot
  note(s, by.owner, `Dobyli jste město ${c.name}! Kořist: ${loot} žaludů.`, 'good', c.x, c.y)
  note(s, old, `Ztratili jste město ${c.name}!`, 'bad', c.x, c.y)
  // Hráč, kterému rod vzal sídlo, dostane okno s dobyvatelem (krysáci sídla neberou, plení je).
  if (!wasState && oldP.human && by.owner !== barbId(s)) s.popups.push({ pid: old, title: 'Sídlo padlo', text: c.name, fall: { by: by.owner, city: c.id } })
  noteAll(s, `${NATIONS[newP.nation].name} dobyli ${wasState ? `svobodný kmen ${c.name}` : `město ${c.name} (${NATIONS[oldP.nation].name})`}.`, 'war', c.x, c.y, { [old]: null, [by.owner]: null })
  pruneRoutes(s)
  updateVisibility(s, by.owner); updateVisibility(s, old)
  checkElimination(s, old)
  // Padlý svobodný kmen: počítač rozhodne hned, člověk dostane na výběr.
  stateFallen(s, c)
  checkVictory(s)
}

export function checkElimination(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p.alive || pid === barbId(s)) return
  if (citiesOf(s, pid).length > 0) return
  if (s.units.some(u => u.owner === pid && u.type === 'settler')) return
  p.alive = false
  for (const u of unitsOf(s, pid)) killUnit(s, u)
  for (const o of s.players) { o.war = o.war.filter(w => w !== pid) }
  p.war = []
  s.offers = s.offers.filter(o => o.from !== pid && o.to !== pid)
  noteAll(s, `Rod ${NATIONS[p.nation].name} byl vyhlazen.${voice(p.nation, 'epitaph') ? ` ${voice(p.nation, 'epitaph')}` : ''}`, 'war')
}

// ---------------------------------------------------------------- diplomacie

/** Diplomacie ve výzkumu (podle `TUNE.diploTech`): co která technologie rodu dovolí nabízet. */
export const DIPLO_TECH: Record<'embassy' | 'treaty', TechId> = { embassy: 'writing', treaty: 'law' }
/** Technologie, která rodu chybí k nabídce vyslanectví (`embassy`) nebo smlouvy o hranicích a spojenectví (`treaty`); null = smí. */
export function diploLock(p: Player, what: 'embassy' | 'treaty'): TechId | null {
  return TUNE.diploTech >= (what === 'embassy' ? 1 : 2) && !p.techs.includes(DIPLO_TECH[what]) ? DIPLO_TECH[what] : null
}

/** Platí mezi rody smlouva, kterou by válka porušila (čerstvý mír, spojenectví, otevřené hranice)? */
export function treatyBroken(s: GameState, a: number, b: number): boolean {
  const pa = s.players[a], pb = s.players[b]
  return s.turn < (pa.peaceUntil[b] ?? 0) || s.turn < (pa.pactUntil[b] ?? 0) || s.turn < (pb.pactUntil[a] ?? 0) || s.turn < (pa.openUntil?.[b] ?? 0) || tradesWith(s, a, b)
}

/**
 * Jak vyhlášení války rodu `b` změní vztahy ostatních k rodu `a`: seznam [rod, změna] pro okno před vyhlášením.
 * Počítá stejně jako `declareWar`.
 */
export function warFallout(s: GameState, a: number, b: number): { broke: boolean; list: [number, number][] } {
  const broke = ATT.betray > 0 && treatyBroken(s, a, b)
  const list: [number, number][] = []
  for (const q of s.players) {
    if (q.id === a || q.human || !q.alive || q.id === barbId(s)) continue
    let by = 0
    if (q.id === b) by = attitudeGain(q, ATT.war) - (broke ? ATT.betray : 0)
    else {
      if (broke && q.met.includes(a)) by -= Math.round(ATT.betray / 2)
      if (atWar(s, q.id, b)) { if (ATT.foeOfFoe && q.met.includes(a)) by += attitudeGain(q, ATT.foeOfFoe) }
      else if (s.turn < (q.pactUntil[b] ?? 0) || (q.attitude[b] ?? 0) >= 40) by += ATT.friendWar
      else if (ATT.warmonger && q.met.includes(a) && q.met.includes(b) && (q.attitude[b] ?? 0) > ATT.loathe) by -= ATT.warmonger
    }
    if (by) list.push([q.id, by])
  }
  return { broke, list }
}

/**
 * Replika vůdce za hlášením; rod vedený člověkem mluví stejně jako rod počítače. `foe` je rod, o kterém mluví
 * ke třetím stranám. Krysáci tu hlas nemají (válku nevyhlašují, vedou ji pořád).
 */
function said(s: GameState, p: Player, key: 'war' | 'warOn' | 'warNews' | 'peaceNews' | 'markNews', foe?: Player): string {
  const line = voice(p.nation, key, '', s.turn + p.id).replace('{foe}', foe ? NATIONS[foe.nation].name : '')
  return line ? ` ${NATIONS[p.nation].leader}: „${line}“` : ''
}

export function declareWar(s: GameState, a: number, b: number): void {
  if (a === b || atWar(s, a, b)) return
  const pa = s.players[a], pb = s.players[b]
  log(s, a, 'válka', () => `vyhlášena rodu ${lname(s, b)}`)
  log(s, b, 'válka', () => `vyhlásil ji rod ${lname(s, a)}`)
  pa.war.push(b); pb.war.push(a)
  pa.lastWarTurn = s.turn; pb.lastWarTurn = s.turn
  s.offers = s.offers.filter(o => !(o.from === a && o.to === b) && !(o.from === b && o.to === a))
  s.deals = s.deals.filter(d => !((d.seller === a && d.buyer === b) || (d.seller === b && d.buyer === a)))
  // Napadený si to pamatuje; kdo měl napadeného za přítele nebo spojence, toho útočníka taky nemá rád.
  const broke = ATT.betray > 0 && treatyBroken(s, a, b)
  pruneRoutes(s)
  shiftAttitude(s, b, a, ATT.war, 'vyhlášení války'); pb.pactUntil[a] = 0; pa.pactUntil[b] = 0
  if (broke) shiftAttitude(s, b, a, -ATT.betray, 'porušená smlouva')
  pa.openUntil[b] = 0; pb.openUntil[a] = 0
  if (hasEmbassy(s, a, b)) closeEmbassy(s, a, b, `${embassyWord().nom} se zavírá: jste ve válce.`)
  for (const q of s.players) {
    if (q.id === a || q.id === b || q.human || !q.alive || q.id === barbId(s)) continue
    if (broke && q.met.includes(a)) shiftAttitude(s, q.id, a, -Math.round(ATT.betray / 2), 'porušená smlouva')
    // Kdo s napadeným sám válčí, útočníka vítá; ostatním, kteří napadeného nemají v nenávisti, je útočník podezřelý.
    if (atWar(s, q.id, b)) { if (ATT.foeOfFoe && q.met.includes(a)) shiftAttitude(s, q.id, a, ATT.foeOfFoe, 'společný nepřítel'); continue }
    if (s.turn < (q.pactUntil[b] ?? 0) || (q.attitude[b] ?? 0) >= 40) { shiftAttitude(s, q.id, a, ATT.friendWar, 'napadení přítele'); log(s, q.id, 'vztah', () => `${lname(s, a)} napadli našeho přítele ${lname(s, b)} (${ATT.friendWar})`) }
    else if (ATT.warmonger && q.met.includes(a) && q.met.includes(b) && (q.attitude[b] ?? 0) > ATT.loathe) shiftAttitude(s, q.id, a, -ATT.warmonger, 'válečná pověst')
  }
  if (!pa.met.includes(b)) { pa.met.push(b); pb.met.push(a) }
  noteAll(s, `${NATIONS[pa.nation].name} vyhlásili válku rodu ${NATIONS[pb.nation].name}.${said(s, pa, 'warNews', pb)}`, 'war', undefined, undefined, {
    [b]: `${NATIONS[pa.nation].name} vám vyhlásili válku!${said(s, pa, 'war')}`,
    [a]: `Vyhlásili jste válku rodu ${NATIONS[pb.nation].name}.${said(s, pb, 'warOn')}`,
  })
  // Napadený hráč dostane okno s vůdcem, ať vyhlášení války nepřehlédne mezi zprávami.
  if (pb.human && pb.alive && a !== barbId(s)) s.popups.unshift({ pid: b, title: 'Válka', text: '', war: { by: a } })
  emit({ e: 'sound', id: 'war' })
}

export function makePeace(s: GameState, a: number, b: number): void {
  const pa = s.players[a], pb = s.players[b]
  log(s, a, 'mír', () => `uzavřen s rodem ${lname(s, b)}`)
  log(s, b, 'mír', () => `uzavřen s rodem ${lname(s, a)} (na jeho návrh)`)
  pa.war = pa.war.filter(w => w !== b); pb.war = pb.war.filter(w => w !== a)
  pa.peaceUntil[b] = s.turn + 12; pb.peaceUntil[a] = s.turn + 12
  s.offers = s.offers.filter(o => !(o.kind !== 'ally' && ((o.from === a && o.to === b) || (o.from === b && o.to === a))))
  shiftAttitude(s, b, a, ATT.peace, 'mír'); shiftAttitude(s, a, b, ATT.peace, 'mír')
  noteAll(s, `${NATIONS[pa.nation].name} a ${NATIONS[pb.nation].name} uzavřeli mír.${said(s, pa, 'peaceNews', pb)}`, 'info', undefined, undefined, {
    [a]: `Uzavřeli jste mír s rodem ${NATIONS[pb.nation].name}.`,
    [b]: `Uzavřeli jste mír s rodem ${NATIONS[pa.nation].name}.`,
  })
}

// ---------------------------------------------------------------- vztahy a hranice

/** Smlouva o otevřených hranicích platí tolik tahů. */
export const OPEN_TURNS = 20
/** Od jakého vztahu počítač otevře hranice. */
export const OPEN_AT = 15
/** Vztahy: postih za vyhlášení války, za válku s přítelem a za město založené těsně u cizího. */
export const ATT = {
  war: -50, friendWar: -15, settle: -10, settleDist: 6, border: -1, borderUnits: 2, decayEvery: 2, peace: 10, openAsk: 5, openRefuse: -3,
  /** Válečná pověst: o tolik klesne vztah každého rodu, který útočníka zná a napadeného nemá v nenávisti (0 = vypnuto). */
  warmonger: 10,
  /** Společný nepřítel: o tolik stoupne vztah rodu, který s napadeným sám válčí. */
  foeOfFoe: 5,
  /** Věrolomnost: válka přes platný mír, spojenectví nebo otevřené hranice; napadenému tolik navíc, ostatním polovina. */
  betray: 20,
  /** Dobyté sídlo: o tolik klesne vztah bývalého majitele k dobyvateli; ostatním, kteří dobyvatele znají a s poraženým neválčí, třetina. */
  capture: 9,
  /** 1 = dokud trvá válka, vztah se k výchozímu nevrací (křivda se nepromlčí). */
  warFreeze: 1,
  /** Zášť počítače: o kolik víc chce válku s rodem, který nenávidí (násobek šance při vztahu −50; 0 = vztah na chuť k válce nepůsobí). */
  hate: 2,
  /** Od jakého vztahu dolů se rodu na pověst napadeného nehledí (válečná pověst se nepočítá). */
  loathe: -15,
  /** Společný nepřítel: rod, který soupeře nenávidí aspoň takhle (kladné číslo = vztah −rally a horší), se proti němu spojí i s tím, ke komu je jen neutrální (0 = vypnuto). */
  rally: 25,
  /** Sousedství: o tolik výš se ustálí vztah k rodu, se kterým má rod pachovou značku; otevřené hranice přidají ještě polovinu (0 = vypnuto). */
  bond: 12,
}

/** Od jakého vztahu rod přijme spojenectví proti rodu `foe`: běžně 20, proti nenáviděnému (viz `ATT.rally`) stačí 0. */
export function allyBar(q: Player, foe: number): number {
  return ATT.rally > 0 && (q.attitude[foe] ?? 0) <= -ATT.rally ? 0 : 20
}

/** Vyslanectví: cena pro každou stranu, zlepšení vztahu, pod jakým vztahem nejde zřídit, kdy ho počítač vyhostí, dohled na hlavní město. */
export const EMBASSY_COST = 20
export const EMBASSY_ATT = 8
export const EMBASSY_MIN = -15
export const EMBASSY_EXPEL = -40
export const EMBASSY_SIGHT = 2
/** Výměna pohledu: kolik polí kolem každého města se odkryje; zlepšení vztahu. */
export const VIEW_RADIUS = 6
export const VIEW_ATT = 3

/** Jak se vyslanectví jmenuje a skloňuje: je to pachová značka (ženský rod). */
export function embassyWord(): { nom: string; acc: string; gen: string; made: string; expelled: string; expel: string } {
  return { nom: 'Pachová značka', acc: 'pachovou značku', gen: 'pachové značky', made: 'vytyčena', expelled: 'smyli', expel: 'Smýt značku' }
}

export function hasEmbassy(s: GameState, a: number, b: number): boolean { return !!s.players[a]?.embassy?.[b] }
/** Platí mezi rody spojenectví (pakt kterékoli strany)? */
export function allied(s: GameState, a: number, b: number): boolean {
  const pa = s.players[a], pb = s.players[b]
  return !!pa && !!pb && a !== b && (s.turn < (pa.pactUntil[b] ?? 0) || s.turn < (pb.pactUntil[a] ?? 0))
}

/** Zřídí vyslanectví: obě strany zaplatí, vztahy se zlepší. Ceny a souhlas kontroluje volající. */
export function openEmbassy(s: GameState, a: number, b: number): void {
  const pa = s.players[a], pb = s.players[b], w = embassyWord()
  pa.gold -= EMBASSY_COST; pb.gold -= EMBASSY_COST
  pa.embassy[b] = 1; pb.embassy[a] = 1
  shiftAttitude(s, a, b, EMBASSY_ATT, 'pachová značka'); shiftAttitude(s, b, a, EMBASSY_ATT, 'pachová značka')
  log(s, a, 'vztah', () => `vyslanectví s rodem ${lname(s, b)}`)
  log(s, b, 'vztah', () => `vyslanectví s rodem ${lname(s, a)}`)
  noteAll(s, `${NATIONS[pa.nation].name} a ${NATIONS[pb.nation].name} si zřídili vyslanectví.${said(s, pa, 'markNews', pb)}`, 'info', undefined, undefined, {
    [a]: `${w.nom} s rodem ${NATIONS[pb.nation].name} ${w.made} (−${EMBASSY_COST} žaludů). Vidíte jejich hlavní město a jejich vztahy k ostatním.`,
    [b]: `${w.nom} s rodem ${NATIONS[pa.nation].name} ${w.made} (−${EMBASSY_COST} žaludů). Vidíte jejich hlavní město a jejich vztahy k ostatním.`,
  })
  updateVisibility(s, a); updateVisibility(s, b)
}

/** Zruší vyslanectví mezi dvěma rody; `why` dostanou obě strany do zpráv. Ruší se s ním i otevřené hranice. */
export function closeEmbassy(s: GameState, a: number, b: number, why: string): void {
  const pa = s.players[a], pb = s.players[b]
  pa.embassy[b] = 0; pb.embassy[a] = 0
  pa.openUntil[b] = 0; pb.openUntil[a] = 0
  note(s, a, why, 'bad'); note(s, b, why, 'bad')
}

/** Výměna pohledu: oba rody uvidí města toho druhého a jejich okolí (jednorázově, jako prozkoumané). */
export function exchangeView(s: GameState, a: number, b: number): void {
  const pa = s.players[a], pb = s.players[b]
  for (const [me, they] of [[pa, pb], [pb, pa]]) {
    const n = s.W * s.H
    if (me.explored.length !== n) me.explored = new Array(n).fill(0)
    for (const c of s.cities) if (c.owner === they.id) for (const [x, y] of tilesWithin(s, c.x, c.y, VIEW_RADIUS)) me.explored[idx(s, x, y)] = 1
  }
  pa.viewed[b] = 1; pb.viewed[a] = 1
  shiftAttitude(s, a, b, VIEW_ATT, 'výměna pohledu'); shiftAttitude(s, b, a, VIEW_ATT, 'výměna pohledu')
  log(s, a, 'vztah', () => `výměna pohledu na města s rodem ${lname(s, b)}`)
  log(s, b, 'vztah', () => `výměna pohledu na města s rodem ${lname(s, a)}`)
  note(s, a, `Výměna pohledu s rodem ${NATIONS[pb.nation].name}: vidíte polohu jejich měst a okolí do ${VIEW_RADIUS} polí.`, 'good')
  note(s, b, `Výměna pohledu s rodem ${NATIONS[pa.nation].name}: vidíte polohu jejich měst a okolí do ${VIEW_RADIUS} polí.`, 'good')
  emit({ e: 'sound', id: 'quest' })
}

/** Výchozí vztah rodu s danou povahou k ostatním; k němu se vztah časem vrací. */
export function attitudeBase(personality: Player['personality']): number {
  if (personality === 'human' || personality === 'barbarian') return 0
  const k = PERSONAS[personality as PersonaId]
  if (!k) return 0
  return k.martial ? -10 : personality === 'expansionist' ? 0 : 5
}

/** Kde se vztah rodu `p` k rodu `to` časem ustálí: výchozí vztah podle povahy, výš se sousedem, se kterým má pachovou značku a otevřené hranice. */
export function attitudeRest(s: GameState, p: Player, to: number): number {
  const base = attitudeBase(p.personality)
  if (!ATT.bond || atWar(s, p.id, to)) return base
  return base + (hasEmbassy(s, p.id, to) ? ATT.bond : 0) + (s.turn < (p.openUntil?.[to] ?? 0) ? Math.round(ATT.bond / 2) : 0)
}

/**
 * Změní vztah rodu `who` k rodu `to`. Lidský hráč ani krysáci vztahy v bodech nemají.
 * Výbojné povahy si dobré skutky pamatují méně: kladná změna se jim krátí na tři čtvrtiny.
 */
export function shiftAttitude(s: GameState, who: number, to: number, by: number, why = ''): void {
  const p = s.players[who]
  if (!p || p.human || who === to || who === barbId(s) || to === barbId(s)) return
  const gain = attitudeGain(p, by)
  p.attitude[to] = Math.max(-100, Math.min(100, (p.attitude[to] ?? 0) + gain))
  if (!why || !gain) return
  // Paměť vztahů: posledních pár důvodů, stejný důvod po sobě se sčítá.
  const list = ((p.memo ??= {})[to] ??= [])
  const last = list[list.length - 1]
  if (last && last.why === why) { last.by += gain; last.t = s.turn } else list.push({ t: s.turn, by: gain, why })
  if (list.length > MEMO_MAX) list.splice(0, list.length - MEMO_MAX)
}
/** Kolik důvodů si rod o druhém pamatuje. */
export const MEMO_MAX = 6

/** O kolik se rodu `p` vztah skutečně změní, když dostane změnu `by` (výbojné povahy kladnou krátí na tři čtvrtiny). */
export function attitudeGain(p: Player, by: number): number {
  return by > 0 && PERSONAS[p.personality as PersonaId]?.martial ? Math.max(1, Math.round(by * 0.75)) : by
}

/** Platí mezi dvěma rody smlouva o otevřených hranicích (nebo spojenectví, které hranice otevírá samo)? */
export function openBorders(s: GameState, a: number, b: number): boolean {
  const pa = s.players[a], pb = s.players[b]
  if (!pa || !pb) return false
  return s.turn < (pa.openUntil?.[b] ?? 0) || allied(s, a, b)
}

/**
 * Smí jednotka vstoupit na pole podle hranic? Na území cizího rodu se v míru vstupuje jen s otevřenými hranicemi.
 * Civilní jednotky (stěhovaví, hrabáči, kupci) a zvědové projdou vždy; území krysáků a svobodných kmenů je volné.
 * Vrací majitele zavřeného území, nebo -1.
 */
export function closedBorder(s: GameState, u: Unit, i: number): number {
  const o = s.tiles[i].owner
  if (o < 0 || o === u.owner || o === barbId(s) || u.owner === barbId(s)) return -1
  if (isCivilian(u) || u.type === 'scout') return -1
  if (atWar(s, u.owner, o) || openBorders(s, u.owner, o)) return -1
  return o
}

/** Uzavře smlouvu o otevřených hranicích mezi dvěma rody. */
export function signOpenBorders(s: GameState, a: number, b: number): void {
  const until = s.turn + OPEN_TURNS
  s.players[a].openUntil[b] = until; s.players[b].openUntil[a] = until
  log(s, a, 'hranice', () => `otevřené s rodem ${lname(s, b)} do tahu ${until}`)
  log(s, b, 'hranice', () => `otevřené s rodem ${lname(s, a)} do tahu ${until}`)
  noteAll(s, `${NATIONS[s.players[a].nation].name} a ${NATIONS[s.players[b].nation].name} si otevřeli hranice.`, 'info', undefined, undefined, {
    [a]: `Hranice s rodem ${NATIONS[s.players[b].nation].name} jsou otevřené na ${OPEN_TURNS} tahů.`,
    [b]: `Hranice s rodem ${NATIONS[s.players[a].nation].name} jsou otevřené na ${OPEN_TURNS} tahů.`,
  })
}

/** Nejbližší pole, kam smí jednotka ustoupit ze zavřeného území (volné, průchozí, mimo cizí hranice). */
function exitTile(s: GameState, u: Unit): number {
  for (let r = 1; r <= 12; r++) {
    let best = -1, bd = Infinity
    for (const [x, y] of tilesWithin(s, u.x, u.y, r)) {
      if (hexDist(u.x, u.y, x, y) !== r) continue
      const i = idx(s, x, y), t = s.tiles[i]
      if (!canEnterTile(s, u, t) || closedBorder(s, u, i) >= 0) continue
      if (cityAt(s, x, y) && cityAt(s, x, y)!.owner !== u.owner) continue
      if (unitsAt(s, x, y).some(o => o.owner !== u.owner || slotOf(o) === slotOf(u))) continue
      // Přednost má vlastní území, pak pole nejblíž vlastnímu městu.
      const near = citiesOf(s, u.owner).reduce((m, c) => Math.min(m, hexDist(c.x, c.y, x, y)), 99)
      const d = (t.owner === u.owner ? 0 : 50) + near
      if (d < bd) { bd = d; best = i }
    }
    if (best >= 0) return best
  }
  return -1
}

/** Jednotky, které stojí na zavřeném cizím území (skončila smlouva, uzavřel se mír, hranice se rozrostly), ho opustí. */
export function evictUnits(s: GameState, pid: number): void {
  const out = new Set<number>()
  for (const u of unitsOf(s, pid)) {
    const o = closedBorder(s, u, idx(s, u.x, u.y))
    if (o < 0) continue
    const to = exitTile(s, u)
    if (to < 0) continue
    stopUnit(u); u.fortified = false; u.sleep = false
    if (u.escort !== undefined) delete u.escort
    u.x = to % s.W; u.y = (to / s.W) | 0
    out.add(o)
  }
  if (!out.size) return
  updateVisibility(s, pid)
  if (s.players[pid].human) note(s, pid, `Vaše vojsko opustilo území rodu ${[...out].map(o => NATIONS[s.players[o].nation].name).join(', ')}: hranice jsou zavřené. Projít smíte po smlouvě o otevřených hranicích nebo ve válce.`, 'info')
}

/** Postih ve vztazích za cizí vojsko u hranic rodu `pid` (za každý jeho tah). */
function borderTension(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (p.human || pid === barbId(s)) return
  const count = new Map<number, number>()
  for (const u of s.units) {
    if (u.owner === pid || u.owner === barbId(s) || isCivilian(u) || u.type === 'scout' || !p.met.includes(u.owner)) continue
    if (atWar(s, pid, u.owner) || openBorders(s, pid, u.owner)) continue
    const i = idx(s, u.x, u.y)
    // Posádka na vlastní půdě nikoho neohrožuje; počítá se vojsko mimo domov na dosah hranic.
    if (s.tiles[i].owner === u.owner) continue
    const touches = s.tiles[i].owner === pid || neighbors(s, u.x, u.y).some(([x, y]) => s.tiles[idx(s, x, y)].owner === pid)
    if (touches) count.set(u.owner, (count.get(u.owner) ?? 0) + unitSize(u))
  }
  for (const [o, n] of count) if (n >= ATT.borderUnits) shiftAttitude(s, pid, o, ATT.border, 'vojsko u hranic')
}

/** Město založené těsně u cizího rodu zhorší jeho vztah k zakladateli. */
function settleTension(s: GameState, c: City): void {
  const hit = new Set<number>()
  for (const o of s.cities) if (o.owner !== c.owner && !o.state && o.owner !== barbId(s) && hexDist(o.x, o.y, c.x, c.y) <= ATT.settleDist) hit.add(o.owner)
  for (const q of hit) {
    shiftAttitude(s, q, c.owner, ATT.settle, 'sídlo u hranic')
    if (!s.players[q].human) log(s, q, 'vztah', () => `${lname(s, c.owner)} založili ${c.name} těsně u našich hranic (${ATT.settle})`)
  }
}

/** Vztahy po tahu rodu: návrat k výchozímu vztahu podle povahy, obchod je zlepšuje, vojsko u hranic kazí, konec smluv. */
function tickRelations(s: GameState, pid: number): void {
  const p = s.players[pid]
  for (const q of s.players) {
    if (q.id === pid || q.id === barbId(s)) continue
    if (p.openUntil[q.id] === s.turn) {
      note(s, pid, `Smlouva o otevřených hranicích s rodem ${NATIONS[q.nation].name} skončila.`, 'info')
      log(s, pid, 'hranice', () => `smlouva s rodem ${lname(s, q.id)} skončila`)
    }
  }
  if (p.human) return
  for (const q of s.players) if (q.id !== pid && hasEmbassy(s, pid, q.id) && (p.attitude[q.id] ?? 0) <= EMBASSY_EXPEL) {
    log(s, pid, 'vztah', () => `vyhoštěno vyslanectví rodu ${lname(s, q.id)} (vztah ${p.attitude[q.id]})`)
    closeEmbassy(s, pid, q.id, `${NATIONS[p.nation].name} ${embassyWord().expelled} ${embassyWord().acc}: vztah klesl příliš nízko.`)
  }
  borderTension(s, pid)
  if (s.turn % ATT.decayEvery !== 0) return
  for (const q of s.players) {
    if (q.id === pid || q.id === barbId(s) || !q.alive) continue
    const a = p.attitude[q.id] ?? 0
    // Ve válce se křivda nepromlčí: vztah se k výchozímu nevrací, dokud se bojuje.
    const rest = attitudeRest(s, p, q.id)
    const frozen = ATT.warFreeze > 0 && a < rest && atWar(s, pid, q.id)
    if (!frozen) p.attitude[q.id] = a + (a > rest ? -1 : a < rest ? 1 : 0)
    if (s.deals.some(d => (d.seller === pid && d.buyer === q.id) || (d.buyer === pid && d.seller === q.id))) shiftAttitude(s, pid, q.id, 1, 'obchod')
    if (s.turn % 4 === 0 && routesBetween(s, pid, q.id) > 0) shiftAttitude(s, pid, q.id, 1, 'obchodní stezka')
  }
}

export function militaryPower(s: GameState, pid: number): number {
  let v = 0
  for (const u of s.units) if (u.owner === pid && !isCivilian(u)) { const d = UNITS[u.type]; v += Math.max(d.str, d.ranged ?? 0) * uniqueScale(s.players[pid], u.type) * (FORMATION[unitSize(u)] ?? 1) * (0.4 + 0.6 * u.hp / 100) }
  return v
}

// ---------------------------------------------------------------- šik a voj

/** Kolik jednotek je ve spojení: 1 = samostatná, 2 = šik, 3 = voj. */
export const unitSize = (u: Unit): number => u.size ?? 1
/** Násobek síly šiku a voje. */
export const FORMATION = [1, 1, 1.5, 1.9]
/** O kolik líp se brání šik či voj hoplítů. */
export const HOPLITE_FORMATION = 0.25
/** Jméno spojení: u pozemních jednotek šik a voj, u plavidel (`naval`) flotila a vorstvo. */
export const formationName = (n: number, naval = false): string => n === 3 ? (naval ? 'Vorstvo' : 'Voj') : n === 2 ? (naval ? 'Flotila' : 'Šik') : ''
/** Počet jednotek včetně těch spojených (pro žold, suroviny a velikost vojska). */
export const headcount = (units: Unit[]): number => units.reduce((a, u) => a + unitSize(u), 0)

function mergeable(u: Unit): boolean {
  const d = UNITS[u.type]
  // Spojují se i plavidla (flotila a vorstvo); stroje, jednotky Kláda, zvědi a civilisté ne.
  return !d.civilian && !d.siege && !d.engine && u.type !== 'scout'
}

/** Proč se jednotka `u` nemůže připojit k jednotce `to`, nebo null. */
export function mergeBlock(s: GameState, u: Unit, to: Unit): string | null {
  if (u === to || u.owner !== to.owner) return 'Spojit lze jen dvě vlastní jednotky.'
  if (!mergeable(u) || !mergeable(to)) return 'Spojovat se smí jen pěchota, rychlí útočníci, střelci a plavidla.'
  if (u.type !== to.type) return 'Spojit lze jen jednotky stejného druhu.'
  if (hexDist(u.x, u.y, to.x, to.y) !== 1) return 'Jednotky musí stát vedle sebe.'
  if (isEmbarked(s, u) || isEmbarked(s, to)) return 'Na vodě se spojit nelze.'
  const n = unitSize(u) + unitSize(to)
  if (n > 3) return isNaval(u) ? 'Ve vorstvu mohou být nejvýš tři plavidla.' : 'Ve voji mohou být nejvýš tři jednotky.'
  // Plavidla se učí plout pohromadě s mořeplaveckými technologiemi téhož stupně, jako má pozemní vojsko.
  const naval = isNaval(u)
  const need: TechId = naval ? (n === 3 ? 'shipbuilding' : 'navigation') : n === 3 ? 'armory' : 'tactics'
  if (!hasTech(s.players[u.owner], need)) return `${formationName(n, naval)} vyžaduje technologii ${TECHS[need].name}.`
  if (u.moves <= 0) return 'Jednotka už v tomto tahu nemá pohyb.'
  return null
}

/** Jednotky, ke kterým se `u` může hned připojit. */
export function mergeTargets(s: GameState, u: Unit): Unit[] {
  if (!mergeable(u)) return []
  return s.units.filter(o => o.owner === u.owner && o !== u && o.type === u.type && hexDist(o.x, o.y, u.x, u.y) === 1 && !mergeBlock(s, u, o))
}

/** Jednotka `u` vejde do jednotky `to`: vznikne šik nebo voj na poli `to`. Životy se zprůměrují, zkušenosti se berou od zkušenější. */
export function mergeUnits(s: GameState, u: Unit, to: Unit): boolean {
  if (mergeBlock(s, u, to)) return false
  const a = unitSize(u), b = unitSize(to)
  to.hp = Math.max(1, Math.round((u.hp * a + to.hp * b) / (a + b)))
  if (u.xp > to.xp) { to.xp = u.xp; to.promos = u.promos.slice(); to.vet = u.vet }
  to.size = a + b
  to.moves = 0; to.fortified = false; to.sleep = false
  clearOrders(to); stopUnit(to)
  for (const o of s.units) if (o.escort === u.id) delete o.escort
  const i = s.units.indexOf(u)
  if (i >= 0) s.units.splice(i, 1)
  return true
}

/** Volná sousední pole, kam se mohou jednotky při rozdělení rozestoupit. */
function splitSpots(s: GameState, u: Unit): [number, number][] {
  return neighbors(s, u.x, u.y).filter(([x, y]) => {
    const t = s.tiles[idx(s, x, y)]
    // Plavidlo se rozestupuje po vodě, kam smí plout; pozemní jednotka po průchozí souši.
    if (isNaval(u) ? !canEnterTile(s, u, t) : !TERRAIN[t.t].passable) return false
    if (t.owner !== u.owner && t.owner !== -1) return false
    const c = cityAt(s, x, y)
    if (c && c.owner !== u.owner) return false
    return !unitsAt(s, x, y).some(o => o.owner !== u.owner || slotOf(o) === 'mil')
  })
}

/** Proč šik či voj nejde rozdělit, nebo null. */
export function splitBlock(s: GameState, u: Unit): string | null {
  if (unitSize(u) < 2) return 'Jednotka není spojená.'
  // Plavidla se smějí rozdělit i na volném moři, které nikomu nepatří.
  const owner = s.tiles[idx(s, u.x, u.y)].owner
  if (owner !== u.owner && !(isNaval(u) && owner === -1)) return 'Rozdělit lze jen na vlastním území.'
  if (isEmbarked(s, u)) return 'Na vodě se rozdělit nelze.'
  if (splitSpots(s, u).length < unitSize(u) - 1) return 'Vedle není dost volných polí.'
  return null
}

/** Rozdělí šik či voj: jednotky se rozestoupí na sousední pole, každá se stejnými životy a zkušenostmi. */
export function splitUnit(s: GameState, u: Unit): boolean {
  if (splitBlock(s, u)) return false
  const spots = splitSpots(s, u).slice(0, unitSize(u) - 1)
  delete u.size
  clearOrders(u); stopUnit(u)
  u.moves = 0
  for (const [x, y] of spots) {
    const n = makeUnit(s, u.owner, u.type, x, y, u.vet)
    n.hp = u.hp; n.xp = u.xp; n.promos = u.promos.slice(); n.moves = 0
    emit({ e: 'spawn', unit: n.id, x, y })
  }
  updateVisibility(s, u.owner)
  return true
}

// ---------------------------------------------------------------- skóre a vítězství

/** Body do skóre za dobyté město (navíc k běžným bodům za město) a za bod síly vojska. */
export const SCORE_CONQUEST = 20
export const SCORE_ARMY = 0.3
export function score(s: GameState, pid: number): number {
  const p = s.players[pid]
  let v = p.techs.length * 6 + (p.empire ?? 0) * 3 + p.traditions.length * 5 + p.era * 8
  for (const c of citiesOf(s, pid)) v += 12 + c.pop * 4 + c.buildings.length * 3 + (c.buildings.includes('wonder') ? 60 : 0)
  for (const t of s.tiles) if (t.owner === pid) v += 0.5
  // Válečná cesta se počítá také: dobytá města a síla vojska.
  v += citiesOf(s, pid).filter(c => c.founder !== pid && !c.state).length * SCORE_CONQUEST + militaryPower(s, pid) * SCORE_ARMY
  const m = s.mission
  v += (p.questCamps ? 20 : 0) + (p.questCities ? 20 : 0) + (m.questRuins && m.ruinsBy === pid ? 25 : 0)
  // Projekt Starý dub: každý stupeň vlastního stromu a každé sídlo srovnané se zemí obřím žaludem.
  const tree = s.oaks?.find(o => o.owner === pid)
  v += (tree ? tree.stage * OAK.scoreStage : 0) + (p.razedCities ?? 0) * OAK.scoreRaze
  // Divy hvozdu: body má ten, kdo div právě drží (majitel pole), i když je vypleněný.
  v += marvelsOf(s, pid).length * MARVEL.score
  return Math.round(v)
}

/**
 * Posádka Dubové tvrze (scénář Dubová tvrz), dokud patří strážcům: jedna jednotka ve městě a dvě až čtyři kolem něj.
 * Chybějící se doplní, slabší se přezbrojí podle toho, jak daleko je svět – město tak nejde vzít ani hned na začátku, ani zadarmo později.
 */
export function throneGuards(s: GameState): void {
  const barb = barbId(s)
  const c = s.cities.find(o => o.throne && o.owner === barb)
  if (!c) return
  const majors = s.players.filter(q => q.alive && q.id !== barb)
  const era = Math.floor(majors.reduce((a, q) => a + q.era, 0) / Math.max(1, majors.length))
  const type: UnitId = era >= 4 ? 'manatarms' : era >= 2 ? 'swordsman' : 'spearman'
  const ring = 2 + Math.floor(era / 2)
  const spots: [number, number][] = [[c.x, c.y], ...neighbors(s, c.x, c.y).filter(n => TERRAIN[s.tiles[idx(s, n[0], n[1])].t].passable && !isWater(s.tiles[idx(s, n[0], n[1])])).filter((_, k) => k % 2 === 0)]
  let have = 0
  for (const [x, y] of spots.slice(0, 1 + ring)) {
    const here = unitsAt(s, x, y)
    const g = here.find(u => u.owner === barb && !isCivilian(u))
    if (g) {
      // Stráž na místě: přezbrojit, je-li zastaralá, a doléčit.
      if (UNITS[g.type].str < UNITS[type].str) g.type = type
      g.hp = Math.min(100, g.hp + 30); have++
    } else if (!here.length) {
      const u = makeUnit(s, barb, type, x, y)
      u.home = idx(s, x, y); u.fortified = true; u.moves = 0; have++
    }
  }
  log(s, barb, 'stav', () => `stráž Dubové tvrze: ${have} jednotek (${UNITS[type].name})`)
}

/** Kolik tahů je třeba držet většinu cizích sídel k vítězství dobytím. */
export const CONQUEST_TURNS = 5
/** Kolik tahů je třeba udržet město se Velkým sněmem. */
export const WONDER_TURNS = 15
/** Město, kde stojí Velký sněm. */
export function wonderCity(s: GameState): City | null { return s.cities.find(c => c.buildings.includes('wonder')) ?? null }
/** Kolik tahů zbývá držiteli sněmu do vítězství (null = sněm nestojí). */
export function wonderLeft(s: GameState): number | null {
  // Dokud sněm drží strážci Dubové tvrze (hráč krysáků), žádný odpočet neběží.
  return s.mission.wonderBy >= 0 && s.mission.wonderBy !== barbId(s) ? Math.max(0, WONDER_TURNS - (s.turn - (s.mission.wonderSince ?? s.turn))) : null
}

/** Původní sídelní města soupeřů hráče `pid`: kolik jich je a kolik jich hráč drží. */
export function seatCount(s: GameState, pid: number): { held: number; need: number; total: number } {
  const seats = s.cities.filter(c => c.seat >= 0 && c.seat !== pid)
  // Sídla rozstřílená obřím žaludem se počítají dál: tomu, kdo je zničil, jako dobytá.
  const gone = (s.razed ?? []).filter(r => r.seat !== pid)
  const n = seats.length + gone.length
  const need = TUNE.seatNeed === 'third' ? Math.max(1, Math.ceil(n / 3)) : TUNE.seatNeed === 'half' ? Math.max(1, Math.ceil(n / 2)) : Math.floor(n / 2) + 1
  return { held: seats.filter(c => c.owner === pid).length + gone.filter(r => r.by === pid).length, need, total: n }
}

function holdsMajority(s: GameState, pid: number): boolean {
  const own = s.cities.find(c => c.seat === pid)
  if (!own || own.owner !== pid) return false
  const n = seatCount(s, pid)
  return n.total > 0 && n.held >= n.need
}

function conquered(s: GameState, w: Player): void {
  const sc = SCENARIOS[s.scenario], name = NATIONS[w.nation].name
  s.over = w.human
    ? { won: true, winner: w.id, kind: 'conquest', title: 'Vítězství – dobytí', text: `Sídla vašich soupeřů padla. ${sc.name} má jediného vládce a ${name} píší jeho zákony.`, other: `Sídla soupeřů padla. ${sc.name} má jediného vládce a zákony tu píší ${name}.` }
    : { won: false, winner: w.id, kind: 'defeat', title: 'Porážka', text: `Sídla rodů padla. ${sc.name} má jediného vládce a zákony tu píší ${name}.` }
}

export function checkVictory(s: GameState): void {
  if (s.over) return
  const majors = s.players.filter(p => p.id !== barbId(s))
  const sc = SCENARIOS[s.scenario]
  const nm = (p: Player) => NATIONS[p.nation].name
  // Div: kdo dostaví Velký sněm a udrží jeho město WONDER_TURNS tahů, vyhrává. Dobytím města přechází sněm na dobyvatele.
  const temple = s.mission.wonderBy >= 0 ? wonderCity(s) : null
  if (s.mission.wonderBy >= 0 && !temple) { s.mission.wonderBy = -1; delete s.mission.wonderSince }
  if (temple && temple.owner !== s.mission.wonderBy) {
    const was = s.players[s.mission.wonderBy], now = s.players[temple.owner]
    s.mission.wonderBy = now.id; s.mission.wonderSince = s.turn
    for (const o of s.players) if (o.human && o.alive && o.id !== now.id) s.popups.push({ pid: o.id, title: 'Velký sněm změnil pána', text: '', wonder: { by: now.id, taken: true } })
    noteAll(s, `${nm(now)} dobyli ${temple.name} a zmocnili se Velkého sněmu! Udrží-li město ${WONDER_TURNS} tahů, zvítězí.`, 'war', temple.x, temple.y, { [now.id]: `Velký sněm je váš! Udržte ${temple.name} ${WONDER_TURNS} tahů a zvítězíte.`, [was.id]: `Přišli jste o ${temple.name} i o Velký sněm. Získejte město zpět, než ${nm(now)} zvítězí.` })
  }
  // Strážci Dubové tvrze nevítězí: odpočet začne, až město dobude některý rod.
  const guarded = s.mission.wonderBy === barbId(s)
  if (guarded) delete s.mission.wonderSince
  if (temple && !guarded && s.mission.wonderSince === undefined) s.mission.wonderSince = s.turn
  if (temple && !guarded && s.turn - s.mission.wonderSince! >= WONDER_TURNS) {
    const w = s.players[s.mission.wonderBy]
    const lost = `${nm(w)} udrželi Velký sněm ${WONDER_TURNS} tahů. Kraj se klaní jinému rodu.`
    s.over = w.human
      ? { won: true, winner: w.id, kind: 'wonder', title: 'Vítězství – Velký sněm', text: `${sc.over} se rozzářil Velký sněm. Poutníci ze všech krajů se klaní vaší moudrosti a ${nm(w)} vejdou do dějin jako dědicové starého hvozdu.`, other: lost }
      : { won: false, winner: w.id, kind: 'defeat', title: 'Porážka', text: lost }
    s.over.how = 'wonder'
    return
  }
  // Rod bez měst i stěhovavých vypadává (i počítačový: jinak by vyhlazení nikdy nepřišlo); hra končí, když nezbývá žádný člověk.
  for (const h of majors) checkElimination(s, h.id)
  const alive = humans(s)
  // (Hra bez lidí – simulace počítač proti počítači – tímhle nekončí.)
  if (!alive.length && majors.some(p => p.human)) {
    s.over = { won: false, winner: -1, kind: 'defeat', title: 'Porážka', text: 'Vaše poslední město padlo. Kronikáři o vašem rodu napíší jen krátkou poznámku.' }
    return
  }
  // Poslední rod na mapě vítězí hned.
  const standing = majors.filter(p => p.alive)
  if (standing.length === 1 && s.cities.some(c => c.owner === standing[0].id)) { conquered(s, standing[0]); s.over!.how = 'conquest'; return }
  if (TUNE.lastStanding) return
  // Dobytí: rod drží vlastní sídlo a nadpoloviční většinu cizích sídelních měst po CONQUEST_TURNS tahů.
  const holder = majors.find(p => p.alive && holdsMajority(s, p.id))
  if (!holder) {
    if (s.conquest) noteAll(s, `${nm(s.players[s.conquest.by])} přišli o většinu sídelních měst. Odpočet dobytí končí.`, 'info', undefined, undefined, { [s.conquest.by]: 'Přišli jste o většinu sídelních měst. Odpočet dobytí končí.' })
    s.conquest = null
  } else if (s.conquest?.by !== holder.id) {
    s.conquest = { by: holder.id, since: s.turn }
    noteAll(s, `${nm(holder)} drží většinu sídelních měst! Udrží-li je ${CONQUEST_TURNS} tahů, zvítězí dobytím.`, 'war', undefined, undefined, { [holder.id]: `Držíte většinu sídelních měst. Udržte je ${CONQUEST_TURNS} tahů a zvítězíte dobytím.` })
  } else if (s.turn - s.conquest.since >= TUNE.conquestTurns) { conquered(s, holder); s.over!.how = 'conquest'; return }
  if (s.turn > s.maxTurns) {
    // Sláva: nejvyšší skóre; při shodě má přednost lidský hráč.
    const rank = majors.filter(p => p.alive).map(r => ({ r, v: score(s, r.id) })).sort((a, b) => b.v - a.v || Number(b.r.human) - Number(a.r.human) || a.r.id - b.r.id)
    const top = rank[0], next = rank[1]
    const lost = (v: number) => `Čas vypršel. ${nm(top.r)} vás zastínili (skóre ${top.v} proti vašim ${v}) a Starý dub připadl jim.`
    if (top.r.human) {
      s.over = { won: true, winner: top.r.id, kind: 'score', title: 'Vítězství – nejslavnější rod', text: `Po ${s.maxTurns} letech soupeření je váš rod nejmocnější ${sc.inPlace} (skóre ${top.v}${next ? ` proti ${next.v}` : ''}). Rada starších vám svěřuje Starý dub.`, other: `Čas vypršel. ${nm(top.r)} vás zastínili (skóre ${top.v}) a Starý dub připadl jim.` }
    } else {
      s.over = { won: false, winner: top.r.id, kind: 'defeat', title: 'Porážka', text: lost(Math.max(...alive.map(h => score(s, h.id)))) }
    }
    s.over.how = 'score'
  }
}

// ---------------------------------------------------------------- tah

export function unitMaxMoves(u: Unit): number { return UNITS[u.type].move }

/** Začátek tahu hráče: obnova pohybu, pokračování v cestě. */
export function beginTurn(s: GameState, pid: number): void {
  for (const u of unitsOf(s, pid)) { u.moves = maxMoves(s, u); u.attacked = false; u.skip = false; delete u.moved; delete u.fortWait }
  if (pid !== barbId(s)) evictUnits(s, pid)
  fellOaks(s, pid)
  // Včasné varování: nepřítel, kterého hráč vidí do tří polí od svého města.
  if (s.players[pid].human) for (const c of citiesOf(s, pid)) {
    const foes = s.units.filter(o => !isCivilian(o) && atWar(s, pid, o.owner) && hexDist(o.x, o.y, c.x, c.y) <= 3 && !!s.players[pid].visible[idx(s, o.x, o.y)])
    if (!foes.length) continue
    const near = foes.sort((a, b) => hexDist(a.x, a.y, c.x, c.y) - hexDist(b.x, b.y, c.x, c.y))[0]
    const who = [...new Set(foes.map(o => NATIONS[s.players[o.owner].nation].name))].join(', ')
    noteAct(s, pid, `${who} u města ${c.name}: ${foes.length === 1 ? 'nepřátelská jednotka' : `nepřátelských jednotek ${foes.length}`} na dohled.`, near.x, near.y, 4, 'war')
  }
  // Co města ztratila, zatímco táhli ostatní.
  for (const c of citiesOf(s, pid)) {
    const lost = (c.seen ?? 0) - cityTotal(c)
    if (lost > 0 && s.players[pid].human) {
      const w = cityWalls(c), wm = wallMax(c)
      note(s, pid, `${c.name} bylo napadeno a ztratilo ${lost} bodů obrany. Obránci ${c.hp} / ${cityMaxHp(c)}${wm ? `, palisády ${w} / ${wm}` : ''}.`, 'bad', c.x, c.y)
    }
    delete c.seen
  }
  updateLinks(s)
  updateVisibility(s, pid)
  if (s.players[pid].human) {
    for (const u of unitsOf(s, pid)) {
      // Spící jednotku probudí nepřítel na dohled.
      // Budí jen nepřítel, kterého hráč opravdu vidí – a hráč se dozví proč.
      if (u.thaw && (!u.sleep || !iceBound(s, u))) {
        // Spánek do jara: led povolil, plavidlo se hlásí o rozkaz.
        if (u.sleep) { u.sleep = false; note(s, pid, `${UNITS[u.type].name}: led povolil, plavidlo čeká na rozkaz.`, 'info', u.x, u.y) }
        delete u.thaw
      }
      if (u.sleep && enemySeen(s, u, 2)) { u.sleep = false; delete u.thaw; note(s, pid, `${UNITS[u.type].name} se probudil: nepřítel je na dohled.`, 'info', u.x, u.y) }
      // Opevnění do uzdravení: zdravá jednotka (nebo ta, ke které se blíží nepřítel) se hlásí o nový rozkaz.
      if (u.heal) {
        if (!u.fortified) delete u.heal
        else if (u.hp >= 100 || enemySeen(s, u, 2)) {
          const healed = u.hp >= 100
          u.fortified = false; delete u.fortWait; delete u.heal
          note(s, pid, healed ? `${UNITS[u.type].name} je zase zdravý a čeká na rozkaz.` : `${UNITS[u.type].name} přerušil léčení: nepřítel je na dohled (${u.hp} životů).`, 'info', u.x, u.y)
        }
      }
      if (!u.goto || u.escort !== undefined) continue
      // Nepřítel cestu přeruší, ať hráč rozhodne sám – ale jen ten, kterého hráč vidí, a u vojenské jednotky až
      // když stojí hned vedle (kolem stráže krysího brlohu o dvě pole dál má jít dál). Hráč se o tom dozví.
      if (enemySeen(s, u, isCivilian(u) ? 2 : 1)) {
        stopUnit(u); delete u.stuck
        note(s, pid, `${UNITS[u.type].name} přerušil cestu: nepřítel je ${isCivilian(u) ? 'na dohled' : 'hned vedle'}.`, 'info', u.x, u.y)
        continue
      }
      moveUnit(s, u, u.goto[0], u.goto[1])
    }
    // Kdo čekal na uvolnění cesty, zkusí to znovu teď, když se ostatní pohnuli.
    retryStuck(s, pid, true)
    for (const u of unitsOf(s, pid)) if (u.roadTo && !u.work) {
      if (enemySeen(s, u, 2)) { stopUnit(u); note(s, pid, 'Hrabáči přerušili stavbu stezky: nepřítel je na dohled.', 'info', u.x, u.y) }
      else roadStep(s, u)
    }
    followAll(s, pid)
  }
}

export function enemyNear(s: GameState, u: Unit, r: number): boolean {
  return s.units.some(o => o.owner !== u.owner && !isCivilian(o) && atWar(s, u.owner, o.owner) && hexDist(u.x, u.y, o.x, o.y) <= r)
}

/** Léčení za tah na území rodu, se kterým jednotka válčí. */
export const HEAL_ENEMY = 5
/** Ranhojič: životy za tah za každé povýšení, i bez odpočinku. */
export const MEDIC_HEAL = 10

/** Stojí do `r` polí od jednotky nepřátelská bojová jednotka, kterou její majitel vidí? */
export function enemySeen(s: GameState, u: Unit, r: number): boolean {
  const vis = s.players[u.owner].visible
  return s.units.some(o => o.owner !== u.owner && !isCivilian(o) && atWar(s, u.owner, o.owner) && hexDist(u.x, u.y, o.x, o.y) <= r && !!vis[idx(s, o.x, o.y)])
}

/** Konec tahu hráče: léčení, práce hrabáčů, města, výzkum, pokladna. */
export function endPlayerTurn(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p.alive) return
  settleFates(s, pid)
  // Tah před zimou varování: kdo je daleko od domova, ať se stáhne.
  if (p.human && seasonOf(s) && seasonAt(s.turn + 1) === 'winter' && seasonAt(s.turn) !== 'winter') {
    note(s, pid, `Blíží se zima: ${SEASON.winter < 5 ? `příští ${SEASON.winter}\u00a0tahy` : `příštích ${SEASON.winter}\u00a0tahů`} zamrznou řeky i\u00a0pobřeží (po ledu se dá přejít, plavidla v\u00a0něm uvíznou), pole dají méně jídla a\u00a0mimo vlastní území se nikdo nevyléčí.${kin(p, 'morv') ? ' Medvědi ji celou prospí: bojové jednotky se nehnou z\u00a0místa a\u00a0nebudou útočit, jen se bránit, a\u00a0každý tah se doléčí naplno; sídla budou vyrábět o\u00a0čtvrtinu méně a\u00a0bránit se lépe. Kde vojsko zima zastihne, tam zůstane; hrabáči, stěhovaví a\u00a0krosnáři pracují dál.' : ''}`, 'info')
  }
  // Medvědi: zimní spánek všechno doléčí; hráč se o usnutí i probuzení dozví.
  if (kin(p, 'morv')) {
    if (bearsAsleep(s)) {
      // Spící medvěd se každý tah doléčí naplno, ať stojí kdekoli: kdo ho nezabije najednou, začíná znovu.
      for (const u of unitsOf(s, pid)) u.hp = 100
      if (seasonAt(s.turn + 1) !== 'winter') note(s, pid, 'Medvědi se probouzejí ze zimního spánku: vojsko se zase hýbe a\u00a0smí útočit, sídla vyrábějí naplno.', 'good')
    }
  }
  for (const u of unitsOf(s, pid)) {
    const rested = u.moves >= maxMoves(s, u) && !u.attacked
    // Mráz: v zimě mimo vlastní území a mimo sídlo jednotka slábne (ladicí pravidlo, výchozí vypnuto).
    if (SEASON.frostbite && isWinter(s) && s.tiles[idx(s, u.x, u.y)].owner !== pid && !cityAt(s, u.x, u.y) && !isNaval(u)) u.hp = Math.max(Math.min(u.hp, 10), u.hp - SEASON.frostbite)
    if (u.hp < 100) {
      const t = s.tiles[idx(s, u.x, u.y)]
      const inCity = !!cityAt(s, u.x, u.y)
      // Odpočinek léčí podle území; v zimě se mimo vlastní území odpočinkem nikdo nevyléčí.
      const rest = rested && !(isWinter(s) && t.owner !== pid && !inCity && !hasMarvel(s, pid, 'icecave')) ? (inCity ? 25 : t.owner === pid ? 15 : t.owner >= 0 && t.owner !== barbId(s) && atWar(s, pid, t.owner) ? HEAL_ENEMY : 10) + (t.owner !== pid && p.traditions.includes('campaign') ? 10 : 0) : 0
      // Ranhojič léčí každý tah, i po pochodu a boji, i v zimě v cizině.
      const heal = rest + promoCount(u, 'medic') * MEDIC_HEAL
      if (heal) u.hp = Math.min(100, u.hp + heal)
    }
    // Kdyby civilní jednotky spaly (KIN_RULES.sleepCivil = 0), rozdělaná práce by počkala do jara.
    if (u.work && !unitAsleep(s, u)) {
      const t = s.tiles[idx(s, u.x, u.y)]
      u.workLeft -= 1
      if (t.job === u.work) t.jobLeft = u.workLeft
      if (u.workLeft <= 0) { const job = u.work; u.work = null; finishWork(s, u, job) }
    }
  }
  for (const c of citiesOf(s, pid)) c.seen = cityTotal(c)
  if (s.turn % 10 === 0 && pid !== barbId(s)) log(s, pid, 'stav', () => { const cs = citiesOf(s, pid), mil = unitsOf(s, pid).filter(u => !isCivilian(u)); return `měst ${cs.length}, obyvatel ${cs.reduce((n, c) => n + c.pop, 0)}, vojsko ${headcount(mil)} (strojů ${mil.filter(u => UNITS[u.type].siege).length}), žaludy ${p.gold}, technologií ${p.techs.length}, tradic ${p.traditions.length}, skóre ${score(s, pid)}${p.war.filter(w => w !== barbId(s)).length ? `, válčí s: ${p.war.filter(w => w !== barbId(s)).map(w => lname(s, w)).join(', ')}` : ''}` })
  if (pid === barbId(s)) return
  pruneRoutes(s)
  // Obchodní smlouvy: vyprší časem, nebo když prodávající o surovinu přijde.
  s.deals = s.deals.filter(d => {
    if (d.seller !== pid) return true
    const ok = s.turn < d.until && ownsResource(s, d.seller, d.res) && s.players[d.buyer].alive
    if (!ok) for (const [me, they] of [[d.seller, d.buyer], [d.buyer, d.seller]]) note(s, me, `Obchod skončil: ${RESOURCES[d.res].name} (${NATIONS[s.players[they].nation].name}).`, 'info')
    return ok
  })
  tickRelations(s, pid)
  for (const c of citiesOf(s, pid)) { processCity(s, c); p.culture += cityYields(s, c).culture }
  if (!p.human) {
    while (traditionReady(p)) adoptTradition(s, p, traditionAdvice(p)!)
  } else if (traditionReady(p)) noteAct(s, pid, 'Nastřádali jste dost kultury na novou tradici.', undefined, undefined, 1, 'good')
  const inc = playerIncome(s, pid)
  p.gold += inc.gold
  // Křečci hromadí: neutracené žaludy nesou úrok.
  if (kin(p, 'zahi') && p.gold > 0) p.gold += Math.min(KIN_RULES.interestMax, Math.floor(p.gold * KIN_RULES.interest))
  // Žaludová pokladnice: úrok z pokladny pro kohokoli (křečkům se sčítá s jejich vlastním).
  if (hasMarvel(s, pid, 'vault') && p.gold > 0) p.gold += Math.min(MARVEL.interestMax, Math.floor(p.gold * MARVEL.interest))
  let sci = inc.sci
  if (p.gold < 0) {
    // Prázdná pokladna brzdí vědu.
    sci = Math.max(0, sci + p.gold)
    p.gold = 0
    noteAct(s, pid, 'Pokladna je prázdná! Schodek brzdí výzkum – stavte trh pod lípou nebo rozpusťte část vojska.', undefined, undefined, 1, 'bad')
  }
  checkEurekas(s, p)
  // Projekt Starý dub bere vědu tahu místo výzkumu (v zimě ji mění na žaludy).
  sci = oakTick(s, pid, sci)
  oakSync(s)
  if (p.research) {
    p.progress += sci
    const cost = techCost(p, p.research, s)
    if (p.progress >= cost) {
      const t = p.research
      const over = p.progress - cost
      grantTech(s, p, t)
      p.progress = over
      note(s, pid, `Objevena technologie: ${TECHS[t].name} (${TECHS[t].unlocks}).`, 'good')
    }
  } else {
    p.progress += sci
  }
  updateVisibility(s, pid)
}
