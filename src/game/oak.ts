// Projekt Starý dub: strom, který dorůstá u sídla, žaludové praky na polích a odpal obřího žaludu.
import { BUILDINGS, NATIONS, OAK, OAK_STAGES, TERRAIN, acornWord, type BuildingId } from './data.ts'
import { hexDist } from './hex.ts'
import { log } from './log.ts'
import { rand } from './rng.ts'
import {
  assignWorkers, atWar, checkElimination, checkVictory, cityAt, cityById, citiesOf, emit, idx, isCivilian, isWinter, killUnit, meet, neighbors,
  note, noteAll, shiftAttitude, shrink, unitsAt, updateLinks, updateVisibility,
} from './rules.ts'
import { pruneRoutes } from './trade.ts'
import { barbId, type City, type GameState, type Oak, type Sling, type Tile, type Unit } from './types.ts'

const nm = (s: GameState, pid: number): string => (pid === barbId(s) ? 'Krysáci' : NATIONS[s.players[pid].nation].name)

/** Starý dub rodu (rod smí mít jeden), nebo nic. */
export function oakOf(s: GameState, pid: number): Oak | undefined { return s.oaks?.find(o => o.owner === pid) }
export function oakAt(s: GameState, i: number): Oak | undefined { return s.oaks?.find(o => o.tile === i) }
export function slingAt(s: GameState, i: number): Sling | undefined { return s.slings?.find(o => o.tile === i) }
export function slingsOf(s: GameState, pid: number): Sling[] { return (s.slings ?? []).filter(o => o.owner === pid) }
/** Dospělý dub: jen s ním praky střílejí. */
export const oakGrown = (o: Oak | undefined): boolean => !!o && o.stage >= OAK.stages
export const oakStageName = (o: Oak): string => OAK_STAGES[Math.min(o.stage, OAK.stages)]
/** Kolik tahů růstu zbývá do dospělosti (zima se nepočítá). */
export function oakLeft(o: Oak): number { return Math.max(0, (OAK.stages - o.stage) * OAK.stageTurns - o.grow) }
/** Pole je zarostlé zdivočelým hvozdem po dopadu žaludu. */
export const isWild = (s: GameState, t: Tile): boolean => (t.wild ?? 0) >= s.turn
/** Na poli stojí strom nebo prak: hrabáči tu nic nestaví a les se nemýtí. */
export const oakBusy = (s: GameState, i: number): boolean => !!oakAt(s, i) || !!slingAt(s, i)

function siteFree(s: GameState, c: City, i: number): boolean {
  const t = s.tiles[i]
  return t.city === c.id && t.owner === c.owner && TERRAIN[t.t].land && TERRAIN[t.t].passable && !t.special && !oakBusy(s, i) && !isWild(s, t) && !s.cities.some(o => idx(s, o.x, o.y) === i)
}

/** Pole sídla, kam lze zasadit Starý dub: les na jeho území; když žádný nemá, jakákoli volná souš (les na ní vyroste se stromem). */
export function oakSites(s: GameState, c: City): number[] {
  const all = s.tiles.map((_, i) => i).filter(i => siteFree(s, c, i))
  const forest = all.filter(i => s.tiles[i].forest)
  return forest.length ? forest : all
}
/** Pole sídla, kde může stát žaludový prak: volná souš bez lesa (když jiná není, i les). */
export function slingSites(s: GameState, c: City): number[] {
  const all = s.tiles.map((_, i) => i).filter(i => siteFree(s, c, i))
  const open = all.filter(i => !s.tiles[i].forest)
  return open.length ? open : all
}

/** Pole, kam sídlo strom nebo prak postaví: hráčova volba, jinak co nejblíž sídlu a tam, kde se nejméně zničí. */
export function pickSite(s: GameState, c: City, kind: 'oak' | 'sling'): number | null {
  const sites = kind === 'oak' ? oakSites(s, c) : slingSites(s, c)
  if (c.site !== undefined && sites.includes(c.site)) return c.site
  const cost = (i: number) => {
    const t = s.tiles[i]
    return hexDist(i % s.W, (i / s.W) | 0, c.x, c.y) * 4 + (t.imp ? 3 : 0) + (t.res ? 6 : 0) + (t.road ? 1 : 0) + (kind === 'sling' && t.t === 'hills' ? -1 : 0)
  }
  return sites.sort((a, b) => cost(a) - cost(b) || a - b)[0] ?? null
}

/** Proč sídlo nemůže stavět Projekt Starý dub nebo prak, nebo null. */
export function oakBuildBlock(s: GameState, c: City, id: 'oak' | 'sling'): string | null {
  const is = (it: City['build']) => it?.kind === 'building' && it.id === 'oak'
  if (id === 'oak') {
    if (oakOf(s, c.owner)) return 'Rod už svůj Starý dub má.'
    if (s.cities.some(o => o.owner === c.owner && o.id !== c.id && (is(o.build) || o.queue.some(is)))) return 'Projekt Starý dub už běží v jiném sídle.'
    return oakSites(s, c).length ? null : 'Sídlo nemá pole, kam strom zasadit.'
  }
  return slingSites(s, c).length ? null : 'Sídlo nemá volné pole pro prak.'
}

function clearTile(t: Tile): void { t.imp = null; delete t.ruin; delete t.job; delete t.jobLeft }

/** Sídlo dostavělo Projekt Starý dub nebo prak: zasadí strom, nebo postaví prak na vybrané pole. */
export function oakBuilt(s: GameState, c: City, id: 'oak' | 'sling'): boolean {
  const i = pickSite(s, c, id)
  if (i === null) return false
  const t = s.tiles[i], x = i % s.W, y = (i / s.W) | 0, me = c.owner
  clearTile(t)
  delete c.site
  if (id === 'oak') {
    t.forest = true
    ;(s.oaks ??= []).push({ owner: me, city: c.id, tile: i, stage: 0, grow: 0 })
    // O stromu se dozví celý svět: kdo sázejícího dosud neznal, teď ho zná.
    for (const o of s.players) if (o.id !== me && o.id !== barbId(s) && o.alive) meet(s, me, o.id)
    noteAll(s, `Čenichové hlásí: ${nm(s, me)} sázejí u sídla ${c.name} Starý dub. Až dospěje, ponese obří žaludy pro praky s dostřelem přes celý kraj. Kdo na strom postaví vojsko, pokácí ho.`, 'war', x, y,
      { [me]: `Projekt Starý dub, hlášení č. 1: sazenice zasazena u sídla ${c.name}. Do dospělosti zbývá ${oakLeft(oakOf(s, me)!)} tahů růstu (v zimě neroste). Střežte ji: nepřítel, který na ní začne tah, ji zničí. Soupeři na dosah proti ní vytáhnou hned, smlouvy je nezastaví.` })
    for (const o of s.players) if (o.human && o.alive && o.id !== me) s.popups.push({ pid: o.id, title: 'Projekt Starý dub', text: `Hlášení čenichů: ${nm(s, me)} zasadili u sídla ${c.name} Starý dub. Až dospěje (${oakLeft(oakOf(s, me)!)} tahů růstu, v zimě neroste), ponese obří žaludy a jejich praky dostřelí kamkoli. Strom lze pokácet: stačí, aby na něm vaše vojsko začalo tah.`, oak: { by: me, kind: 'planted' } })
    emit({ e: 'sound', id: 'wonder' })
  } else {
    ;(s.slings ??= []).push({ owner: me, city: c.id, tile: i, ready: s.turn })
    note(s, me, `${c.name}: Velký žaludový prak stojí. ${oakGrown(oakOf(s, me)) ? `Odpal stojí ${OAK.shot} ${acornWord(OAK.shot)}.` : 'Střílet začne, až Starý dub dospěje.'}`, 'good', x, y)
  }
  assignWorkers(s, c)
  updateLinks(s)
  log(s, me, 'dub', () => `${id === 'oak' ? 'zasazen Starý dub' : 'postaven prak'} u ${c.name} na ${x},${y}`)
  return true
}

/** Konec tahu rodu: jeho strom roste (v zimě ne). */
export function growOak(s: GameState, pid: number): void {
  const o = oakOf(s, pid)
  if (!o || oakGrown(o) || isWinter(s)) return
  if (++o.grow < OAK.stageTurns) return
  o.grow = 0; o.stage++
  const c = cityById(s, o.city), x = o.tile % s.W, y = (o.tile / s.W) | 0
  if (oakGrown(o)) {
    const n = slingsOf(s, pid).length
    noteAll(s, `Čenichové hlásí: Starý dub rodu ${nm(s, pid)} dospěl a nese obří žaludy.`, 'war', x, y,
      { [pid]: `Projekt Starý dub, hlášení č. ${o.stage + 1}: strom u sídla ${c?.name ?? ''} dospěl a nese obří žaludy. ${n ? `Praky jsou připraveny (${n}).` : 'Postavte Velký žaludový prak.'}` })
  } else {
    note(s, pid, `Projekt Starý dub, hlášení č. ${o.stage + 1}: ${oakStageName(o).toLowerCase()} u sídla ${c?.name ?? ''} roste podle plánu. Do dospělosti zbývá ${oakLeft(o)} tahů.`, 'info', x, y)
  }
}

/** Začátek tahu rodu: jeho vojsko, které stojí na cizím stromě, s nímž válčí, ho o stupeň pokácí; sazenici zničí. */
export function fellOaks(s: GameState, pid: number): void {
  for (const o of [...(s.oaks ?? [])]) {
    if (o.owner === pid || !atWar(s, pid, o.owner)) continue
    const u = s.units.find(v => v.owner === pid && !isCivilian(v) && idx(s, v.x, v.y) === o.tile)
    if (!u) continue
    const x = o.tile % s.W, y = (o.tile / s.W) | 0
    o.stage--; o.grow = 0
    if (o.stage < 0) {
      s.oaks = s.oaks!.filter(q => q !== o)
      noteAll(s, `${nm(s, pid)} pokáceli Starý dub rodu ${nm(s, o.owner)}.`, 'war', x, y, { [pid]: `Starý dub rodu ${nm(s, o.owner)} je pokácen. Projekt musí začít znovu.`, [o.owner]: `Projekt Starý dub: ${nm(s, pid)} strom pokáceli. Projekt musí začít znovu.` })
    } else {
      note(s, pid, `Kácíte Starý dub rodu ${nm(s, o.owner)}: zbyl z něj ${oakStageName(o).toLowerCase()}. Další tah na místě ho zmenší znovu.`, 'good', x, y)
      note(s, o.owner, `Projekt Starý dub: ${nm(s, pid)} strom kácejí, zbyl z něj ${oakStageName(o).toLowerCase()}. Praky mlčí, dokud znovu nedospěje. Vyžeňte je!`, 'bad', x, y)
    }
    log(s, pid, 'dub', () => `kácen dub rodu ${nm(s, o.owner)}, stupeň ${o.stage}`)
  }
}

/** Sídlo změnilo majitele nebo zaniklo: strom přejde k dobyvateli (má-li už svůj, padne), praky na jeho polích zaniknou. */
export function oakCityLost(s: GameState, c: City, to: number | null): void {
  for (const o of [...(s.oaks ?? [])]) {
    if (o.city !== c.id) continue
    if (to === null || to === barbId(s) || oakOf(s, to)) s.oaks = s.oaks!.filter(q => q !== o)
    else {
      note(s, to, `Se sídlem ${c.name} jste získali Starý dub (${oakStageName(o).toLowerCase()}).`, 'good', o.tile % s.W, (o.tile / s.W) | 0)
      o.owner = to
    }
  }
  if (s.slings) s.slings = s.slings.filter(q => q.city !== c.id)
}

/** Nepřítel prak vyplenil: je pryč. */
export function sackSling(s: GameState, sl: Sling): void { s.slings = (s.slings ?? []).filter(q => q !== sl) }

/** Sídlo zničené obřím žaludem zmizí z mapy; sídelní město se střelci počítá jako dobyté. */
export function razeCity(s: GameState, c: City, by: number): void {
  const old = c.owner
  for (const u of unitsAt(s, c.x, c.y)) killUnit(s, u)
  if (c.seat >= 0) (s.razed ??= []).push({ seat: c.seat, by })
  oakCityLost(s, c, null)
  s.cities = s.cities.filter(o => o !== c)
  for (const t of s.tiles) if (t.city === c.id) { t.city = -1; t.owner = -1 }
  if (c.capital) { const next = citiesOf(s, old).sort((a, b) => b.pop - a.pop)[0]; if (next) next.capital = true }
  for (const p of s.players) if (p.siege?.city === c.id) p.siege = null
  for (const u of s.units) { if (u.tradeTo === c.id) delete u.tradeTo; if (u.origin === c.id) delete u.origin }
  pruneRoutes(s)
  for (const o of s.cities) assignWorkers(s, o)
  updateLinks(s)
  for (const p of s.players) if (p.alive) updateVisibility(s, p.id)
  checkElimination(s, old)
}

/** Proč prak na poli `from` nemůže vystřelit na pole x, y, nebo null. */
export function acornBlock(s: GameState, pid: number, from: number, x: number, y: number): string | null {
  const sl = slingAt(s, from), p = s.players[pid]
  if (!sl || sl.owner !== pid) return 'Tady váš prak nestojí.'
  if (x < 0 || y < 0 || x >= s.W || y >= s.H) return 'Cíl leží mimo mapu.'
  const o = oakOf(s, pid)
  if (!o) return 'Bez Starého dubu není čím střílet.'
  if (!oakGrown(o)) return `Starý dub ještě nedospěl (${oakStageName(o).toLowerCase()}, zbývá ${oakLeft(o)} tahů růstu).`
  if (sl.ready > s.turn) return `Prak se nabíjí: ještě ${sl.ready - s.turn} ${sl.ready - s.turn === 1 ? 'tah' : sl.ready - s.turn < 5 ? 'tahy' : 'tahů'}.`
  if (p.gold < OAK.shot) return `Odpal stojí ${OAK.shot} ${acornWord(OAK.shot)}, máte ${p.gold}.`
  const target = cityAt(s, x, y)
  if (target?.owner === pid) return 'Na vlastní sídlo se nestřílí.'
  if (target?.state) return 'Svobodné kmeny obří žalud nezasáhne.'
  // Zásah a tlaková vlna smějí dopadnout jen na ty, s kým rod válčí (a na vlastní).
  const hit = new Set<number>()
  const ti = idx(s, x, y)
  if (target) hit.add(target.owner)
  if (s.tiles[ti].owner >= 0) hit.add(s.tiles[ti].owner)
  for (const [ax, ay] of [[x, y] as [number, number], ...neighbors(s, x, y)]) for (const u of unitsAt(s, ax, ay)) hit.add(u.owner)
  for (const q of hit) if (q !== pid && q !== barbId(s) && !atWar(s, pid, q)) return `S rodem ${nm(s, q)} neválčíte. Nejdřív vyhlaste válku.`
  return null
}

/** Odpálí obří žalud z praku na poli `from` na pole x, y. */
export function fireAcorn(s: GameState, pid: number, from: number, x: number, y: number): boolean {
  if (acornBlock(s, pid, from, x, y)) return false
  const sl = slingAt(s, from)!, p = s.players[pid], ti = idx(s, x, y)
  p.gold -= OAK.shot
  sl.ready = s.turn + OAK.reload
  const first = !s.players.some(q => q.shots)
  p.shots = (p.shots ?? 0) + 1
  // Let žaludu se přehraje dřív než pády jednotek.
  emit({ e: 'acorn', from: [from % s.W, (from / s.W) | 0], to: [x, y], by: pid, razed: !!cityAt(s, x, y) && cityAt(s, x, y)!.pop <= OAK.pop })
  // Jednotky: na cílovém poli padnou všechny, na sousedních přijdou o životy.
  const owners = new Set<number>()
  for (const u of unitsAt(s, x, y)) { owners.add(u.owner); killUnit(s, u) }
  for (const [ax, ay] of neighbors(s, x, y)) for (const u of unitsAt(s, ax, ay)) {
    owners.add(u.owner)
    u.hp -= OAK.splash
    if (u.hp <= 0) killUnit(s, u)
  }
  // Sídlo: obyvatelé, palisády a stavby; malé sídlo zanikne.
  const c = cityAt(s, x, y)
  let razed = false
  if (c) {
    owners.add(c.owner)
    const victim = c.owner, name = c.name
    if (c.pop <= OAK.pop) {
      razed = true
      razeCity(s, c, pid)
      noteAll(s, `Obří žalud rodu ${nm(s, pid)} srovnal se zemí sídlo ${name} (${nm(s, victim)}). Na jeho místě roste houští.`, 'war', x, y, { [pid]: `Zásah: sídlo ${name} (${nm(s, victim)}) přestalo existovat.`, [victim]: `Obří žalud rodu ${nm(s, pid)} zničil sídlo ${name}. Nezbylo nic.` })
    } else {
      shrink(s, c, OAK.pop, 'acorn')
      const lost: BuildingId[] = c.buildings.filter(b => b === 'walls' || b === 'bastion')
      const rest = c.buildings.filter(b => b !== 'walls' && b !== 'bastion' && b !== 'wonder')
      for (let k = 0; k < OAK.ruin && rest.length; k++) lost.push(...rest.splice(Math.floor(rand(s) * rest.length), 1))
      c.buildings = c.buildings.filter(b => !lost.includes(b))
      delete c.wallDmg
      c.food = 0
      assignWorkers(s, c)
      const what = lost.length ? ` Zničeno: ${lost.map(b => BUILDINGS[b].name).join(', ')}.` : ''
      noteAll(s, `Obří žalud rodu ${nm(s, pid)} dopadl na sídlo ${name} (${nm(s, victim)}).`, 'war', x, y, { [pid]: `Zásah: sídlo ${name} ztratilo ${OAK.pop} obyvatel, zbývá ${c.pop}.${what}`, [victim]: `Obří žalud rodu ${nm(s, pid)} dopadl na ${name}: ${OAK.pop} obyvatel je pryč, zbývá ${c.pop}.${what}` })
    }
  } else note(s, pid, 'Obří žalud dopadl. Kraj kolem zarůstá houštím.', 'info', x, y)
  // Spad: zdivočelý hvozd na cílovém poli a kolem něj. Stromy a praky v něm padnou.
  for (const [ax, ay] of [[x, y] as [number, number], ...neighbors(s, x, y)]) {
    const i = idx(s, ax, ay), t = s.tiles[i]
    if (!TERRAIN[t.t].land || cityAt(s, ax, ay)) continue
    t.wild = s.turn + OAK.wild
    clearTile(t)
    if (t.road) t.roadRuin = true
    if (t.owner >= 0) owners.add(t.owner)
    if (i === ti) {
      const o = oakAt(s, i), q = slingAt(s, i)
      if (o) { s.oaks = s.oaks!.filter(v => v !== o); note(s, o.owner, 'Projekt Starý dub: strom zničen přímým zásahem.', 'bad', ax, ay) }
      if (q) sackSling(s, q)
    }
  }
  for (const q of owners) if (q !== pid && q !== barbId(s) && s.players[q].alive && !razed) note(s, q, `Obří žalud rodu ${nm(s, pid)} dopadl ve vašem kraji. Pole kolem zarostla houštím na ${OAK.wild} tahů.`, 'bad', x, y)
  for (const o of s.cities) assignWorkers(s, o)
  updateLinks(s)
  // Svět si to pamatuje: všechny rody na střelce zanevřou.
  for (const q of s.players) if (q.id !== pid && q.alive) shiftAttitude(s, q.id, pid, p.shots === 1 ? OAK.attFirst : OAK.attNext)
  if (first) for (const q of s.players) if (q.human && q.alive) s.popups.push({ pid: q.id, title: 'První obří žalud', text: `V ${s.turn}. tahu odpálili ${nm(s, pid)} první obří žalud. Kde dopadl, roste jen houští a kraj už nebude jako dřív. Od této chvíle může obří žalud dopadnout kdekoli.`, oak: { by: pid, kind: 'first' } })
  log(s, pid, 'dub', () => `odpal na ${x},${y}${c || razed ? ` (sídlo${razed ? ' zničeno' : ''})` : ''}, odpal č. ${p.shots}`)
  for (const q of s.players) if (q.alive) updateVisibility(s, q.id)
  // Střelec dopad vidí: zasažená pole má do příštího přepočtu výhledu odkrytá.
  for (const [ax, ay] of [[x, y] as [number, number], ...neighbors(s, x, y)]) { p.visible[idx(s, ax, ay)] = 1; p.explored[idx(s, ax, ay)] = 1 }
  checkVictory(s)
  return true
}

/** Jednotka stojí na cizím stromě, se kterým její rod válčí (příští tah ho pokácí). */
export function fellingAt(s: GameState, u: Unit): Oak | undefined {
  const o = oakAt(s, idx(s, u.x, u.y))
  return o && o.owner !== u.owner && !isCivilian(u) && atWar(s, u.owner, o.owner) ? o : undefined
}
