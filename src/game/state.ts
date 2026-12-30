// Založení hry, průběh celého kola a ukládání.
import { BASE_TURNS, THRONE_NAME, MAX_NATIONS, NATIONS, unitFor, TUNE, PLAYABLE, SCENARIOS, type Difficulty, type NationId, type ScenarioId, type TechId, DIFFICULTY } from './data.ts'
import { aiTurn, autoUnits, barbTurn } from './ai.ts'
import { generateScenario, handSeed, tierOf, type MapOptions, placeHuts } from './mapgen.ts'
import { rand, type RngHolder } from './rng.ts'
import { attitudeBase, eraOf, seasonNote, beginTurn, checkVictory, endPlayerTurn, foundCity, throneGuards, idx, makeUnit, neighbors, note, noteAll, unitsAt, updateVisibility } from './rules.ts'
import { TERRAIN, OAK, TECHS, TRADITIONS } from './data.ts'
import { oakBuilt, oakCity, oakCost, oakFeed, oakOf, slingsOf } from './oak.ts'
import { citiesOf, cityById, cityYields, drainEvents as drainRuleEvents, grantTech, score as scoreOf, techPath, adoptTradition, atWar, evictUnits, makePeace, traditionAdvice, traditionReady } from './rules.ts'
import { tickStates } from './states.ts'
import './world.ts'
import { barbId, type GameState, type Player } from './types.ts'

export const SAVE_VERSION = 3
export const MAX_TURNS = BASE_TURNS
const SAVE_KEY = 'stary-dub-save-v' + SAVE_VERSION

/** Technologie, které rod zná od prvního tahu. Rody začínají bez znalostí (14. 12. 2026: první sloupec stromu je i s první stavbou součást hry); výjimkou jsou vydry (Vorařství), křečci (Sběr semen: bez něj spadli v měření z 0,7 na 0,3) a svobodné kmeny. */
export const START_TECHS: Partial<Record<NationId, TechId[]>> = { thal: ['sailing'], zahi: ['agriculture'], free: ['mining'] }

/** `slots` = počet hráčů včetně krysáků (délka polí vztahů). */
function makePlayer(id: number, nation: NationId, human: boolean, personality: Player['personality'], slots: number): Player {
  const zeros = () => new Array<number>(slots).fill(0)
  // Povaha určuje výchozí vztah k ostatním: výbojný rod začíná nedůvěřivě, mírumilovný vstřícněji.
  const base = attitudeBase(personality)
  return {
    id, nation, human, alive: true, gold: nation === 'thal' ? 60 : 30, research: null, techQueue: [], progress: 0, techs: [...(START_TECHS[nation] ?? [])],
    explored: [], visible: [], war: [], met: [], personality, lastWarTurn: -99, peaceUntil: zeros(), cityNames: 0, attitude: zeros().map(() => base), pactUntil: zeros(), openUntil: zeros(), embassy: zeros(), viewed: zeros(), culture: 0, traditions: [], era: 0, goldenUntil: 0,
  }
}

/** Soupeři: jeden výbojný a jeden stavitel z rodů, které si hráč nevybral. */
export function pickRivals(nation: NationId): [NationId, NationId] {
  const rest = PLAYABLE.filter(n => n !== nation)
  const aggr = (['khar', 'sylv'] as NationId[]).find(n => rest.includes(n))!
  const build = (['aur', 'thal'] as NationId[]).find(n => rest.includes(n))!
  return [aggr, build]
}

/** Nejvýš tolik lidských hráčů se vejde do jedné hry. */
export const MAX_HUMANS = MAX_NATIONS

/** Nastavení nové hry nad rámec rodu, obtížnosti a scénáře. */
/** Kolikrát Zkouška Starého dubu zkusí jinou mapu, když předehraná partie skončí před začátkem zkoušky. */
const OAK_TRIES = 6

export interface GameOptions {
  /** Vnitřní: kolikátý pokus o založení Zkoušky Starého dubu to je. */
  oakTries?: number
  /** Počet rodů ve hře včetně lidí (2–8). Bez udání tři, nebo tolik, kolik je lidí. */
  nations?: number
  /** Nastavení mapy (typ krajiny, velikost, krysáci). */
  map?: Omit<MapOptions, 'players'>
  /** Délka hry v tazích. */
  maxTurns?: number
  /** Souběžné tahy hráčů, kteří se ještě nepotkali (síťová hra). */
  simul?: boolean
  /** Rody soupeřů vedených počítačem vybrané předem; zbylá místa se dolosují. */
  rivals?: NationId[]
}

/** Rody soupeřů řízených počítačem: vylosují se ze zbylých, střídavě výbojný a stavitel, dokud je z čeho brát. */
function drawRivals(taken: NationId[], count: number, seed: number): NationId[] {
  const R: RngHolder = { rng: seed * 17 + 3 }
  const rest = PLAYABLE.filter(n => !taken.includes(n))
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rand(R) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]] }
  const out: NationId[] = []
  for (let k = 0; k < count && rest.length; k++) {
    const want = k % 2 === 0 ? 'aggressive' : 'builder'
    const i = rest.findIndex(n => NATIONS[n].temper === want)
    out.push(rest.splice(i >= 0 ? i : 0, 1)[0])
  }
  return out
}

/**
 * Založí hru. `others` jsou rody dalších lidských hráčů (hra více hráčů); zbylá místa do počtu rodů obsadí soupeři řízení počítačem.
 * Lidští hráči mají id 0, 1, … a táhnou v tomto pořadí, po nich soupeři a nakonec krysáci (poslední v seznamu).
 */
export function createGame(nation: NationId, difficulty: Difficulty, scenario: ScenarioId = 'valley', seedIn?: number, startSlot = 0, others: NationId[] = [], opts: GameOptions = {}): GameState {
  const humans = [nation, ...others].slice(0, MAX_HUMANS)
  if (new Set(humans).size !== humans.length) throw new Error('Každý hráč musí mít jiný rod.')
  // Scénář s pevným počtem rodů (Souboj v průsmyku) nastavení přebíjí.
  const fixedN = SCENARIOS[scenario].nations
  if (fixedN && humans.length > fixedN) throw new Error(`Scénář ${SCENARIOS[scenario].name} je pro ${fixedN} rody.`)
  const total = fixedN ?? Math.max(humans.length, Math.min(MAX_NATIONS, opts.nations ?? 3))
  if (total < 2) throw new Error('Ve hře musí být aspoň dva rody.')
  // Bez nastavení zůstává mapa i sestava soupeřů přesně jako v misi pro jednoho hráče.
  const custom = opts.nations !== undefined || opts.map !== undefined || !!fixedN
  // Ruční scénáře mají pro každou velikost vlastní pevný kód mapy; náhodná země pokaždé jiný.
  const tier = custom ? tierOf(total) : 0
  const seed = seedIn ?? (scenario === 'random' ? 1 + Math.floor(Math.random() * 999983) : handSeed(scenario, tier))
  const sc = generateScenario(seed, scenario, custom ? { ...opts.map, players: total } : undefined)
  if (sc.starts.length < total) throw new Error(`Mapa má jen ${sc.starts.length} startovních míst, rodů je ${total}.`)
  placeHuts(sc, seed)
  const slots = total + 1
  const players = humans.map((n, i) => makePlayer(i, n, true, 'human', slots))
  let rivals: NationId[]
  if (custom) {
    const fixed = [...new Set(opts.rivals ?? [])].filter(n => PLAYABLE.includes(n) && !humans.includes(n)).slice(0, total - humans.length)
    rivals = [...fixed, ...drawRivals([...humans, ...fixed], total - humans.length - fixed.length, seed)]
  }
  else if (humans.length === 1) rivals = pickRivals(nation)
  else {
    // Třetí u stolu: výbojný soused, pokud je takový rod volný.
    const rest = PLAYABLE.filter(n => !humans.includes(n))
    rivals = total > humans.length ? [(['khar', 'sylv'] as NationId[]).find(n => rest.includes(n)) ?? rest[0]] : []
  }
  for (const n of rivals) players.push(makePlayer(players.length, n, false, custom ? NATIONS[n].persona : humans.length > 1 ? NATIONS[n].temper : players.length === 1 ? 'aggressive' : 'builder', slots))
  const BARB = players.length
  players.push(makePlayer(BARB, 'barb', false, 'barbarian', slots))
  const s: GameState = {
    version: SAVE_VERSION, seed, scenario, rng: seed * 31 + 7, turn: 1, cur: 0, maxTurns: opts.maxTurns ?? SCENARIOS[scenario].turns ?? MAX_TURNS, difficulty, W: sc.W, H: sc.H, tiles: sc.tiles,
    players, cities: [], units: [], nextId: 1, notes: [],
    mission: { ruinsBy: -1, campsDestroyed: 0, questRuins: false, wonderBy: -1 },
    over: null, offers: [], deals: [], routes: [], eraFirst: [0], popups: [], tutorial: [],
  }
  if (opts.map?.barbarians === 0) s.noSquirrels = true
  if (opts.map?.barbarians === 1 || opts.map?.barbarians === 3) s.vermin = opts.map.barbarians
  const freeNear = (x: number, y: number): [number, number] => {
    for (const n of neighbors(s, x, y)) if (TERRAIN[s.tiles[idx(s, n[0], n[1])].t].passable && !unitsAt(s, n[0], n[1]).length) return n
    return [x, y]
  }
  for (let pid = 0; pid < BARB; pid++) {
    // Startovní místa se mezi hráči protáčejí: hráč `pid` dostane místo o `startSlot` dál.
    const [sx, sy] = sc.starts[(pid + startSlot) % sc.starts.length]
    makeUnit(s, pid, 'settler', sx, sy)
    // Rod s vlastní obdobou jednotky začíná rovnou s ní (sovy se strážcem svitků místo rváče).
    const nation = players[pid].nation
    makeUnit(s, pid, unitFor(nation, 'warrior'), sx, sy)
    // Čenicha rod na začátku nemá (15. 12. 2026): musí si ho vyrobit.
    if (!players[pid].human) for (let k = 0; k < DIFFICULTY[difficulty].aiExtra; k++) { const b = freeNear(sx, sy); makeUnit(s, pid, unitFor(nation, 'warrior'), b[0], b[1]) }
  }
  for (const [cx, cy] of sc.camps) {
    const u = makeUnit(s, BARB, 'warrior', cx, cy)
    u.home = idx(s, cx, cy); u.fortified = true
  }
  // Dubová tvrz: na místě trosek stojí opevněné město starého hvozdu se Velkým sněmem a posádkou. Patří strážcům (hráči krysáků),
  // takže nikdo nevítězí, dokud ho některý rod nedobude; pak platí běžný odpočet Velkého sněmu.
  if (SCENARIOS[scenario].throne) {
    const [tx, ty] = sc.ruins
    const founder = makeUnit(s, BARB, 'settler', tx, ty)
    const c = foundCity(s, founder)
    if (c) {
      c.name = THRONE_NAME; c.throne = true; c.capital = false; c.seat = -1
      c.pop = 8; c.buildings = ['walls', 'bastion', 'monument', 'granary', 'wonder']
      s.mission.wonderBy = BARB
      throneGuards(s)
    }
  }
  // V souostroví umějí plout všichni od začátku.
  // Výuka: počítač má s hráčem trvalý mír, takže na něj ani nechystá výpravu (válku mu nevyhlásí, viz `declareWar` v ai.ts).
  if (scenario === 'tutorial') for (const p of players) if (!p.human) p.peaceUntil[0] = 1e9
  if (scenario === 'islands') for (const p of players) if (p.id !== BARB && !p.techs.includes('sailing')) p.techs.push('sailing')
  if (opts.simul && humans.length > 1) { s.simul = true; s.done = []; s.groups = turnGroups(s); s.begun = players.filter(p => p.human).map(p => p.id) }
  for (const p of players) updateVisibility(s, p.id)
  noteAll(s, `Vítejte: ${SCENARIOS[scenario].name}. Založte první město – vyberte stěhovavé a zvolte „Založit město“.`, 'info')
  if (SCENARIOS[scenario].oakAt) {
    oakStart(s, SCENARIOS[scenario].oakAt!)
    // Předehraná partie může skončit dřív, než zkouška začne (hráčův rod padl, někdo dobyl sídelní města).
    // Taková hra by začínala porážkou: zkusí se jiná mapa.
    const tries = opts.oakTries ?? 0
    if ((s.over || s.players.some(p => p.human && (!p.alive || !oakOf(s, p.id)))) && tries < OAK_TRIES) return createGame(nation, difficulty, scenario, seed + 7919, startSlot, others, { ...opts, oakTries: tries + 1 })
  }
  return s
}

/**
 * Zkouška Starého dubu: partii do tahu `until` odehraje za všechny počítač. Lidští hráči pak dostanou Kalendář hvozdu,
 * dospělý strom u sídla s nejvyšší výrobou, dva nabité praky a žaludy na odpaly; nejsilnějšímu soupeři dorůstá doubek.
 */
function oakStart(s: GameState, until: number): void {
  const simul = s.simul
  delete s.simul
  while (!s.over && s.turn < until) { aiTurn(s, s.cur); endTurn(s) }
  if (simul) { s.simul = true; s.done = []; s.groups = turnGroups(s); s.begun = s.players.filter(p => p.human).map(p => p.id) }
  const plant = (p: Player, stage: number, slings: number): void => {
    for (const t of [...techPath(p, 'calendar'), 'calendar'] as TechId[]) if (!p.techs.includes(t)) grantTech(s, p, t)
    const c = citiesOf(s, p.id).sort((a, b) => cityYields(s, b).prod - cityYields(s, a).prod)[0]
    if (!c) return
    // Rod, který si strom v předehrané partii zasadil sám, ho nedostane podruhé: jen mu doroste a doplní se praky.
    const own = oakOf(s, p.id)
    if (!own && !oakBuilt(s, c, 'oak')) return
    const o = oakOf(s, p.id)!
    oakFeed(s, o, Math.ceil(oakCost(s) * stage / OAK.stages) - o.sci)
    // Ve zkoušce o stromech vědí všichni od začátku.
    delete o.known
    for (let k = slingsOf(s, p.id).length; k < slings; k++) oakBuilt(s, oakCity(s, o) ?? c, 'sling')
  }
  for (const p of s.players) if (p.human && p.alive) {
    plant(p, OAK.stages, 2); p.gold = Math.max(p.gold, 600)
    // Tradice, které by si hráč cestou vybral sám, a deset tahů klidu: rozehrané války končí, ať zkouška nezačíná obléháním.
    while (traditionReady(p) && traditionAdvice(p)) adoptTradition(s, p, traditionAdvice(p)!)
    for (const q of s.players) if (q.id !== p.id && q.id !== barbId(s) && q.alive) {
      if (atWar(s, p.id, q.id)) makePeace(s, p.id, q.id)
      p.peaceUntil[q.id] = q.peaceUntil[p.id] = s.turn + 10
    }
  }
  for (const p of s.players) if (p.id !== barbId(s) && p.alive) { if (!p.human) p.siege = null; evictUnits(s, p.id) }
  const rival = s.players.filter(p => !p.human && p.alive && p.id !== barbId(s)).sort((a, b) => scoreOf(s, b.id) - scoreOf(s, a.id))[0]
  if (rival) plant(rival, 1, 1)
  s.notes = []; s.popups = []
  drainRuleEvents()
  for (const p of s.players) updateVisibility(s, p.id)
  noteAll(s, `Zkouška Starého dubu, ${s.turn}. tah: váš strom dospěl a praky jsou nabité, s ostatními rody máte deset tahů klid. Přehled a míření otevřete ukazatelem stromu v horní liště nebo kliknutím na prak.${rival ? ` Rodu ${NATIONS[rival.nation].name} dorůstá vlastní strom.` : ''}`, 'good')
}

/** Odehrají všichni soupeři vedení počítačem a krysáci a začne nový tah. Samotné stačí na hru bez lidí (simulace). */
export function aiRound(s: GameState): void {
  for (const p of s.players) {
    if (s.over) break
    // Hráč, kterého počítač převzal v tomto kole, už svůj tah odehrál.
    if (p.human || p.id === barbId(s) || !p.alive || p.sat === s.turn) continue
    beginTurn(s, p.id)
    aiTurn(s, p.id)
    endPlayerTurn(s, p.id)
    checkVictory(s)
  }
  if (!s.over) {
    tickStates(s)
    beginTurn(s, barbId(s))
    barbTurn(s)
    endPlayerTurn(s, barbId(s))
  }
  s.turn += 1
  seasonNote(s)
  // Hráči, kteří se vrátili, hrají od nového kola zase sami.
  for (const p of s.players) {
    if (!p.back) continue
    p.human = true; p.personality = 'human'
    delete p.away; delete p.back; delete p.sat
    updateVisibility(s, p.id)
    note(s, p.id, 'Jste zpět ve hře. Za váš rod mezitím hrál počítač.', 'info')
  }
  checkVictory(s)
}

/** Za hráče na tahu, který odešel, dohraje tah počítač a hraje za něj i dál, dokud se nevrátí. */
export function takeOver(s: GameState, pid: number): boolean {
  const p = s.players[pid]
  if (!canAct(s, pid)) return false
  p.away = true; p.sat = s.turn
  p.personality = NATIONS[p.nation].persona
  aiTurn(s, pid)
  if (!s.over) endTurn(s, pid)
  p.human = false
  if (s.simul) s.held = (s.held ?? []).filter(x => x !== pid)
  return true
}

/** Hráč, za kterého hrál počítač, se vrátil: od příštího kola hraje sám. */
export function comeBack(s: GameState, pid: number): boolean {
  const p = s.players[pid]
  if (!p?.away || p.back || !p.alive || s.over) return false
  p.back = true
  return true
}

// ---------------------------------------------------------------- souběžné tahy

/** Vidí hráč `a` právě teď jednotku nebo sídlo hráče `b`? */
function sees(s: GameState, a: Player, b: Player): boolean {
  return s.units.some(u => u.owner === b.id && a.visible[idx(s, u.x, u.y)]) || s.cities.some(c => c.owner === b.id && a.visible[idx(s, c.x, c.y)])
}

/** Skupiny hráčů, kteří na sebe právě vidí (i přes prostředníka): `groups[pid]` = nejnižší id ve skupině, u počítače -1. */
export function turnGroups(s: GameState): number[] {
  const g = s.players.map(p => (p.human && p.alive ? p.id : -1))
  const find = (a: number): number => (g[a] === a ? a : (g[a] = find(g[a])))
  for (const a of s.players) for (const b of s.players) {
    if (a.id >= b.id || g[a.id] < 0 || g[b.id] < 0 || !(sees(s, a, b) || sees(s, b, a))) continue
    const ra = find(a.id), rb = find(b.id)
    if (ra !== rb) g[Math.max(ra, rb)] = Math.min(ra, rb)
  }
  return g.map((v, i) => (v < 0 ? -1 : find(i)))
}

/** Smí hráč právě teď táhnout? Bez souběžných tahů jen ten, kdo je na řadě; s nimi každý, na koho ve skupině nikdo nečeká. */
export function canAct(s: GameState, pid: number): boolean {
  const p = s.players[pid]
  if (s.over || !p || !p.human || !p.alive) return false
  if (!s.simul) return pid === s.cur
  const done = s.done ?? [], g = s.groups ?? []
  if (done.includes(pid)) return false
  return !s.players.some(q => q.id < pid && q.human && q.alive && g[q.id] === g[pid] && !done.includes(q.id))
}

/** Hráči, kteří právě teď smějí táhnout. */
export function actors(s: GameState): number[] {
  return s.players.filter(p => canAct(s, p.id)).map(p => p.id)
}

/**
 * Souběžné tahy: zahájí tah těm, kdo přišli na řadu, a když už nemá kdo táhnout, odehraje soupeře a začne nové kolo.
 * Volá se po každém příkazu (hráč mohl vypadnout ze hry, nebo ukončit tah).
 */
export function settle(s: GameState): void {
  if (!s.simul) return
  s.done ??= []; s.begun ??= []; s.groups ??= turnGroups(s)
  for (let k = 0; k < 2 && !s.over; k++) {
    const act = actors(s)
    if (act.length) {
      for (const a of act) if (!s.begun.includes(a)) { s.begun.push(a); beginTurn(s, a); autoUnits(s, a) }
      s.cur = act[0]
      break
    }
    closeHeld(s)
    if (s.over) break
    aiRound(s)
    if (s.over) break
    if (s.turn === s.maxTurns - 10) noteAll(s, 'Zbývá posledních 10 tahů. Po nich rozhodne skóre.', 'info')
    s.done = []; s.begun = []
    const old = s.groups
    for (const p of s.players) if (p.human) updateVisibility(s, p.id)
    s.groups = turnGroups(s)
    // Kdo se nově vidí (nebo se z dohledu ztratil), dozví se, jak se od teď táhne.
    for (const p of s.players) {
      if (s.groups[p.id] < 0) continue
      const names = (on: boolean) => s.players.filter(q => q.id !== p.id && s.groups![q.id] >= 0 && old[q.id] >= 0 && (s.groups![q.id] === s.groups![p.id]) === on && (old[q.id] === old[p.id]) !== on).map(q => NATIONS[q.nation].name).join(', ')
      const fresh = names(true), gone = names(false)
      if (fresh) note(s, p.id, `Jste na dohled s rodem ${fresh}: od tohoto tahu táhnete po řadě, ne zároveň.`, 'info')
      if (gone) note(s, p.id, `Rod ${gone} se vám ztratil z dohledu: od tohoto tahu zase táhnete zároveň.`, 'info')
    }
  }
  for (const p of s.players) if (p.human) updateVisibility(s, p.id)
}

/** Vyhodnotí konce tahů hráčů, kteří se ještě mohli vrátit. */
function closeHeld(s: GameState): void {
  for (const pid of s.held ?? []) { endPlayerTurn(s, pid); checkVictory(s) }
  s.held = []
}

/** Smí se hráč vrátit k tahu, který už ukončil? Jen při souběžných tazích, dokud kolo běží. */
export function canResume(s: GameState, pid: number): boolean {
  return !s.over && !!s.simul && (s.held ?? []).includes(pid)
}

/** Vrátí hráče k tahu, který ukončil. */
export function resumeTurn(s: GameState, pid: number): boolean {
  if (!canResume(s, pid)) return false
  s.held = s.held!.filter(x => x !== pid)
  s.done = (s.done ?? []).filter(x => x !== pid)
  return true
}

/**
 * Ukončí tah hráče (bez udání toho, kdo je na řadě). Je-li ve hře další lidský hráč, přijde na řadu on;
 * po posledním odehrají soupeři a krysáci a začne nový tah.
 */
export function endTurn(s: GameState, pid = s.cur): void {
  if (s.over) return
  if (s.simul) {
    if (!canAct(s, pid)) return
    const g = s.groups ?? []
    // Po hráči, za kterým ve skupině nikdo další netáhne, se konec tahu vyhodnotí až s koncem kola: do té doby se smí vrátit.
    const last = !s.players.some(q => q.id > pid && q.human && q.alive && g[q.id] === g[pid])
    ;(s.done ??= []).push(pid)
    if (last) (s.held ??= []).push(pid)
    else { endPlayerTurn(s, pid); checkVictory(s) }
    settle(s)
    return
  }
  endPlayerTurn(s, s.cur)
  checkVictory(s)
  const alive = () => s.players.filter(p => p.human && p.alive).map(p => p.id)
  let next = s.over ? undefined : alive().find(id => id > s.cur)
  if (next === undefined && !s.over) {
    aiRound(s)
    next = alive()[0]
    if (!s.over && s.turn === s.maxTurns - 10) noteAll(s, 'Zbývá posledních 10 tahů. Po nich rozhodne skóre.', 'info')
  }
  if (!s.over && next !== undefined) {
    s.cur = next
    beginTurn(s, next)
    autoUnits(s, next)
  }
  for (const p of s.players) if (p.human) updateVisibility(s, p.id)
}

// ---------------------------------------------------------------- ukládání

/**
 * S `seat` (stav pro síťovou hru) zůstanou jen okna čekající na tohoto hráče: okna ostatních si každý
 * odklízí jen u sebe, takže u hostitele zůstávají viset a po srovnání stavu by se hráči ukázala znovu.
 */
export function serialize(s: GameState, seat?: number): string {
  return JSON.stringify(s, (k, v) => (k === 'visible' ? [] : k === 'popups' && seat !== undefined ? (v as GameState['popups']).filter(o => o.pid === seat) : v))
}

/** Otisk stavu hry: po stejných příkazech ho mají všichni hráči síťové hry stejný. Okna čekající na hráče se nepočítají, ta si každý odklízí sám. */
export function stateHash(s: GameState): string {
  const json = JSON.stringify(s, (k, v) => (k === 'visible' || k === 'popups' ? undefined : v))
  let h = 0x811c9dc5
  for (let i = 0; i < json.length; i++) { h ^= json.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return (h >>> 0).toString(36) + ':' + json.length.toString(36)
}

export function deserialize(json: string): GameState | null {
  try {
    const s = JSON.parse(json) as GameState
    if (!s || s.version !== SAVE_VERSION || !Array.isArray(s.tiles) || s.tiles.length !== s.W * s.H) return null
    // Doplnění polí, která starší uložené hry neznají.
    // Starší uložené hry vedly úkoly společně: připíšou se tomu, kdo je splnil (jinak prvnímu hráči).
    if (s.mission.questCamps !== undefined || s.mission.questCities !== undefined) {
      const h = s.players.find(p => p.human)
      const pc = s.players[s.mission.campsBy ?? h?.id ?? 0], pt = s.players[s.mission.citiesBy ?? h?.id ?? 0]
      if (s.mission.questCamps && pc) pc.questCamps = true
      if (s.mission.questCities && pt) pt.questCities = true
      if (h && h.camps === undefined) h.camps = s.mission.campsDestroyed
      delete s.mission.questCamps; delete s.mission.questCities
    }
    for (const c of s.cities) {
      c.queue ??= []
      // Starší hry rozšiřovaly hranice po okruzích: počet zabraných polí se dopočítá a nastřádaná kultura začíná od nuly.
      if (c.grown === undefined) { c.grown = Math.max(0, s.tiles.filter(t => t.city === c.id).length - 7); c.culture = 0 }
      // Starší uložené hry měly palisády přičtené k životům města.
      if (c.hp > TUNE.cityHp) c.hp = TUNE.cityHp
    }
    for (const u of s.units) { u.way ??= []; u.auto ??= false; u.todo ??= null; u.roadTo ??= null; u.xp ??= 0; u.promos ??= []; u.sea ??= false }
    // Pole vztahů mají jedno místo na každého hráče; starší hry je měly jako jedno číslo vůči hráči 0.
    const each = (v: unknown): number[] => { const a = Array.isArray(v) ? v.slice() : [Number(v) || 0]; while (a.length < s.players.length) a.push(0); return a }
    // Tradice a technologie, které novější verze zrušila, se z uložené hry vypustí (jinak by se hledaly v tabulkách marně).
    for (const p of s.players) { p.attitude = each(p.attitude); p.pactUntil = each(p.pactUntil); p.openUntil = each(p.openUntil ?? 0); p.embassy = each(p.embassy ?? 0); p.viewed = each(p.viewed ?? 0); p.peaceUntil = each(p.peaceUntil); p.techQueue ??= []; p.culture ??= 0; p.traditions = (p.traditions ?? []).filter(t => t in TRADITIONS); p.techs = p.techs.filter(t => t in TECHS); p.techQueue = p.techQueue.filter(t => t in TECHS); p.era ??= eraOf(p); p.goldenUntil ??= 0 }
    s.eraFirst ??= [0]; s.popups ??= []; s.cur ??= 0
    for (const n of s.notes) n.pid ??= 0
    for (const o of s.offers) o.to ??= 0
    s.deals ??= []
    s.routes ??= []
    s.scenario ??= 'valley'
    // Starší hry: strom rostl po tazích. Vložená věda se dopočítá ze stupně a rod se stromem v projektu pokračuje.
    for (const o of s.oaks ?? []) if (o.sci === undefined) { o.sci = Math.ceil(oakCost(s) * Math.min(o.stage, OAK.stages) / OAK.stages); if (o.stage < OAK.stages) s.players[o.owner].oakWork = true }
    for (const p of s.players) updateVisibility(s, p.id)
    return s
  } catch {
    return null
  }
}

/** Značka souboru s uloženou hrou. */
export const SAVE_FILE_KIND = 'stary-dub-save'

/** Text souboru s uloženou hrou; `names` = jména hráčů síťové hry podle čísla hráče (aby šlo poznat, čí pozice to byla). */
export function saveFileText(s: GameState, names: string[] = [], build = ''): string {
  return JSON.stringify({ kind: SAVE_FILE_KIND, build, when: new Date().toISOString(), turn: s.turn, names, save: JSON.parse(serialize(s)) })
}

/** Přečte soubor s uloženou hrou. Vezme i balíček pro diagnostiku a holý uložený stav. */
export function readSaveFile(text: string): { state: GameState; names: string[] } | null {
  try {
    const raw = JSON.parse(text)
    const inner = raw && typeof raw === 'object' && raw.save !== undefined ? raw.save : raw
    const state = deserialize(typeof inner === 'string' ? inner : JSON.stringify(inner))
    if (!state) return null
    return { state, names: Array.isArray(raw?.names) ? raw.names.map((n: unknown) => (typeof n === 'string' ? n.slice(0, 20) : '')) : [] }
  } catch { return null }
}

/** Místa ve hře, na kterých sedí (nebo seděl) člověk: čísla hráčů. Za odešlého hraje počítač (`away`). */
export function humanSeats(s: GameState): number[] {
  return s.players.filter(p => p.human || p.away).map(p => p.id)
}

/** Na místo po načtení hry nikdo nesedl: rod povede počítač, dokud se na něj někdo nepřipojí. */
export function seatOut(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p || !p.alive) return
  if (p.away) { delete p.back; return }
  if (!s.over && canAct(s, pid) && takeOver(s, pid)) return
  p.away = true; p.sat = s.turn
  p.personality = NATIONS[p.nation].persona
  p.human = false
  if (s.simul) s.held = (s.held ?? []).filter(x => x !== pid)
}

/** Na místo, za které hrál počítač, po načtení hry někdo sedl: hraje hned sám. */
export function seatIn(s: GameState, pid: number): void {
  const p = s.players[pid]
  if (!p?.away) return
  p.human = true; p.personality = 'human'
  delete p.away; delete p.back; delete p.sat
  updateVisibility(s, pid)
}

/** Uloží hru do prohlížeče; `false`, když to nejde (plné nebo zakázané úložiště) – hra běží dál bez uložení. */
export function saveGame(s: GameState): boolean {
  try { localStorage.setItem(SAVE_KEY, serialize(s)); return true } catch { return false }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    return raw ? deserialize(raw) : null
  } catch { return null }
}

export function hasSave(): boolean {
  try { return !!localStorage.getItem(SAVE_KEY) } catch { return false }
}

export function clearSave(): void {
  try { localStorage.removeItem(SAVE_KEY) } catch { /* nic */ }
}
