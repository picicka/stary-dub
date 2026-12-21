// Divy hvozdu: šestnáct staveb, z nichž každá smí na světě stát jen jednou. Staví je sídlo jako každou stavbu, ale
// stojí na vlastním poli jeho území, které hráč vybere předem (`BuildItem.tile`). Rozestavěný div je na poli vidět
// jako staveniště a nepřítel ho může vyplenit. Hotový div patří tomu, komu patří pole pod ním: s dobytím sídla
// nebo posunem hranic přejde k novému majiteli. Vypleněný div neplatí, dokud ho hrabáči neopraví.
import { BUILDINGS, MARVEL, MARVEL_IDS, MARVEL_SITE, NATIONS, TERRAIN, isMarvel, traditionCost, type MarvelId } from './data.ts'
import { hexDist, neighborXY } from './hex.ts'
import { emit, idx, inMap, isWater, note, noteAll } from './rules.ts'
import { isWild, oakBusy } from './oak.ts'
import { barbId, type BuildItem, type City, type GameState, type Marvel, type Tile } from './types.ts'

export function marvelAt(s: GameState, i: number): Marvel | undefined { return s.marvels?.find(m => m.tile === i) }
export function marvelBuilt(s: GameState, id: MarvelId): Marvel | undefined { return s.marvels?.find(m => m.id === id) }
/** Komu div patří: majiteli pole (nikomu = -1). */
export const marvelOwner = (s: GameState, m: Marvel): number => s.tiles[m.tile].owner
/** Má rod fungující div? */
export function hasMarvel(s: GameState, pid: number, id: MarvelId): boolean {
  if (!s.marvels) return false
  for (const m of s.marvels) if (m.id === id && !m.ruin && s.tiles[m.tile].owner === pid) return true
  return false
}
/** Stojí fungující div na území tohoto sídla (a patří jeho majiteli)? */
export function cityMarvel(s: GameState, c: City, id: MarvelId): boolean {
  if (!s.marvels) return false
  for (const m of s.marvels) if (m.id === id && !m.ruin && s.tiles[m.tile].city === c.id && s.tiles[m.tile].owner === c.owner) return true
  return false
}
/** Patří pole sídlu, na jehož území stojí fungující div rodu `pid`? (Pro výnosy polí.) */
export function tileMarvel(s: GameState, t: Tile, pid: number, id: MarvelId): boolean {
  if (!s.marvels || t.city < 0) return false
  for (const m of s.marvels) if (m.id === id && !m.ruin && s.tiles[m.tile].city === t.city && s.tiles[m.tile].owner === pid) return true
  return false
}
/** Fungující divy rodu. */
export const marvelsOf = (s: GameState, pid: number): Marvel[] => (s.marvels ?? []).filter(m => s.tiles[m.tile].owner === pid)

/** Staveniště: div ve výrobě nebo frontě některého sídla. */
export interface MarvelSite { id: MarvelId; tile: number; city: City; current: boolean }
export function marvelSites(s: GameState): MarvelSite[] {
  const out: MarvelSite[] = []
  for (const c of s.cities) {
    const take = (it: BuildItem | null, current: boolean) => { if (it?.kind === 'building' && isMarvel(it.id) && it.tile !== undefined) out.push({ id: it.id, tile: it.tile, city: c, current }) }
    take(c.build, true)
    for (const q of c.queue) take(q, false)
  }
  return out
}
export function siteAt(s: GameState, i: number): MarvelSite | undefined { return marvelSites(s).find(o => o.tile === i) }
/** Na poli stojí div nebo jeho staveniště: nedá se obdělávat ani vylepšovat. */
export const marvelBusy = (s: GameState, i: number): boolean => !!marvelAt(s, i) || !!siteAt(s, i)

const around = (s: GameState, i: number): Tile[] => {
  const x = i % s.W, y = (i / s.W) | 0, out: Tile[] = []
  for (let d = 0; d < 6; d++) { const [nx, ny] = neighborXY(x, y, d); if (inMap(s, nx, ny)) out.push(s.tiles[idx(s, nx, ny)]) }
  return out
}
/** Podmínka místa pro daný div (jen terén a sousedé; že je pole volné, hlídá `marvelSiteOk`). */
function terrainOk(s: GameState, c: City, id: MarvelId, i: number): boolean {
  const t = s.tiles[i], near = around(s, i), x = i % s.W, y = (i / s.W) | 0
  const mine = (o: Tile) => o.owner === c.owner
  switch (id) {
    case 'anthill': case 'mazeroot': return t.forest
    case 'scarecrow': return near.some(o => mine(o) && o.imp === 'farm')
    case 'honey': return t.t === 'grass' && !t.forest
    case 'beacon': return near.some(isWater)
    case 'circle': return t.t === 'hills' && !s.cities.some(o => hexDist(o.x, o.y, x, y) <= 1)
    case 'icecave': return t.t === 'hills' && near.some(o => o.t === 'mountain')
    case 'dam': return !!t.river
    case 'mound': return t.t === 'plains' && !t.forest
    case 'machine': return near.some(o => mine(o) && o.imp === 'mine')
    case 'owlnest': return near.some(o => o.t === 'mountain')
    case 'vault': return hexDist(c.x, c.y, x, y) === 1
    case 'roots': return t.forest && near.filter(o => o.forest).length >= 3
    case 'burrow': case 'belfry': return t.t === 'hills'
    case 'amber': return !!t.road && !t.roadRuin
  }
}
/** Smí sídlo postavit div na tomto poli? Vlastní volná souš na území sídla, bez suroviny, a podmínka místa divu. `own` = pole už drží tato položka sama. */
export function marvelSiteOk(s: GameState, c: City, id: MarvelId, i: number, own = false): boolean {
  const t = s.tiles[i]
  if (!t || t.owner !== c.owner || t.city !== c.id) return false
  if (!TERRAIN[t.t].land || !TERRAIN[t.t].passable || t.special || t.res || isWild(s, t) || oakBusy(s, i)) return false
  if (c.y * s.W + c.x === i || marvelAt(s, i)) return false
  if (!own && siteAt(s, i)) return false
  return terrainOk(s, c, id, i)
}
/** Pole na území sídla, kde div smí stát. */
export function marvelTiles(s: GameState, c: City, id: MarvelId): number[] {
  const out: number[] = []
  for (let i = 0; i < s.tiles.length; i++) if (s.tiles[i].city === c.id && marvelSiteOk(s, c, id, i)) out.push(i)
  return out
}
/** Nejlepší pole pro div (pro počítač a pro příkaz bez pole): blízko sídla, kde se nejméně ztratí. */
export function marvelSpot(s: GameState, c: City, id: MarvelId): number | undefined {
  let best: number | undefined, bs = Infinity
  for (const i of marvelTiles(s, c, id)) {
    const t = s.tiles[i]
    const v = hexDist(i % s.W, (i / s.W) | 0, c.x, c.y) * 2 + (t.imp ? 4 : 0) + (c.worked.includes(i) ? 2 : 0) + TERRAIN[t.t].food
    if (v < bs) { bs = v; best = i }
  }
  return best
}
/** Proč sídlo div stavět nemůže (bez ohledu na technologii), nebo null. */
export function marvelBlock(s: GameState, c: City, id: MarvelId): string | null {
  const m = marvelBuilt(s, id)
  if (m) return 'Tento div už na světě stojí.'
  if (marvelSites(s).some(o => o.id === id && o.city.owner === c.owner && o.city.id !== c.id)) return 'Tento div už staví jiné vaše sídlo.'
  if (!marvelTiles(s, c, id).length && !marvelSites(s).some(o => o.id === id && o.city.id === c.id)) return `Sídlo nemá pro div vhodné pole (${siteText(id)}).`
  return null
}
export const siteText = (id: MarvelId): string => MARVEL_SITE[id].replace(/ /g, ' ')

/** Sídlo div dostavělo: div stojí, soupeřům se rozestavěný zruší a vložená výroba se jim vrátí v žaludech. */
export function marvelDone(s: GameState, c: City, id: MarvelId, tile: number): void {
  const t = s.tiles[tile], p = s.players[c.owner], name = BUILDINGS[id].name
  // Div nahradí, co na poli bylo: vylepšení i les.
  t.imp = null; delete t.ruin; delete t.job; delete t.jobLeft; t.forest = false
  ;(s.marvels ??= []).push({ id, tile, by: c.owner, turn: s.turn })
  for (const o of s.cities) {
    const had = o.build?.kind === 'building' && o.build.id === id
    o.queue = o.queue.filter(q => !(q.kind === 'building' && q.id === id))
    if (!had || o === c) continue
    const back = Math.max(0, Math.floor(o.prod))
    o.prod = 0; o.build = null
    s.players[o.owner].gold += back
    note(s, o.owner, `${name}: div dostavěl rod ${NATIONS[p.nation].name} dřív než vy. Rozestavěná stavba v sídle ${o.name} je zrušena${back ? ` a vložená výroba se vám vrátila jako ${back} žaludů` : ''}.`, 'bad', o.x, o.y, `b_${id}`)
  }
  if (id === 'circle') {
    // Kamenný kruh: kultura na další tradici hned.
    const need = traditionCost(p.traditions.length)
    if (p.culture < need) p.culture = need
  }
  const x = tile % s.W, y = (tile / s.W) | 0
  noteAll(s, `${NATIONS[p.nation].name} dostavěli div hvozdu: ${name} u sídla ${c.name}.`, 'info', x, y, { [c.owner]: `${c.name}: div hvozdu ${name} stojí! ${BUILDINGS[id].desc.replace(/\s*Místo:.*$/, '')}` }, undefined, `b_${id}`)
  emit({ e: 'sound', id: 'wonder' })
}

/** Vyplenění pole s divem nebo staveništěm. Vrací text pro plenícího, nebo null, když tu nic takového není. */
export function sackMarvel(s: GameState, i: number, by: string): string | null {
  const m = marvelAt(s, i), owner = s.tiles[i].owner, x = i % s.W, y = (i / s.W) | 0
  if (m && !m.ruin) {
    m.ruin = true
    if (owner >= 0) note(s, owner, `${by} vyplenili váš div ${BUILDINGS[m.id].name}. Neplatí, dokud ho hrabáči neopraví.`, 'bad', x, y)
    return `Div ${BUILDINGS[m.id].name} je vypleněn: majiteli neplatí, dokud ho neopraví.`
  }
  const site = siteAt(s, i)
  if (site) {
    const c = site.city
    // Staveniště je pryč; rozestavěná výroba z poloviny propadne.
    if (site.current) { c.prod = Math.floor(c.prod * (1 - MARVEL.sitePillage)); c.build = null }
    c.queue = c.queue.filter(q => !(q.kind === 'building' && q.id === site.id))
    note(s, c.owner, `${by} rozbořili staveniště divu ${BUILDINGS[site.id].name} u sídla ${c.name}. Stavbu je třeba zadat znovu${site.current ? '; polovina vložené výroby je pryč' : ''}.`, 'bad', x, y)
    return `Staveniště divu ${BUILDINGS[site.id].name} je rozbořeno.`
  }
  return null
}
/** Dá se na poli plenit div nebo staveniště? */
export const marvelLoot = (s: GameState, i: number): boolean => { const m = marvelAt(s, i); return (!!m && !m.ruin) || !!siteAt(s, i) }

/** Sídlo dobyto: dobyvatel se dozví, které divy s ním získal, a bývalý majitel, o které přišel. */
export function marvelCityLost(s: GameState, c: City, from: number, to: number): void {
  for (const m of s.marvels ?? []) if (s.tiles[m.tile].city === c.id) {
    const x = m.tile % s.W, y = (m.tile / s.W) | 0, name = BUILDINGS[m.id].name
    if (to !== barbId(s)) note(s, to, `Se sídlem ${c.name} jste získali div hvozdu: ${name}${m.ruin ? ' (vypleněný, je třeba ho opravit)' : ''}.`, 'good', x, y)
    if (from !== barbId(s)) note(s, from, `Se sídlem ${c.name} jste přišli o div hvozdu: ${name}.`, 'bad', x, y)
  }
}
export { MARVEL_IDS }
