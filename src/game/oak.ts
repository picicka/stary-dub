// Projekt Starý dub: vědecký projekt rodu. Sazenice se sází na vlastní pole a roste vědou, žaludové praky stojí na polích a střílejí obří žaludy.
import { marvelBusy, sackMarvel } from './marvel.ts'
import { BUILDINGS, NATIONS, OAK, OAK_STAGES, TERRAIN, TUNE, UNITS, acornWord, type BuildingId } from './data.ts'
import { hexDist } from './hex.ts'
import { log } from './log.ts'
import { rand } from './rng.ts'
import {
  allied, assignWorkers, atWar, checkElimination, checkVictory, cityAt, cityById, citiesOf, emit, gamePace, hasTech, idx, isWinter, hasEmbassy, killUnit, meet, neighbors,
  note, noteAll, playerIncome, shiftAttitude, shrink, unitsAt, updateLinks, updateVisibility,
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
/** Kolik vědy stojí celý projekt (s délkou hry se mění stejně jako ceny technologií). */
export const oakCost = (s: GameState): number => Math.max(OAK.stages, Math.round(OAK.cost * gamePace(s)))
/** Kolik vědy je třeba na stupeň `k` (0 = sazenice). */
export const oakStageCost = (s: GameState, k: number): number => Math.ceil(oakCost(s) * k / OAK.stages)
/** Sídlo, na jehož území strom stojí. */
export const oakCity = (s: GameState, o: Oak): City | undefined => cityById(s, s.tiles[o.tile].city)
/** Kolik vědy projektu chybí do dospělosti. */
export const oakNeed = (s: GameState, o: Oak): number => Math.max(0, oakCost(s) - o.sci)
/** Odhad, kolik tahů zbývá do dospělosti při dnešní vědě majitele (zima se nepočítá: v ní strom neroste). */
export function oakLeft(s: GameState, o: Oak): number {
  if (oakGrown(o)) return 0
  return Math.max(1, Math.ceil(oakNeed(s, o) / Math.max(1, playerIncome(s, o.owner).sci)))
}
/** Běží rodu projekt (věda jde do stromu)? */
export const oakWorking = (s: GameState, pid: number): boolean => !!s.players[pid].oakWork && !!oakOf(s, pid) && !oakGrown(oakOf(s, pid))
/** Pole je zarostlé zdivočelým hvozdem po dopadu žaludu. */
export const isWild = (s: GameState, t: Tile): boolean => (t.wild ?? 0) >= s.turn
/** Na poli stojí strom nebo prak: hrabáči tu nic nestaví a les se nemýtí. */
export const oakBusy = (s: GameState, i: number): boolean => !!oakAt(s, i) || !!slingAt(s, i)

/** Volné pole rodu: vlastní souš bez sídla, zvláštního místa, stromu, praku a houští. */
function tileFree(s: GameState, pid: number, i: number): boolean {
  const t = s.tiles[i]
  return t.owner === pid && TERRAIN[t.t].land && TERRAIN[t.t].passable && !t.special && !oakBusy(s, i) && !marvelBusy(s, i) && !isWild(s, t) && !s.cities.some(o => idx(s, o.x, o.y) === i)
}
const tilesOf = (s: GameState, pid: number): number[] => s.tiles.map((_, i) => i).filter(i => tileFree(s, pid, i))

/** Pole, kam rod smí zasadit Starý dub: kterékoli volné pole na vlastním území (les na něm vyroste se stromem). */
export function oakTiles(s: GameState, pid: number): number[] { return tilesOf(s, pid) }
/** Pole na území sídla, kam lze strom zasadit (les, má-li ho). Pomocné: výchozí místo pro rádce a zkoušku. */
export function oakSites(s: GameState, c: City): number[] {
  const all = tilesOf(s, c.owner).filter(i => s.tiles[i].city === c.id)
  const forest = all.filter(i => s.tiles[i].forest)
  return forest.length ? forest : all
}
/** Pole, kde může stát žaludový prak: kterékoli volné pole na území rodu, nejlépe bez lesa. Sídlo ho jen vyrobí. */
export function slingSites(s: GameState, c: City): number[] {
  const all = tilesOf(s, c.owner)
  const open = all.filter(i => !s.tiles[i].forest)
  return open.length ? open : all
}

/** Pole, kam sídlo postaví prak (nebo kam se u něj zasadí strom): hráčova volba, jinak co nejblíž sídlu a tam, kde se nejméně zničí. */
export function pickSite(s: GameState, c: City, kind: 'oak' | 'sling'): number | null {
  const sites = kind === 'oak' ? oakSites(s, c) : slingSites(s, c)
  if (c.site !== undefined && sites.includes(c.site)) return c.site
  const cost = (i: number) => {
    const t = s.tiles[i]
    return hexDist(i % s.W, (i / s.W) | 0, c.x, c.y) * 4 + (t.imp ? 3 : 0) + (t.res ? 6 : 0) + (t.road ? 1 : 0) + (kind === 'sling' && t.t === 'hills' ? -1 : 0)
  }
  return sites.sort((a, b) => cost(a) - cost(b) || a - b)[0] ?? null
}

/** Proč sídlo nemůže stavět prak, nebo null. Strom se v sídle nestaví vůbec: je to vědecký projekt. */
export function oakBuildBlock(s: GameState, c: City, id: 'oak' | 'sling'): string | null {
  if (id === 'oak') return 'Projekt Starý dub se nestaví v sídle: zakládá se ve výzkumu.'
  return s.tiles.some((_, i) => tileFree(s, c.owner, i)) ? null : 'Rod nemá volné pole pro prak.'
}

/** Proč rod nemůže projekt založit (zasadit sazenici na pole `i`; bez pole jen obecné podmínky), nebo null. */
export function oakPlantBlock(s: GameState, pid: number, i?: number): string | null {
  const p = s.players[pid]
  if (!hasTech(p, BUILDINGS.oak.tech!)) return 'Projekt Starý dub odemkne Kalendář hvozdu.'
  if (oakOf(s, pid)) return 'Rod už svůj Starý dub má.'
  if (i === undefined) return oakTiles(s, pid).length ? null : 'Rod nemá volné pole, kam strom zasadit.'
  return tileFree(s, pid, i) ? null : 'Sem strom zasadit nejde: musí to být volné pole na vašem území.'
}

function clearTile(t: Tile): void { t.imp = null; delete t.ruin; delete t.job; delete t.jobLeft }

/** Založení projektu: sazenice na vybraném poli a věda rodu jde do stromu. */
export function plantOak(s: GameState, pid: number, i: number): boolean {
  if (oakPlantBlock(s, pid, i)) return false
  const t = s.tiles[i], x = i % s.W, y = (i / s.W) | 0, p = s.players[pid]
  clearTile(t)
  t.forest = true
  // Sazenice je tajemství (15. 12. 2026): ví o ní jen majitel, spojenci a kdo na ni dohlédne. Dospělý dub uvidí všichni.
  const tree: Oak = { owner: pid, tile: i, stage: 0, sci: 0, known: [pid] }
  ;(s.oaks ??= []).push(tree)
  p.oakWork = true
  note(s, pid, `Projekt Starý dub, hlášení č. 1: sazenice zasazena. Roste vaší vědou: projekt stojí ${oakCost(s)} vědy a ${OAK.fee} ${acornWord(OAK.fee)} za tah, při dnešní vědě asi ${oakLeft(s, tree)} tahů (v zimě neroste a věda se mění na žaludy). Ví o ní jen spojenec a kdo na ni dohlédne – držte cizí čenichy dál. Kdo se o ní dozví a dosáhne na vás, vytáhne hned a smlouvy ho nezastaví; nepřátelské pěší vojsko, které na ní začne tah, ji zničí.`, 'war', x, y)
  for (const o of s.players) if (o.id !== pid && o.id !== barbId(s) && o.alive && (allied(s, o.id, pid) || (!TUNE.oakHidden && hasEmbassy(s, o.id, pid)) || o.visible[i])) revealOak(s, tree, o.id)
  emit({ e: 'sound', id: 'wonder' })
  const c = oakCity(s, tree)
  if (c) assignWorkers(s, c)
  updateLinks(s)
  log(s, pid, 'dub', () => `zasazen Starý dub u ${c?.name ?? '?'} na ${x},${y}`)
  return true
}

/** Sídlo dostavělo prak: postaví ho na vybrané pole. S `oak` zasadí strom na pole sídla (pomocné: zkouška, testy). */
export function oakBuilt(s: GameState, c: City, id: 'oak' | 'sling'): boolean {
  const i = pickSite(s, c, id)
  if (i === null) return false
  delete c.site
  if (id === 'oak') return plantOak(s, c.owner, i)
  const t = s.tiles[i], x = i % s.W, y = (i / s.W) | 0, me = c.owner
  clearTile(t)
  ;(s.slings ??= []).push({ owner: me, city: c.id, tile: i, ready: s.turn })
  note(s, me, `${c.name}: Velký žaludový prak stojí. ${oakGrown(oakOf(s, me)) ? `Odpal stojí ${OAK.shot} ${acornWord(OAK.shot)}.` : 'Střílet začne, až Starý dub dospěje.'}`, 'good', x, y)
  for (const o of s.cities) if (o.owner === me) assignWorkers(s, o)
  updateLinks(s)
  log(s, me, 'dub', () => `postaven prak z ${c.name} na ${x},${y}`)
  return true
}

/** Ví rod `pid` o stromu? */
export function oakKnown(o: Oak, pid: number): boolean { return o.owner === pid || !o.known || o.known.includes(pid) }
/** Stromy, o kterých rod ví (vlastní i cizí). */
export function knownOaks(s: GameState, pid: number): Oak[] { return (s.oaks ?? []).filter(o => oakKnown(o, pid)) }

/** Rod `pid` se dozvěděl o cizí sazenici: zapíše se mu, pozná jejího majitele a hráč dostane hlášení. Majitel se dozví, že je strom prozrazen. */
export function revealOak(s: GameState, o: Oak, pid: number): void {
  if (oakKnown(o, pid)) return
  o.known!.push(pid)
  meet(s, o.owner, pid)
  const p = s.players[pid], c = oakCity(s, o), x = o.tile % s.W, y = (o.tile / s.W) | 0
  if (!p?.alive) return
  const text = `Hlášení čenichů: ${nm(s, o.owner)} pěstují u sídla ${c?.name ?? ''} Starý dub (${oakStageName(o).toLowerCase()}). Až dospěje (asi ${oakLeft(s, o)} tahů, v zimě neroste), ponese obří žaludy a jejich praky dostřelí kamkoli. Strom lze pokácet: stačí, aby na něm vaše pěší vojsko začalo tah.`
  note(s, pid, text, 'war', x, y)
  if (p.human) s.popups.push({ pid, title: 'Projekt Starý dub', text, oak: { by: o.owner, kind: 'planted' } })
  note(s, o.owner, `Projekt Starý dub: ${nm(s, pid)} o vašem stromu vědí.`, 'bad', x, y)
  log(s, pid, 'dub', () => `odhalen strom rodu ${nm(s, o.owner)}, stupeň ${o.stage}`)
}

/** Po přepočtu výhledu: rod se dozví o každé cizí sazenici, na jejíž pole právě vidí. */
export function spotOaks(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p?.alive) return
  for (const o of s.oaks ?? []) if (o.known && !oakKnown(o, pid) && p.visible[o.tile]) revealOak(s, o, pid)
}

/** Strom vyrostl o stupeň (nebo dospěl): hlášení a u dospělého konec tajemství. */
function oakStageUp(s: GameState, o: Oak): void {
  const pid = o.owner, c = oakCity(s, o), x = o.tile % s.W, y = (o.tile / s.W) | 0
  if (oakGrown(o)) {
    // Dospělý dub ční nad hvozdem: ví o něm každý. Věda rodu se vrací k výzkumu.
    delete o.known
    delete o.stalled
    delete s.players[pid].oakWork
    for (const q of s.players) if (q.id !== pid && q.id !== barbId(s) && q.alive) meet(s, pid, q.id)
    const n = slingsOf(s, pid).length
    noteAll(s, `Čenichové hlásí: Starý dub rodu ${nm(s, pid)} dospěl a nese obří žaludy.`, 'war', x, y,
      { [pid]: `Projekt Starý dub, hlášení č. ${o.stage + 1}: strom u sídla ${c?.name ?? ''} dospěl a nese obří žaludy. Věda se vrací k výzkumu. ${n ? `Praky jsou připraveny (${n}).` : 'Postavte Velký žaludový prak.'}` })
  } else {
    note(s, pid, `Projekt Starý dub, hlášení č. ${o.stage + 1}: ${oakStageName(o).toLowerCase()} u sídla ${c?.name ?? ''} roste podle plánu. Do dospělosti zbývá asi ${oakLeft(s, o)} tahů.`, 'info', x, y)
  }
}

/** Přičte stromu vědu a přepočítá stupeň. */
export function oakFeed(s: GameState, o: Oak, sci: number): void {
  o.sci = Math.min(oakCost(s), o.sci + sci)
  while (!oakGrown(o) && o.sci >= oakStageCost(s, o.stage + 1)) { o.stage++; oakStageUp(s, o) }
}

/**
 * Konec tahu rodu: běží-li projekt, strhne poplatek a věda tahu jde do stromu. V zimě strom neroste a věda se mění na žaludy;
 * bez žaludů na poplatek projekt stojí (nehroutí se) a věda jde do běžného výzkumu. Vrací vědu, která zbyla pro výzkum.
 */
export function oakTick(s: GameState, pid: number, sci: number): number {
  const p = s.players[pid], o = oakOf(s, pid)
  if (!p.oakWork) return sci
  if (!o || oakGrown(o)) { delete p.oakWork; return sci }
  const x = o.tile % s.W, y = (o.tile / s.W) | 0
  if (isWinter(s)) {
    p.gold += Math.floor(sci * OAK.winterRate)
    p.gold -= Math.min(OAK.fee, p.gold)
    return 0
  }
  if (p.gold < OAK.fee) {
    if (!o.stalled) note(s, pid, `Projekt Starý dub stojí: v pokladně není ${OAK.fee} ${acornWord(OAK.fee)} na tah. Věda jde zatím do výzkumu; strom počká.`, 'bad', x, y)
    o.stalled = true
    return sci
  }
  delete o.stalled
  p.gold -= OAK.fee
  oakFeed(s, o, sci)
  return 0
}

/** Zapne nebo vypne projekt (věda do stromu, nebo do výzkumu). Vložená věda ve stromu zůstává. */
export function setOakWork(s: GameState, pid: number, on: boolean): string | null {
  const p = s.players[pid], o = oakOf(s, pid)
  if (!on) { delete p.oakWork; return null }
  if (!o) return 'Nejdřív zasaďte sazenici.'
  if (oakGrown(o)) return 'Starý dub už dospěl.'
  p.oakWork = true
  return null
}

/** Kácet umí jen pěší vojsko: čenich, rychlí útočníci, stroje ani plavidla strom neporazí. */
export function canFell(u: Unit): boolean { const d = UNITS[u.type]; return !d.civilian && !d.mounted && !d.siege && !d.naval && u.type !== 'scout' }

/** Začátek tahu rodu: jeho pěší vojsko, které stojí na cizím stromě, s nímž válčí, ho o stupeň pokácí; sazenici zničí. */
export function fellOaks(s: GameState, pid: number): void {
  for (const o of [...(s.oaks ?? [])]) {
    if (o.owner === pid || !atWar(s, pid, o.owner) || s.players[pid].oakSpare?.includes(o.owner)) continue
    const u = s.units.find(v => v.owner === pid && canFell(v) && idx(s, v.x, v.y) === o.tile)
    if (!u) continue
    const x = o.tile % s.W, y = (o.tile / s.W) | 0
    // Pokácený stupeň bere i vědu, která do něj šla.
    o.stage--; o.sci = oakStageCost(s, Math.max(0, o.stage))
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

/** Strom přechází k rodu `to` (nebo zaniká: `to` je null, krysáci, rod s vlastním stromem, nebo je přebírání vypnuté). */
function oakPass(s: GameState, o: Oak, to: number | null): void {
  const from = o.owner, x = o.tile % s.W, y = (o.tile / s.W) | 0
  delete s.players[from].oakWork
  if (!TUNE.oakCapture || to === null || to === barbId(s) || oakOf(s, to)) {
    s.oaks = s.oaks!.filter(q => q !== o)
    note(s, from, 'Projekt Starý dub: strom je ztracen i s vědou, která do něj šla.', 'bad', x, y)
    log(s, from, 'dub', () => `strom zanikl (pole získal ${to === null ? 'nikdo' : nm(s, to)}), stupeň ${o.stage}`)
    return
  }
  o.owner = to
  delete o.stalled
  if (o.known && !o.known.includes(to)) o.known.push(to)
  note(s, to, `S polem jste získali Starý dub (${oakStageName(o).toLowerCase()}). Roste dál vaší vědou, když ve výzkumu zapnete projekt.`, 'good', x, y)
  note(s, from, `Projekt Starý dub: strom teď patří rodu ${nm(s, to)}.`, 'bad', x, y)
  log(s, to, 'dub', () => `strom převzat od rodu ${nm(s, from)}, stupeň ${o.stage}`)
}

/** Sídlo změnilo majitele nebo zaniklo: strom na jeho území přejde k dobyvateli (má-li už svůj, padne), praky na jeho polích zaniknou. */
export function oakCityLost(s: GameState, c: City, to: number | null): void {
  for (const o of [...(s.oaks ?? [])]) if (s.tiles[o.tile].city === c.id) oakPass(s, o, to)
  if (s.slings) s.slings = s.slings.filter(q => s.tiles[q.tile].city !== c.id)
}

/** Konec tahu: strom a praky patří tomu, komu patří pole pod nimi (hranice se mohly posunout). */
export function oakSync(s: GameState): void {
  for (const o of [...(s.oaks ?? [])]) { const w = s.tiles[o.tile].owner; if (w >= 0 && w !== o.owner) oakPass(s, o, w) }
  if (s.slings?.some(q => s.tiles[q.tile].owner >= 0 && s.tiles[q.tile].owner !== q.owner)) s.slings = s.slings.filter(q => !(s.tiles[q.tile].owner >= 0 && s.tiles[q.tile].owner !== q.owner))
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

/** Sídlo má Kryt pod kořeny: zásah je slabší a sídlo nezanikne. */
export const sheltered = (c: City): boolean => c.buildings.includes('shelter')
/** Kolik obyvatel sídlu vezme zásah obřím žaludem (sídlu s krytem zůstane aspoň jeden). */
export const acornLoss = (c: City): number => sheltered(c) ? Math.min(OAK.shelterPop, c.pop - 1) : OAK.pop
/** Srovná zásah sídlo se zemí? */
export const acornRazes = (c: City): boolean => !sheltered(c) && c.pop <= OAK.pop

/** Proč prak na poli `from` nemůže vystřelit na pole x, y, nebo null. */
export function acornBlock(s: GameState, pid: number, from: number, x: number, y: number): string | null {
  const sl = slingAt(s, from), p = s.players[pid]
  if (!sl || sl.owner !== pid) return 'Tady váš prak nestojí.'
  if (x < 0 || y < 0 || x >= s.W || y >= s.H) return 'Cíl leží mimo mapu.'
  const o = oakOf(s, pid)
  if (!o) return 'Bez Starého dubu není čím střílet.'
  if (!oakGrown(o)) return `Starý dub ještě nedospěl (${oakStageName(o).toLowerCase()}, asi ${oakLeft(s, o)} tahů).`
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
  emit({ e: 'acorn', from: [from % s.W, (from / s.W) | 0], to: [x, y], by: pid, razed: !!cityAt(s, x, y) && acornRazes(cityAt(s, x, y)!) })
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
    const loss = acornLoss(c)
    if (acornRazes(c)) {
      razed = true
      p.razedCities = (p.razedCities ?? 0) + 1
      razeCity(s, c, pid)
      noteAll(s, `Obří žalud rodu ${nm(s, pid)} srovnal se zemí sídlo ${name} (${nm(s, victim)}). Na jeho místě roste houští.`, 'war', x, y, { [pid]: `Zásah: sídlo ${name} (${nm(s, victim)}) přestalo existovat.`, [victim]: `Obří žalud rodu ${nm(s, pid)} zničil sídlo ${name}. Nezbylo nic.` })
    } else {
      shrink(s, c, loss, 'acorn')
      const lost: BuildingId[] = c.buildings.filter(b => b === 'walls' || b === 'bastion')
      const rest = c.buildings.filter(b => b !== 'walls' && b !== 'bastion' && b !== 'wonder')
      for (let k = 0; k < (sheltered(c) ? 0 : OAK.ruin) && rest.length; k++) lost.push(...rest.splice(Math.floor(rand(s) * rest.length), 1))
      c.buildings = c.buildings.filter(b => !lost.includes(b))
      delete c.wallDmg
      c.food = 0
      assignWorkers(s, c)
      const what = lost.length ? ` Zničeno: ${lost.map(b => BUILDINGS[b].name).join(', ')}.` : ''
      noteAll(s, `Obří žalud rodu ${nm(s, pid)} dopadl na sídlo ${name} (${nm(s, victim)}).`, 'war', x, y, { [pid]: `Zásah: sídlo ${name} ztratilo ${loss} obyvatel, zbývá ${c.pop}.${what}${sheltered(c) ? ' Zbytek přečkal v\u00a0krytu pod kořeny.' : ''}`, [victim]: `Obří žalud rodu ${nm(s, pid)} dopadl na ${name}: ${loss} obyvatel je pryč, zbývá ${c.pop}.${what}${sheltered(c) ? ` ${BUILDINGS.shelter.name} vydržel.` : ''}` })
    }
  } else note(s, pid, 'Obří žalud dopadl. Kraj kolem zarůstá houštím.', 'info', x, y)
  // Spad: zdivočelý hvozd na cílovém poli a kolem něj. Stromy a praky v něm padnou.
  for (const [ax, ay] of [[x, y] as [number, number], ...neighbors(s, x, y)]) {
    const i = idx(s, ax, ay), t = s.tiles[i]
    if (!TERRAIN[t.t].land || cityAt(s, ax, ay)) continue
    t.wild = s.turn + OAK.wild
    clearTile(t)
    // Div v dopadu je vypleněný (opraví se, až houští ustoupí), staveniště je pryč.
    sackMarvel(s, i, nm(s, pid))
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
  return o && o.owner !== u.owner && canFell(u) && atWar(s, u.owner, o.owner) ? o : undefined
}
