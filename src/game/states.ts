// Svobodné kmeny: samostatná města, která vzniknou z krysích brlohů. Nerozpínají se a sama neútočí;
// hráčům zadávají úkoly a za dobrý vztah je odměňují. Město státu patří „barbarskému“ hráči (nový hráč
// by rozbil pole vztahů a uložené hry), ale všechna pravidla se řídí záznamem `city.state`.
import { BUILDINGS, isMarvel, NATIONS, PERSONAS, TECHS, TERRAIN, TRADE, UNITS, type BuildingId, type PersonaId, type TechId, type UnitId } from './data.ts'
import { hexDist } from './hex.ts'
import { pick } from './rng.ts'
import { log } from './log.ts'
import {
  assignWorkers, availableTechs, besieged, slotOf, canBuildBuilding, citiesOf, cityAt, cityMaxHp, cityShoot, claimTiles, emit, idx, isCivilian, isNaval, isWater, killUnit, note, noteAll, tilesWithin, unitsAt, updateVisibility,
} from './rules.ts'
import { pruneRoutes, routeIdle } from './trade.ts'
import { ratVoice, tribeVoice, voiceNews } from './voice.ts'
import { barbId, type City, type CityState, type GameState, type Player, type StateKind, type StateQuest, type Unit } from './types.ts'

/** Od kterého tahu se první brlohy mění v svobodné kmeny; každý brloh má svůj tah dozrání (viz campRipe). */
export const STATE_FROM = 60
/** Nejvýš tolik svobodných kmenů vznikne za celou hru. */
export const STATE_MAX = 4
/** Tábor se usadí, jen když do této vzdálenosti nestojí žádné město. */
export const STATE_GAP = 4
/** Body vztahu potřebné k přátelství a ke spojenectví. */
export const FRIEND = 3
export const ALLY = 6
/** Výhoda přítele za tah; spojenec má dvojnásobek. */
export const STATE_BONUS = 2
/** Tolik tahů po posledním útoku trvá nepřátelství státu. */
export const FOE_TURNS = 10
/** Posádka: každá jednotka brlohu přidá městu tento díl své síly, stejně jako vojsko stojící ve městě. Nejvýš GUARD_MAX jednotek. */
export const GUARD_SHARE = 0.3
export const GUARD_MAX = 4
/** Podrobený kmen odvádí pánovi trojnásobek toho, co příteli. */
export const LORD_LEVEL = 3
/** Pánova posádka: bojová jednotka nejdál tolik polí od města. Bez ní se stát po REVOLT_TURNS tazích vzbouří. */
export const KEEP_RANGE = 2
export const REVOLT_TURNS = 5
/** Kolik bodů vztahu má osvoboditel navíc nad hranici spojenectví. */
export const FREE_POINTS = 2
/** Body vztahu za splněný úkol. */
export const QUEST_POINTS: Record<StateQuest['k'], number> = { camp: 2, gold: 1, unit: 2, tech: 1, building: 1 }

export const STATE_KINDS: Record<StateKind, { name: string; gives: string; icon: string }> = {
  prod: { name: 'řemeslný', gives: 'výroby v hlavním městě', icon: 'prod' },
  gold: { name: 'kupecký', gives: 'žaludů za tah', icon: 'gold' },
  food: { name: 'rolnický', gives: 'jídla v hlavním městě', icon: 'food' },
  sci: { name: 'učený', gives: 'vědy za tah', icon: 'sci' },
  culture: { name: 'posvátný', gives: 'kultury za tah', icon: 'culture' },
}
const KINDS = Object.keys(STATE_KINDS) as StateKind[]

export type StateCity = City & { state: CityState }
export const isState = (c: City | null | undefined): c is StateCity => !!c?.state
export function stateCities(s: GameState): StateCity[] { return s.cities.filter(isState) }

/** Co stát dává na daném stupni vztahu (1 = přítel, 2 = spojenec), např. „+4 žaludů za tah“. */
export function bonusText(kind: StateKind, level: number): string { return `+${STATE_BONUS * level} ${STATE_KINDS[kind].gives}` }

/** Síla, kterou městu přidává posádka z bývalého brlohu. */
export function guardStrength(c: City): number {
  return (c.state?.guard ?? []).reduce((n, t) => n + Math.max(UNITS[t].str, UNITS[t].ranged ?? 0) * GUARD_SHARE, 0)
}
/** Posádka slovy: „2× Rváč, Prakovník“. */
export function guardText(guard: UnitId[] | undefined): string {
  const n = new Map<UnitId, number>()
  for (const t of guard ?? []) n.set(t, (n.get(t) ?? 0) + 1)
  return [...n].map(([t, k]) => (k > 1 ? `${k}× ` : '') + UNITS[t].name).join(', ')
}
/** Pán podrobeného kmene, nebo -1. */
export function stateLord(c: City | null | undefined): number { return c?.state?.lord ?? -1 }

// ---------------------------------------------------------------- vznik z brlohu

/** Tah, ve kterém brloh na poli `i` dozraje v svobodný kmen (brlohy nedozrávají všechny naráz). */
export function campRipe(i: number): number { return STATE_FROM + ((i * 7) % 5) * 6 }

/** Může se brloh usadit? Nesmí ležet na něčím území ani blízko města. */
function campFree(s: GameState, i: number): boolean {
  const t = s.tiles[i]
  if (t.special !== 'camp' || t.owner !== -1) return false
  const x = i % s.W, y = (i / s.W) | 0
  return !s.cities.some(c => hexDist(c.x, c.y, x, y) < STATE_GAP)
}

/** Za kolik tahů se z brlohu stane svobodný kmen; null = tady stát nevznikne (blízko města, na cizím území, nebo jich už je dost). */
export function campOutlook(s: GameState, i: number): number | null {
  if ((s.mission.states ?? 0) >= STATE_MAX || !campFree(s, i)) return null
  return Math.max(1, campRipe(i) - s.turn)
}

function foundState(s: GameState, i: number): StateCity {
  const x = i % s.W, y = (i / s.W) | 0, barb = barbId(s)
  // Krysáci z brlohu se usadí: stráž i nájezdníci odcházejí z mapy za palisády a stávají se posádkou města.
  const guard: UnitId[] = []
  for (const u of [...s.units]) if (u.owner === barb && (u.home === i || (u.x === x && u.y === y))) {
    if (!isCivilian(u) && !isNaval(u)) guard.push(u.type)
    s.units.splice(s.units.indexOf(u), 1)
    emit({ e: 'settle', unit: u.id, x: u.x, y: u.y, to: [x, y] })
  }
  if (!guard.length) guard.push('warrior')
  guard.sort((a, b) => UNITS[b].str - UNITS[a].str)
  guard.length = Math.min(guard.length, GUARD_MAX)
  const t = s.tiles[i]
  t.special = null; t.forest = false; t.imp = null; delete t.make; delete t.made
  const names = NATIONS.free.cities, taken = new Set(s.cities.map(c => c.name))
  const born = s.mission.states ?? 0
  const name = names.find(n => !taken.has(n)) ?? `${names[born % names.length]} II`
  const used = stateCities(s).map(c => c.state.kind)
  const fresh = KINDS.filter(k => !used.includes(k))
  const n = s.players.length
  const state: CityState = { kind: pick(s, fresh.length ? fresh : KINDS), born: s.turn, rel: new Array<number>(n).fill(0), quest: new Array<StateQuest | null>(n).fill(null), last: new Array<string>(n).fill(''), foe: new Array<number>(n).fill(0), met: [], ally: -1, guard }
  const c: StateCity = {
    id: s.nextId++, owner: barb, founder: barb, name, x, y, pop: 4, food: 0, prod: 0, culture: 0, radius: 1, grown: 0,
    build: null, queue: [], buildings: ['walls'], hp: 0, capital: false, seat: -1, worked: [], state,
  }
  c.hp = cityMaxHp(c)
  t.owner = barb; t.city = c.id
  s.cities.push(c)
  claimTiles(s, c)
  s.mission.states = born + 1
  log(s, barb, 'město', () => `svobodný kmen ${c.name} (${STATE_KINDS[state.kind].name}) vznikl z brlohu na ${x},${y}`)
  emit({ e: 'found', city: c.id, x, y })
  noteAll(s, `Krysáci se usadili: z brlohu vznikl ${STATE_KINDS[state.kind].name} svobodný kmen ${c.name}. Jeho posádku tvoří bývalí nájezdníci (${guardText(guard)}). Krysáci: „${ratVoice('settle', s.turn + x + y)}“`, 'info', x, y, {}, h => !!h.explored[i])
  for (const p of s.players) if (p.id !== barb && p.alive) updateVisibility(s, p.id)
  return c
}

/** Dozrálé brlohy se mění v svobodné kmeny. */
export function settleCamps(s: GameState): void {
  if (s.turn < STATE_FROM) return
  for (let i = 0; i < s.tiles.length; i++) {
    if ((s.mission.states ?? 0) >= STATE_MAX) return
    if (s.tiles[i].special === 'camp' && s.turn >= campRipe(i) && campFree(s, i)) foundState(s, i)
  }
}

// ---------------------------------------------------------------- vztahy

/** Je stát s hráčem v nepřátelství (hráč na něj nedávno zaútočil)? */
export function stateHostile(s: GameState, c: City, pid: number): boolean { return !!c.state && s.turn < (c.state.foe[pid] ?? 0) }

/** Stupeň vztahu: 0 = nic, 1 = přítel, 2 = spojenec, 3 = pán podrobeného kmene. Podrobený kmen slouží jen pánovi. */
export function stateLevel(s: GameState, c: City, pid: number): 0 | 1 | 2 | 3 {
  const st = c.state
  if (!st) return 0
  if ((st.lord ?? -1) >= 0) return st.lord === pid ? LORD_LEVEL : 0
  if (stateHostile(s, c, pid)) return 0
  return st.ally === pid ? 2 : (st.rel[pid] ?? 0) >= FRIEND ? 1 : 0
}

/** Co hráč za tah dostává od všech svobodných kmenů dohromady. */
export function stateBonus(s: GameState, pid: number): Record<StateKind, number> {
  const out: Record<StateKind, number> = { prod: 0, gold: 0, food: 0, sci: 0, culture: 0 }
  for (const c of s.cities) if (c.state) out[c.state.kind] += STATE_BONUS * stateLevel(s, c, pid)
  return out
}

/** Spojencem je hráč s nejvíce body (aspoň ALLY); při shodě zůstává ten dosavadní. */
function updateAlly(s: GameState, c: StateCity): void {
  const st = c.state
  // Podrobený kmen spojence nemá.
  const ok = (pid: number) => (st.lord ?? -1) < 0 && pid >= 0 && pid !== barbId(s) && !!s.players[pid]?.alive && (st.rel[pid] ?? 0) >= ALLY && !stateHostile(s, c, pid)
  let best = ok(st.ally) ? st.ally : -1
  for (const p of s.players) if (ok(p.id) && (best < 0 || st.rel[p.id] > st.rel[best])) best = p.id
  if (best === st.ally) return
  const old = st.ally
  st.ally = best
  if (old >= 0) note(s, old, `${c.name} už není váš spojenec${best >= 0 ? ` – přetáhli ho ${NATIONS[s.players[best].nation].name}` : ''}. ${(st.rel[old] ?? 0) >= FRIEND && !stateHostile(s, c, old) ? `Zůstáváte přáteli (${bonusText(st.kind, 1)}).` : 'Výhody končí.'}`, 'bad', c.x, c.y)
  if (best >= 0) {
    note(s, best, `${c.name} je teď váš spojenec: ${bonusText(st.kind, 2)}. „${tribeVoice(st.kind, 'ally')}“`, 'good', c.x, c.y)
    log(s, best, 'stát', () => `spojenec ${c.name} (${st.rel[best]} bodů)`)
  }
}

function addRel(s: GameState, c: StateCity, pid: number, n: number): void {
  const st = c.state, before = st.rel[pid] ?? 0
  st.rel[pid] = Math.max(0, before + n)
  const friendNow = st.rel[pid] >= FRIEND
  updateAlly(s, c)
  // U podrobeného kmene se body jen počítají; výhody má pán.
  if ((st.lord ?? -1) >= 0) return
  if (before < FRIEND && friendNow && st.ally !== pid) note(s, pid, `${c.name} vás má za přítele: ${bonusText(st.kind, 1)}. Spojenectví přinese dvojnásobek (${ALLY} bodů a nejvíc ze všech). „${tribeVoice(st.kind, 'friend')}“`, 'good', c.x, c.y)
  if (before >= FRIEND && !friendNow) note(s, pid, `${c.name}: přátelství ochladlo, výhody končí.`, 'bad', c.x, c.y)
}

/** Hráč stát poprvé spatřil. První objevitel dostane bod. */
function meetState(s: GameState, c: StateCity, pid: number): void {
  const st = c.state
  if (st.met.includes(pid)) return
  const first = st.met.length === 0
  st.met.push(pid)
  if (first) st.rel[pid] = (st.rel[pid] ?? 0) + 1
  const lord = st.lord ?? -1
  if (lord >= 0 && lord !== pid) { note(s, pid, `Objevili jste ${STATE_KINDS[st.kind].name} svobodný kmen ${c.name}. Je podrobený (${NATIONS[s.players[lord].nation].name}) a slouží jen svému pánovi; kdo ho dobude, může ho osvobodit.`, 'info', c.x, c.y); return }
  note(s, pid, `Objevili jste ${STATE_KINDS[st.kind].name} svobodný kmen ${c.name}. „${tribeVoice(st.kind, 'greet')}“${first ? ' Dorazili jste první: vztah +1.' : ''} Plňte jeho úkoly – přátelům dává ${bonusText(st.kind, 1)}, spojenci dvojnásobek.`, 'good', c.x, c.y)
}

/** Voláno po přepočtu viditelnosti: hráč objeví státy, které právě vidí. */
export function discoverStates(s: GameState, pid: number): void {
  const p = s.players[pid]
  for (const c of s.cities) if (isState(c) && !c.state.met.includes(pid) && p.visible[idx(s, c.x, c.y)]) meetState(s, c, pid)
}

/** Útok na stát: vztah padá na nulu a stát se brání, dokud útoky neustanou. */
export function stateAttacked(s: GameState, c: City, pid: number): void {
  if (!isState(c)) return
  const st = c.state, was = stateHostile(s, c, pid)
  st.foe[pid] = s.turn + FOE_TURNS
  st.quest[pid] = null
  if (!st.met.includes(pid)) st.met.push(pid)
  if (st.rel[pid]) st.rel[pid] = 0
  const who = NATIONS[s.players[pid].nation].name
  const lord = st.lord ?? -1
  // Pán, který udeří na vlastní poddané, o ně přichází.
  if (lord === pid) { st.lord = -1; st.alone = 0; note(s, pid, `Napadli jste vlastní podrobený kmen ${c.name}: vypověděl vám poslušnost.`, 'bad', c.x, c.y) }
  else if (lord >= 0 && !was) note(s, lord, `${who} napadli váš podrobený kmen ${c.name}.`, 'war', c.x, c.y)
  updateAlly(s, c)
  if (was) return
  log(s, pid, 'stát', () => `útok na svobodný kmen ${c.name}`)
  note(s, pid, `Napadli jste svobodný kmen ${c.name}. O jeho přízeň jste přišli a palisády po vás střílejí; uklidní se ${FOE_TURNS} tahů po posledním útoku. „${tribeVoice(st.kind, 'foe')}“`, 'war', c.x, c.y)
  noteAll(s, `${who} napadli svobodný kmen ${c.name}.`, 'war', c.x, c.y, { [pid]: null, ...(lord >= 0 && lord !== pid ? { [lord]: null } : {}) }, h => st.met.includes(h.id))
}

// ---------------------------------------------------------------- dobytí: připojit, podrobit, osvobodit

/** Co může dobyvatel s padlým státem udělat. */
export type StateFate = 'annex' | 'vassal' | 'free'
export const FATES: Record<StateFate, { name: string; desc: string }> = {
  annex: { name: 'Připojit', desc: 'Město bude vaše jako každé jiné. Jeho zvláštní výhody zaniknou a ostatní svobodné kmeny vám to zazlí (vztah −2).' },
  vassal: { name: 'Podrobit', desc: `Město si vládne dál samo a brání se vlastní posádkou, vám ale odvádí trojnásobek toho, co příteli. Platí, dokud u něj (do ${KEEP_RANGE} polí) stojí vaše bojová jednotka; po ${REVOLT_TURNS} tazích bez ní se vzbouří. Ostatní svobodné kmeny to zazlí méně (vztah −1).` },
  free: { name: 'Osvobodit', desc: 'Vrátíte městu svobodu. Stane se vaším spojencem a ostatní svobodné kmeny to ocení (vztah +1).' },
}

/** Stát padl: do rozhodnutí dobyvatele je to jeho město, záznam státu se ale uchová (viz resolveFate). */
export function stateCaptured(s: GameState, c: City, by: number): void {
  if (!isState(c)) return
  for (const p of s.players) if (p.id !== by && stateLevel(s, c, p.id) > 0) note(s, p.id, `Svobodný kmen ${c.name} padl, jeho výhody končí.`, 'bad', c.x, c.y)
  c.fallen = { state: c.state, by }
  delete (c as City).state
}

/** Volby, které dobyvatel u padlého státu má. Osvobodit jde jen stát, který byl podrobený někomu jinému. */
export function fateOptions(s: GameState, c: City): StateFate[] {
  const f = c.fallen
  if (!f) return []
  const lord = f.state.lord ?? -1
  return lord >= 0 && lord !== f.by && !!s.players[lord]?.alive ? ['annex', 'vassal', 'free'] : ['annex', 'vassal']
}

/** Kam ustoupí jednotky dobyvatele, když město zůstane samostatné: nejbližší volná pole u města. */
function retreat(s: GameState, c: City): Map<Unit, [number, number]> | null {
  const out = new Map<Unit, [number, number]>()
  const taken = new Set<string>()
  for (const u of unitsAt(s, c.x, c.y)) {
    const civ = slotOf(u)
    const spot = tilesWithin(s, c.x, c.y, 2).filter(([x, y]) => {
      const t = s.tiles[idx(s, x, y)]
      if ((x === c.x && y === c.y) || !TERRAIN[t.t].passable || isWater(t) || cityAt(s, x, y) || taken.has(`${x},${y},${civ}`)) return false
      return !unitsAt(s, x, y).some(o => o.owner !== u.owner || slotOf(o) === civ)
    }).sort((a, b) => hexDist(a[0], a[1], c.x, c.y) - hexDist(b[0], b[1], c.x, c.y))[0]
    if (!spot) return null
    taken.add(`${spot[0]},${spot[1]},${civ}`)
    out.set(u, spot)
  }
  return out
}

/** Dobyvatel rozhodl o padlém státu. Vrací důvod, proč to nejde, nebo null. */
export function resolveFate(s: GameState, c: City | undefined, fate: StateFate): string | null {
  const f = c?.fallen
  if (!c || !f) return 'O tomhle městě není co rozhodovat.'
  if (!fateOptions(s, c).includes(fate)) return 'Tahle volba tu není.'
  const by = f.by, barb = barbId(s), st = f.state, name = NATIONS[s.players[by].nation].name
  if (fate === 'annex') {
    delete c.fallen
    let cooled = false
    for (const o of stateCities(s)) if ((o.state.rel[by] ?? 0) > 0 && stateLord(o) < 0) { addRel(s, o, by, -2); cooled = true }
    if (cooled) note(s, by, `Ostatní svobodné kmeny vám pád města ${c.name} zazlívají: vztah −2.`, 'bad')
    log(s, by, 'stát', () => `${c.name} připojeno`)
    return null
  }
  const moves = retreat(s, c)
  if (!moves) return 'Vaše jednotky nemají kam z města ustoupit.'
  delete c.fallen
  for (const [u, [x, y]] of moves) { const was: [number, number] = [u.x, u.y]; u.x = x; u.y = y; emit({ e: 'move', unit: u.id, owner: u.owner, path: [was, [x, y]] }) }
  // Město se vrací samo sobě: správa, pole i palisády zůstávají, výroba dobyvatele končí.
  c.owner = barb; c.capital = false; c.build = null; c.queue = []; c.prod = 0; c.food = 0
  delete c.focus; delete c.seen
  c.hp = Math.max(c.hp, Math.floor(cityMaxHp(c) / 2))
  for (const t of s.tiles) if (t.city === c.id) t.owner = barb
  ;(c as City).state = st
  const sc = c as StateCity
  const old = st.lord ?? -1
  const says = (key: 'vassalNews' | 'freeNews') => voiceNews(s.players[by].nation, NATIONS[s.players[by].nation].leader, key, c.name, s.turn + by)
  st.quest = st.quest.map(() => null)
  st.foe[by] = 0
  st.alone = 0
  if (fate === 'vassal') {
    st.lord = by; st.ally = -1
    for (const o of stateCities(s)) if (o !== sc && (o.state.rel[by] ?? 0) > 0 && stateLord(o) < 0) addRel(s, o, by, -1)
    note(s, by, `Podrobili jste svobodný kmen ${c.name}: odvádí vám ${bonusText(st.kind, LORD_LEVEL)}. Nechte u něj bojovou jednotku (do ${KEEP_RANGE} polí od města) – po ${REVOLT_TURNS} tazích bez ní se vzbouří.`, 'good', c.x, c.y)
    noteAll(s, `${name} si podrobili svobodný kmen ${c.name}.${says('vassalNews')}`, 'war', c.x, c.y, { [by]: null }, h => st.met.includes(h.id))
    log(s, by, 'stát', () => `${c.name} podrobeno`)
  } else {
    st.lord = -1
    st.rel[by] = Math.max(st.rel[by] ?? 0, ALLY + FREE_POINTS)
    if (!st.met.includes(by)) st.met.push(by)
    for (const p of s.players) if (p.id !== by && p.id !== barb) st.rel[p.id] = Math.min(st.rel[p.id] ?? 0, ALLY - 1)
    updateAlly(s, sc)
    for (const o of stateCities(s)) if (o !== sc && o.state.met.includes(by) && stateLord(o) < 0 && !stateHostile(s, o, by)) addRel(s, o, by, 1)
    if (old >= 0) note(s, old, `${name} osvobodili váš podrobený kmen ${c.name}.${says('freeNews')}`, 'bad', c.x, c.y)
    noteAll(s, `${name} osvobodili svobodný kmen ${c.name}.${says('freeNews')}`, 'good', c.x, c.y, { [by]: null, ...(old >= 0 ? { [old]: null } : {}) }, h => st.met.includes(h.id))
    log(s, by, 'stát', () => `${c.name} osvobozeno`)
  }
  for (const o of s.cities) if (!o.state) assignWorkers(s, o)
  pruneRoutes(s)
  for (const p of s.players) if (p.id !== barb && p.alive) updateVisibility(s, p.id)
  emit({ e: 'capture', city: c.id, x: c.x, y: c.y, by: barb })
  return null
}

/** Jak s padlým státem naloží počítač: Výbojný město připojí; ostatní povahy kmen podrobí a nechají u něj hlídku (viz `aiMilitary`), nebojovné cizí poddané osvobodí. */
function aiFate(s: GameState, c: City): StateFate {
  const p = s.players[c.fallen!.by]
  if (p.personality === 'aggressive') return 'annex'
  return fateOptions(s, c).includes('free') && !PERSONAS[p.personality as PersonaId]?.martial ? 'free' : 'vassal'
}

/** Voláno hned po dobytí: počítač rozhodne sám, člověk dostane na výběr (do konce svého tahu). */
export function stateFallen(s: GameState, c: City): void {
  const f = c.fallen
  if (!f) return
  if (!s.players[f.by].human) { if (resolveFate(s, c, aiFate(s, c))) resolveFate(s, c, 'annex'); return }
  note(s, f.by, `${c.name} byl svobodný kmen. Rozhodněte, co s ním: připojit, nebo podrobit${fateOptions(s, c).includes('free') ? ', nebo osvobodit' : ''}. Bez rozhodnutí se na konci tahu připojí.`, 'info', c.x, c.y)
}

/** Konec tahu hráče (nebo další dobytí téhož města): nerozhodnuté státy se připojí. */
export function settleFates(s: GameState, pid: number, only?: City): void {
  for (const c of s.cities) if (c.fallen && (only ? c === only : c.fallen.by === pid)) resolveFate(s, c, 'annex')
}

/** Podrobené státy: bez pánovy posádky u města se po REVOLT_TURNS tazích vzbouří. */
function tickLord(s: GameState, c: StateCity): void {
  const st = c.state, lord = st.lord ?? -1
  if (lord < 0) return
  const free = (text: string | null) => { st.lord = -1; st.alone = 0; st.rel[lord] = 0; if (text) note(s, lord, text, 'bad', c.x, c.y) }
  if (!s.players[lord]?.alive) { free(null); return }
  const kept = s.units.some(u => u.owner === lord && !isCivilian(u) && hexDist(u.x, u.y, c.x, c.y) <= KEEP_RANGE)
  if (kept) { st.alone = 0; return }
  st.alone = (st.alone ?? 0) + 1
  const left = REVOLT_TURNS - st.alone
  if (left > 0) { note(s, lord, `U podrobeného kmene ${c.name} nestojí vaše bojová jednotka: za ${left} ${left === 1 ? 'tah' : left < 5 ? 'tahy' : 'tahů'} se vzbouří.`, 'bad', c.x, c.y); return }
  free(`Svobodný kmen ${c.name} se vzbouřil a je znovu svobodný; jeho odvody končí a ${FOE_TURNS} tahů s vámi nejedná. „${tribeVoice(st.kind, 'revolt')}“`)
  st.foe[lord] = s.turn + FOE_TURNS
  log(s, lord, 'stát', () => `${c.name} se vzbouřil`)
  noteAll(s, `Svobodný kmen ${c.name} se vzbouřil proti svému pánovi (${NATIONS[s.players[lord].nation].name}) a je znovu svobodný.`, 'info', c.x, c.y, { [lord]: null }, h => st.met.includes(h.id))
}

// ---------------------------------------------------------------- úkoly

/** Znění úkolu pro hráče. */
export function questText(q: StateQuest): string {
  switch (q.k) {
    case 'camp': return 'Vypalte krysí brloh, který nás ohrožuje.'
    case 'gold': return `Pošlete nám dar ${q.n} žaludů.`
    case 'unit': return 'Darujte nám bojovou jednotku: přiveďte ji hned k městu a předejte ji.'
    case 'tech': return `Objevte technologii ${TECHS[q.id].name}.`
    case 'building': return `Postavte v některém svém městě stavbu ${BUILDINGS[q.id].name}.`
  }
}

function questValid(s: GameState, p: Player, q: StateQuest): boolean {
  if (q.k === 'camp') return s.tiles[q.tile]?.special === 'camp'
  if (q.k === 'tech') return !p.techs.includes(q.id)
  if (q.k === 'building') return citiesOf(s, p.id).some(c => canBuildBuilding(s, c, q.id))
  return true
}

function newQuest(s: GameState, c: StateCity, p: Player): StateQuest | null {
  const st = c.state
  const opts: StateQuest[] = [{ k: 'gold', n: 30 + 10 * Math.min(6, st.rel[p.id] ?? 0) }]
  // Bojovou jednotku umí předat jen člověk.
  if (p.human) opts.push({ k: 'unit' })
  let camp = -1, cd = 11
  for (let i = 0; i < s.tiles.length; i++) {
    if (s.tiles[i].special !== 'camp') continue
    const d = hexDist(c.x, c.y, i % s.W, (i / s.W) | 0)
    if (d < cd) { cd = d; camp = i }
  }
  if (camp >= 0) opts.push({ k: 'camp', tile: camp })
  const techs = availableTechs(p).filter(t => !TECHS[t].repeat && t !== p.research)
  if (techs.length) opts.push({ k: 'tech', id: pick(s, techs) })
  const mine = citiesOf(s, p.id)
  const builds = (Object.keys(BUILDINGS) as BuildingId[]).filter(b => b !== 'wonder' && !isMarvel(b) && mine.some(o => canBuildBuilding(s, o, b) && !(o.build?.kind === 'building' && o.build.id === b)))
  if (builds.length) opts.push({ k: 'building', id: pick(s, builds) })
  const other = opts.filter(o => o.k !== st.last[p.id])
  const q = pick(s, other.length ? other : opts)
  st.last[p.id] = q.k
  return q
}

function done(s: GameState, c: StateCity, pid: number, q: StateQuest): void {
  const pts = QUEST_POINTS[q.k]
  c.state.quest[pid] = null
  log(s, pid, 'stát', () => `úkol pro ${c.name} splněn (${q.k}), vztah ${(c.state.rel[pid] ?? 0) + pts}`)
  note(s, pid, `Úkol pro svobodný kmen ${c.name} splněn: vztah +${pts} (nyní ${(c.state.rel[pid] ?? 0) + pts}). „${tribeVoice(c.state.kind, 'thanks')}“`, 'good', c.x, c.y)
  if (s.players[pid].human) emit({ e: 'sound', id: 'quest' })
  addRel(s, c, pid, pts)
}

function check(s: GameState, pid: number, hit: (q: StateQuest) => boolean): void {
  for (const c of stateCities(s)) {
    const q = c.state.quest[pid]
    if (q && !stateHostile(s, c, pid) && hit(q)) done(s, c, pid, q)
  }
}
/** Hráč vypálil brloh na poli `tile`. */
export function questCamp(s: GameState, pid: number, tile: number): void { check(s, pid, q => q.k === 'camp' && q.tile === tile) }
export function questTech(s: GameState, pid: number, id: TechId): void { check(s, pid, q => q.k === 'tech' && q.id === id) }
export function questBuilding(s: GameState, pid: number, id: BuildingId): void { check(s, pid, q => q.k === 'building' && q.id === id) }

/** Dar v žaludech podle úkolu. Vrací důvod, proč to nejde, nebo null. */
export function giftGold(s: GameState, pid: number, c: City | undefined): string | null {
  if (!isState(c)) return 'To není svobodný kmen.'
  const q = c.state.quest[pid], p = s.players[pid]
  if (stateHostile(s, c, pid)) return 'Svobodný kmen s vámi teď nejedná.'
  if (!q || q.k !== 'gold') return 'O dar v žaludech teď svobodný kmen nestojí.'
  if (p.gold < q.n) return `Na dar potřebujete ${q.n} žaludů.`
  p.gold -= q.n
  done(s, c, pid, q)
  return null
}

/** Proč jednotku státu darovat nejde, nebo null. */
export function giftUnitBlock(s: GameState, u: Unit, c: City | undefined): string | null {
  if (!isState(c)) return 'To není svobodný kmen.'
  const q = c.state.quest[u.owner]
  if (stateHostile(s, c, u.owner)) return 'Svobodný kmen s vámi teď nejedná.'
  if (!q || q.k !== 'unit') return 'O jednotku teď svobodný kmen nestojí.'
  if (isCivilian(u)) return 'Svobodný kmen chce bojovou jednotku.'
  if (hexDist(u.x, u.y, c.x, c.y) !== 1) return 'Jednotka musí stát hned u města.'
  return null
}
/** Stát, kterému lze jednotku právě teď darovat (stojí u něj a stát o ni stojí). */
export function giftUnitTarget(s: GameState, u: Unit): StateCity | null {
  return stateCities(s).find(c => !giftUnitBlock(s, u, c)) ?? null
}
export function giftUnit(s: GameState, u: Unit, c: City | undefined): string | null {
  const err = giftUnitBlock(s, u, c)
  if (err || !isState(c)) return err
  const q = c.state.quest[u.owner]!
  const pid = u.owner
  killUnit(s, u, true)
  updateVisibility(s, pid)
  done(s, c, pid, q)
  return null
}

// ---------------------------------------------------------------- kolo

/** Jednou za kolo: vznik nových států, opravy a obrana, nové úkoly, dary soupeřů vedených počítačem. */
export function tickStates(s: GameState): void {
  settleCamps(s)
  const barb = barbId(s)
  for (const c of stateCities(s)) {
    const st = c.state
    c.pop = Math.min(8, 4 + Math.floor((s.turn - st.born) / 30))
    if (!besieged(s, c)) {
      c.hp = Math.min(cityMaxHp(c), c.hp + 10)
      if (c.wallDmg) c.wallDmg = Math.max(0, c.wallDmg - 10)
    }
    cityShoot(s, c)
    tickLord(s, c)
    // Běžící obchodní stezka kmen sbližuje s jejím majitelem; přes hranici spojenectví už rozhodují úkoly.
    for (const r of s.routes) {
      if (r.to !== c.id || (st.lord ?? -1) >= 0 || s.turn <= r.since || (s.turn - r.since) % TRADE.tribeRel || (st.rel[r.owner] ?? 0) >= ALLY || routeIdle(s, r)) continue
      note(s, r.owner, `Obchodní stezka do kmene ${c.name}: vztah +1 (nyní ${(st.rel[r.owner] ?? 0) + 1}).`, 'good', c.x, c.y)
      addRel(s, c, r.owner, 1)
    }
    for (const p of s.players) {
      if (p.id === barb || !st.met.includes(p.id)) continue
      // Podrobený kmen úkoly nezadává: slouží pánovi.
      if (!p.alive || stateHostile(s, c, p.id) || (st.lord ?? -1) >= 0) { st.quest[p.id] = null; continue }
      let q = st.quest[p.id]
      if (q && !questValid(s, p, q)) q = st.quest[p.id] = null
      if (!q) {
        q = st.quest[p.id] = newQuest(s, c, p)
        if (q) {
          const [x, y] = q.k === 'camp' ? [q.tile % s.W, (q.tile / s.W) | 0] : [c.x, c.y]
          note(s, p.id, `${c.name} má pro vás úkol: ${questText(q)} Odměna: vztah +${QUEST_POINTS[q.k]}.`, 'info', x, y)
        }
      }
      // Mírumilovní soupeři si přízeň kupují, když mají žaludů nazbyt.
      if (q && q.k === 'gold' && !p.human && !PERSONAS[p.personality as PersonaId]?.martial && p.gold >= q.n + 80) giftGold(s, p.id, c)
    }
    updateAlly(s, c)
  }
}
