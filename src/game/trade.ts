// Obchodní cesty: krosnář dojde k jinému městu a založí cestu z města, kde vznikl. Ta pak každý tah vynáší žaludy,
// dokud ji nepřeruší válka, ztráta města nebo přepadení na trase. Bez závislosti na Phaseru.
import { acornWord, BUILDINGS, NATIONS, RESOURCES, TERRAIN, TRADE, UNITS, type ResourceId } from './data.ts'
import { hexDist } from './hex.ts'
import { log } from './log.ts'
import {
  atWar, cityAt, cityById, citiesOf, emit, hasEmbassy, hasTech, idx, isWater, kin, neighbors, note, openBorders, pathMap, resourceVisible, seasonOf, shiftAttitude, tilesWithin, unitsOf, updateVisibility,
  type PathMap,
} from './rules.ts'
import { ALLY, STATE_KINDS, stateHostile } from './states.ts'
import { hasMarvel } from './marvel.ts'
import { barbId, type City, type GameState, type Route, type StateKind, type Unit } from './types.ts'

/** Cesty, které rod vlastní. */
export function routesOf(s: GameState, pid: number): Route[] { return s.routes.filter(r => r.owner === pid) }

/** Kolik obchodních cest rod smí mít: základ a jedna za každý karavanseraj. */
export function routeSlots(s: GameState, pid: number): number {
  const p = s.players[pid]
  if (!p || !hasTech(p, TRADE.tech)) return 0
  return TRADE.slots + citiesOf(s, pid).filter(c => c.buildings.includes(TRADE.slotBuilding)).length + (hasMarvel(s, pid, 'amber') ? 1 : 0)
}

/** Volná místa pro další cestu; kupci na cestě (a `extra` rozestavění) si místo drží. */
export function routeFree(s: GameState, pid: number, extra = 0): number {
  return routeSlots(s, pid) - routesOf(s, pid).length - unitsOf(s, pid).filter(u => u.type === 'trader').length - extra
}

/** Město, ze kterého kupcova cesta povede: kde vznikl, a když o ně rod přišel, nejbližší vlastní. */
export function traderHome(s: GameState, u: Unit): City | null {
  const c = u.origin !== undefined ? cityById(s, u.origin) : undefined
  if (c && c.owner === u.owner) return c
  let best: City | null = null, bd = Infinity
  for (const o of citiesOf(s, u.owner)) { const d = hexDist(u.x, u.y, o.x, o.y); if (d < bd) { bd = d; best = o } }
  return best
}

/**
 * Trasa mezi dvěma městy pro rod `pid`: nejkratší schůdná cesta po souši (po cestách rychleji) a po vodě, kam
 * rod umí plout. Vrací indexy polí od města k městu včetně obou, nebo null, když trasa není či je příliš dlouhá.
 * `landOnly` = jen po souši (kudy dojde krosnář počítače, který se nenaloďuje).
 */
export function routePath(s: GameState, pid: number, from: City, to: City, landOnly = false): number[] | null {
  const p = s.players[pid]
  const swim = kin(p, 'thal') || kin(p, 'lume') || kin(p, 'aur')
  const coast = swim || hasTech(p, 'sailing'), ocean = hasTech(p, 'navigation')
  const n = s.W * s.H
  const start = idx(s, from.x, from.y), goal = idx(s, to.x, to.y)
  const cityOn = new Int32Array(n).fill(-1)
  for (const c of s.cities) cityOn[idx(s, c.x, c.y)] = c.owner
  const ok = (i: number): boolean => {
    if (i === goal) return true
    // Přes cizí města trasa nevede.
    if (cityOn[i] >= 0 && cityOn[i] !== pid) return false
    const t = s.tiles[i]
    if (isWater(t)) return !landOnly && (t.t === 'coast' ? coast : ocean)
    return TERRAIN[t.t].passable
  }
  const road = (i: number): boolean => (!!s.tiles[i].road && !s.tiles[i].roadRuin) || cityOn[i] >= 0
  const dist = new Int32Array(n).fill(0x7fffffff), prev = new Int32Array(n).fill(-1)
  // Krok po cestě stojí 1, jinak 2: přihrádky podle ceny.
  const buckets: number[][] = [[start]]
  dist[start] = 0
  for (let c = 0; c < buckets.length; c++) {
    const b = buckets[c]
    if (!b) continue
    for (let k = 0; k < b.length; k++) {
      const i = b[k]
      if (dist[i] !== c) continue
      if (i === goal) { c = buckets.length; break }
      for (const [nx, ny] of neighbors(s, i % s.W, (i / s.W) | 0)) {
        const ni = idx(s, nx, ny)
        if (!ok(ni)) continue
        const nd = c + (road(i) && road(ni) ? 1 : 2)
        if (nd < dist[ni]) { dist[ni] = nd; prev[ni] = i; (buckets[nd] ??= []).push(ni) }
      }
    }
  }
  if (prev[goal] < 0) return null
  const out: number[] = []
  for (let i = goal; i >= 0; i = prev[i]) out.push(i)
  out.reverse()
  return out.length - 1 > TRADE.maxPath ? null : out
}

/** Suroviny na polích města, o kterých rod `pid` ví. */
function cityResources(s: GameState, c: City, pid: number): Set<ResourceId> {
  const out = new Set<ResourceId>()
  const p = s.players[pid]
  for (const t of s.tiles) if (t.city === c.id && t.res && resourceVisible(p, t.res)) out.add(t.res)
  return out
}

export interface RouteYield {
  /** Žaludy za tah pro majitele cesty a pro majitele cizího cílového města. */
  gold: number
  partner: number
  /** Z čeho se výnos skládá (pro nápovědu). */
  parts: [string, number][]
  /** Stezka do svobodného kmene nosí výchozímu sídlu i to, čím kmen je (kupecký kmen dává žaludy rovnou ve výnosu). */
  goods?: [Exclude<StateKind, 'gold'>, number]
  /** Proč cesta právě nevynáší (přepadení, zamrzlá voda), jinak nic. */
  idle?: string
}

/** Výnos slovy: „+5 žaludů, +2 výroby v sídle“. */
export function yieldText(y: RouteYield): string {
  return `+${y.gold} ${acornWord(y.gold)}${y.goods ? `, +${y.goods[1]} ${GOODS[y.goods[0]]} v sídle` : ''}`
}
const GOODS = { prod: 'výroby', food: 'jídla', sci: 'vědy', culture: 'kultury' }

/** Kolik by vynášela cesta rodu `pid` z města `from` do města `to` po dané trase (bez ohledu na přepadení a zimu). */
export function routeValue(s: GameState, pid: number, from: City, to: City, path: number[]): RouteYield {
  const parts: [string, number][] = [['Základ', TRADE.base]]
  const far = Math.min(TRADE.distMax, Math.floor((path.length - 1) / TRADE.distStep))
  if (far) parts.push([`Vzdálenost (${path.length - 1} polí)`, far])
  const mine = cityResources(s, from, pid)
  const news = [...cityResources(s, to, pid)].filter(r => !mine.has(r))
  if (news.length) parts.push([`Suroviny, které ${from.name} nemá (${news.map(r => RESOURCES[r].name.toLowerCase()).join(', ')})`, Math.min(TRADE.resMax, news.length)])
  const foreign = to.owner !== pid
  if (foreign) parts.push([to.state ? 'Svobodný kmen' : `Cizí rod (${NATIONS[s.players[to.owner].nation].name})`, TRADE.foreign])
  if (foreign && !to.state && hasEmbassy(s, pid, to.owner)) parts.push(['Pachová značka', TRADE.embassy])
  if (foreign && !to.state && openBorders(s, pid, to.owner)) parts.push(['Otevřené hranice', TRADE.open])
  const kind = to.state?.kind
  if (kind === 'gold') parts.push([`${STATE_KINDS.gold.name} kmen`, TRADE.tribe])
  if (kin(s.players[pid], 'zahi')) parts.push([NATIONS.zahi.trait, TRADE.hamster])
  if (hasMarvel(s, pid, 'amber')) parts.push([BUILDINGS.amber.name, 1])
  return { gold: parts.reduce((a, x) => a + x[1], 0), partner: foreign && !to.state ? TRADE.partner : 0, parts, ...(kind && kind !== 'gold' ? { goods: [kind, TRADE.tribe] as [Exclude<StateKind, 'gold'>, number] } : {}) }
}

/** Je na trase voda? Taková cesta v zimě stojí. */
export const routeBySea = (s: GameState, r: Route): boolean => r.path.some(i => isWater(s.tiles[i]))

/** Co cesta vynáší právě teď. */
export function routeYield(s: GameState, r: Route): RouteYield {
  const from = cityById(s, r.from), to = cityById(s, r.to)
  if (!from || !to) return { gold: 0, partner: 0, parts: [] }
  const y = routeValue(s, r.owner, from, to, r.path)
  const idle = routeIdle(s, r)
  return idle ? { ...y, gold: 0, partner: 0, goods: undefined, idle } : y
}

/** Proč cesta právě nevynáší, jinak nic. */
export function routeIdle(s: GameState, r: Route): string | undefined {
  return r.down !== undefined && s.turn < r.down ? `Přepadena: ještě ${r.down - s.turn} tahů nevynáší`
    : seasonOf(s) === 'winter' && routeBySea(s, r) ? 'Voda zamrzla: do jara nevynáší' : undefined
}

/** Co sídlu `c` nosí jeho stezky do svobodných kmenů (bez žaludů, ty jsou v příjmu rodu). */
export function routeGoods(s: GameState, c: City): Record<Exclude<StateKind, 'gold'>, number> | null {
  let out: Record<Exclude<StateKind, 'gold'>, number> | null = null
  for (const r of s.routes) {
    if (r.from !== c.id || r.owner !== c.owner) continue
    const kind = cityById(s, r.to)?.state?.kind
    if (!kind || kind === 'gold' || routeIdle(s, r)) continue
    ;(out ??= { prod: 0, food: 0, sci: 0, culture: 0 })[kind] += TRADE.tribe
  }
  return out
}

/** Kolik zdrojů suroviny `res` rodu přivážejí stezky: jeden za každou běžící stezku do cizího sídla, na jehož území surovina leží. */
export function routeSources(s: GameState, pid: number, res: ResourceId): number {
  let n = 0
  for (const r of s.routes) {
    if (r.owner !== pid) continue
    const to = cityById(s, r.to)
    if (!to || to.owner === pid || routeIdle(s, r)) continue
    if (tilesWithin(s, to.x, to.y, 3).some(([x, y]) => { const t = s.tiles[idx(s, x, y)]; return t.city === to.id && t.res === res })) n += TRADE.carry
  }
  return n
}

/** Má rod `a` stezku do sídla rodu `b`? Válka by ji přetrhla, proto se počítá jako porušená smlouva. */
export function tradesWith(s: GameState, a: number, b: number): boolean {
  return !!TRADE.treaty && s.routes.some(r => { const to = cityById(s, r.to); return r.owner === a && !!to && !to.state && to.owner === b })
}

/** Příjem rodu z obchodních cest: vlastní cesty a podíl z cizích, které vedou do jeho měst. */
export function routeIncome(s: GameState, pid: number): number {
  let n = 0
  for (const r of s.routes) {
    const y = routeYield(s, r)
    if (r.owner === pid) n += y.gold
    else if (y.partner && cityById(s, r.to)?.owner === pid) n += y.partner
  }
  return n
}

/** Kolik cest spojuje dva rody (v obou směrech). */
export function routesBetween(s: GameState, a: number, b: number): number {
  return s.routes.filter(r => { const o = cityById(s, r.to)?.owner; return !cityById(s, r.to)?.state && ((r.owner === a && o === b) || (r.owner === b && o === a)) }).length
}

/** Smí rod `pid` s městem obchodovat? Vrací důvod, proč ne, nebo null. */
function partnerBlock(s: GameState, pid: number, c: City): string | null {
  if (c.owner === pid) return null
  if (c.state) return stateHostile(s, c, pid) ? 'S tímto svobodným kmenem jste v nepřátelství.' : null
  if (c.owner === barbId(s)) return 'S krysáky se neobchoduje.'
  if (atWar(s, pid, c.owner)) return 'S tímto rodem válčíte.'
  return null
}

/** Proč cestu z města `from` do města `to` založit nejde, nebo null. */
export function routeBlock(s: GameState, pid: number, from: City | null, to: City | undefined): string | null {
  if (!from) return 'Krosnář nemá město, ze kterého by stezka vedla.'
  if (!to) return 'Obchodní stezka vede vždy do města.'
  if (to.id === from.id) return `Krosnář vyšel z města ${from.name}: stezka musí vést do jiného.`
  const pb = partnerBlock(s, pid, to)
  if (pb) return pb
  if (s.routes.some(r => r.owner === pid && ((r.from === from.id && r.to === to.id) || (r.from === to.id && r.to === from.id)))) return `Mezi městy ${from.name} a ${to.name} už vaše obchodní stezka vede.`
  if (routesOf(s, pid).length >= routeSlots(s, pid)) return `Všechny vaše obchodní stezky jsou obsazené (${routesOf(s, pid).length} / ${routeSlots(s, pid)}). Další přidá stavba ${slotBuildingName()}.`
  if (!routePath(s, pid, from, to)) return `Mezi městy ${from.name} a ${to.name} nevede schůdná trasa do ${TRADE.maxPath} polí.`
  return null
}

const slotBuildingName = (): string => BUILDINGS[TRADE.slotBuilding].name

/** Proč krosnář nemůže založit cestu do daného města právě teď (musí stát u něj), nebo null. */
export function tradeBlock(s: GameState, u: Unit, to: City | undefined): string | null {
  if (u.type !== 'trader') return 'Obchodní stezky zakládá jen krosnář.'
  const err = routeBlock(s, u.owner, traderHome(s, u), to)
  if (err) return err
  if (hexDist(u.x, u.y, to!.x, to!.y) > 1) return 'Krosnář musí dojít až k městu.'
  return null
}

/** Města, do kterých by krosnář mohl cestu založit, kdyby k nim došel, s výnosem cesty; od nejvýnosnější. */
export function tradeTargets(s: GameState, u: Unit): { city: City; gold: number; worth: number }[] {
  const home = traderHome(s, u)
  return home ? cityTradeTargets(s, u.owner, home) : []
}

/** Města, do kterých by z města `home` šla založit cesta, s jejím výnosem; od nejvýnosnější. `landOnly` = jen tam, kam se dojde po souši. */
export function cityTradeTargets(s: GameState, pid: number, home: City, landOnly = false): { city: City; gold: number; worth: number }[] {
  const p = s.players[pid]
  // `worth` = žaludy a zboží kmene dohromady: podle něj se řadí a vybírá počítač.
  const out: { city: City; gold: number; worth: number }[] = []
  for (const c of s.cities) {
    // Jen města, o kterých rod ví.
    if (!p.explored[idx(s, c.x, c.y)] || routeBlock(s, pid, home, c)) continue
    if (landOnly && !routePath(s, pid, home, c, true)) continue
    const y = routeValue(s, pid, home, c, routePath(s, pid, home, c)!)
    out.push({ city: c, gold: y.gold, worth: y.gold + (y.goods?.[1] ?? 0) })
  }
  return out.sort((a, b) => b.worth - a.worth || a.city.id - b.city.id)
}

/** Pole, na které má krosnář dojít, aby stál u města: samo město (vlastní), nebo nejbližší volné pole vedle něj. */
export function tradeSpot(s: GameState, u: Unit, c: City, pm: PathMap = pathMap(s, u, undefined, s.players[u.owner].human ? s.players[u.owner] : undefined)): [number, number] | null {
  if (hexDist(u.x, u.y, c.x, c.y) <= 1) return [u.x, u.y]
  let best: [number, number] | null = null, bk = Infinity
  const cand: [number, number][] = c.owner === u.owner ? [[c.x, c.y], ...neighbors(s, c.x, c.y)] : neighbors(s, c.x, c.y)
  for (const [x, y] of cand) {
    const i = idx(s, x, y)
    if (pm.dist[i] === Infinity || !pm.stop[i]) continue
    const k = pm.turns[i] * 1000 + pm.dist[i]
    if (k < bk) { bk = k; best = [x, y] }
  }
  return best
}

/** Krosnář založí cestu do města, u kterého stojí, a tím zanikne. */
export function establishRoute(s: GameState, u: Unit, to: City): Route | null {
  if (tradeBlock(s, u, to)) return null
  const from = traderHome(s, u)!
  const path = routePath(s, u.owner, from, to)!
  const r: Route = { owner: u.owner, from: from.id, to: to.id, path, since: s.turn }
  s.routes.push(r)
  s.units.splice(s.units.indexOf(u), 1)
  const y = routeYield(s, r)
  const me = s.players[u.owner]
  log(s, u.owner, 'obchod', () => `stezka ${from.name} – ${to.name}, ${path.length - 1} polí, +${y.gold} žaludů za tah`)
  note(s, u.owner, `Obchodní stezka ${from.name} – ${to.name} založena: ${yieldText(routeValue(s, u.owner, from, to, path))} za tah.${to.state ? ` Dokud běží, přidá u kmene bod vztahu každých ${TRADE.tribeRel} tahů (do ${ALLY} bodů).` : ''}${y.idle ? ` ${y.idle}.` : ''}`, 'good', to.x, to.y)
  if (to.owner !== u.owner && !to.state) {
    const they = s.players[to.owner]
    note(s, to.owner, `${NATIONS[me.nation].name} k vám do města ${to.name} zavedli obchodní stezku: +${TRADE.partner} ${acornWord(TRADE.partner)} za tah, dokud mezi vámi trvá mír.`, 'good', to.x, to.y)
    // Obchodní cestu do svého města si počítač cení.
    shiftAttitude(s, to.owner, u.owner, 5)
  }
  if (me.human) emit({ e: 'sound', id: 'build' })
  emit({ e: 'route', owner: u.owner, from: from.id, to: to.id })
  updateVisibility(s, u.owner)
  return r
}

/** Zruší cesty, které přestaly platit: zaniklé či ztracené město, válka s majitelem cíle, nepřátelství se státem. */
export function pruneRoutes(s: GameState): void {
  s.routes = s.routes.filter(r => {
    const from = cityById(s, r.from), to = cityById(s, r.to)
    const why = !s.players[r.owner]?.alive ? '' : !from || from.owner !== r.owner ? 'výchozí město už vám nepatří' : !to ? 'cílové město zaniklo' : partnerBlock(s, r.owner, to)?.replace(/\.$/, '').replace(/^S /, 's ') ?? null
    if (why === null) return true
    const a = from?.name ?? '?', b = to?.name ?? '?'
    if (why) note(s, r.owner, `Obchodní stezka ${a} – ${b} zanikla: ${why}.`, 'bad', to?.x, to?.y)
    if (to && to.owner !== r.owner && !to.state && to.owner !== barbId(s)) note(s, to.owner, `Obchodní stezka do města ${b} (${NATIONS[s.players[r.owner].nation].name}) zanikla.`, 'info', to.x, to.y)
    return false
  })
}

/** Hráč cestu sám zruší (uvolní místo pro výnosnější). */
export function cancelRoute(s: GameState, pid: number, from: number, to: number): boolean {
  const r = s.routes.find(x => x.owner === pid && x.from === from && x.to === to)
  if (!r) return false
  s.routes = s.routes.filter(x => x !== r)
  note(s, pid, `Obchodní stezka ${cityById(s, from)?.name ?? '?'} – ${cityById(s, to)?.name ?? '?'} zrušena.`, 'info')
  return true
}

/** Cesta, kterou může jednotka na svém poli přepadnout: cesta nepřítele, která tudy vede a právě vynáší. Ve městě se nepřepadá. */
export function routeToRaid(s: GameState, u: Unit): Route | null {
  if (UNITS[u.type].civilian || UNITS[u.type].ram || cityAt(s, u.x, u.y)) return null
  const i = idx(s, u.x, u.y)
  return s.routes.find(r => r.owner !== u.owner && atWar(s, u.owner, r.owner) && !(r.down !== undefined && s.turn < r.down) && r.path.includes(i)) ?? null
}

/** Přepadení cesty: přestane na čas vynášet a útočník si odnese kořist. Stojí zbytek tahu. */
export function raidRoute(s: GameState, u: Unit, r: Route): number {
  r.down = s.turn + TRADE.downTurns
  u.moves = 0; u.fortified = false; u.sleep = false
  const barb = u.owner === barbId(s)
  const raid = !barb && s.players[u.owner].traditions.includes('raiders')
  const loot = TRADE.loot * (raid ? 2 : 1)
  if (!barb) s.players[u.owner].gold += loot
  if (raid) u.hp = Math.min(100, u.hp + 15)
  const a = cityById(s, r.from)?.name ?? '?', b = cityById(s, r.to)?.name ?? '?'
  const who = barb ? 'Krysáci' : NATIONS[s.players[u.owner].nation].name
  note(s, r.owner, `${who} přepadli obchodní stezku ${a} – ${b}: ${TRADE.downTurns} tahů nebude vynášet.`, 'bad', u.x, u.y)
  note(s, u.owner, `Přepadena obchodní stezka ${a} – ${b}. Kořist ${loot} žaludů.`, 'good', u.x, u.y)
  return loot
}
