import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, aiRound } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { hexDist } from '../src/game/hex.ts'
import { NATIONS } from '../src/game/data.ts'
import { barbId, type GameState } from '../src/game/types.ts'
import {
  attack, cityStrength, cityTargets, cityYields, drainEvents, endPlayerTurn, foundCity, grantTech, idx, killUnit, makeUnit, moveUnit, previewAttack, tilesWithin, unitsOf, updateVisibility, availableTechs, pathMap,
} from '../src/game/rules.ts'
import {
  ALLY, FOE_TURNS, FRIEND, GUARD_SHARE, LORD_LEVEL, REVOLT_TURNS, STATE_BONUS, STATE_MAX, fateOptions, campOutlook, campRipe, giftGold, settleCamps, stateBonus, stateCities, stateHostile, stateLevel, tickStates, type StateCity,
} from '../src/game/states.ts'

/** Hra s městem hráče 0, bez cizích jednotek a táborů; `camp(d)` položí brloh `d` polí od města. */
function world() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  // Cizí stěhovaví zůstávají: rod bez sídel i stěhovavých je vyhlazen a hra by hned skončila.
  for (const u of [...s.units]) if (u.owner === 0 || u.type !== 'settler') killUnit(s, u)
  for (const t of s.tiles) if (t.special === 'camp') t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 8)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null; if (t.city !== c.id) { t.owner = -1; t.city = -1 } }
  for (const o of [...s.cities]) if (o !== c) s.cities.splice(s.cities.indexOf(o), 1)
  drainEvents()
  const at = (d: number, south: boolean) => { const r = tilesWithin(s, c.x, c.y, d).filter(([x, y]) => hexDist(x, y, c.x, c.y) === d).sort((a, b) => a[1] - b[1] || a[0] - b[0]); return south ? r[r.length - 1] : r[0] }
  const camp = (d: number, south = false) => { const [x, y] = at(d, south); s.tiles[idx(s, x, y)].special = 'camp'; return idx(s, x, y) }
  /** Rovnou hotový stát `d` polí od města. */
  const state = (d = 6, south = false): StateCity => { const i = camp(d, south); s.turn = Math.max(s.turn, campRipe(i)); settleCamps(s); return stateCities(s).find(o => idx(s, o.x, o.y) === i)! }
  return { s, c, camp, state }
}
const quest = (s: GameState, st: StateCity, q: StateCity['state']['quest'][number]) => { st.state.quest[0] = q }

test('svobodný kmen: brloh dozraje ve svém tahu, ne dřív a ne blízko města', () => {
  const { s, c, camp } = world()
  const far = camp(6), near = camp(3)
  assert.equal(campOutlook(s, near), null, 'blízko města stát nevznikne')
  s.turn = campRipe(far) - 5
  assert.equal(campOutlook(s, far), 5)
  settleCamps(s)
  assert.equal(stateCities(s).length, 0)
  const guard = makeUnit(s, barbId(s), 'warrior', far % s.W, (far / s.W) | 0); guard.home = far
  s.turn = campRipe(far)
  settleCamps(s)
  const st = stateCities(s)[0]
  assert.ok(st && idx(s, st.x, st.y) === far)
  assert.equal(s.tiles[far].special, null)
  assert.equal(st.owner, barbId(s))
  assert.ok(st.buildings.includes('walls'))
  assert.ok(!s.units.includes(guard), 'krysáci z brlohu se usadili')
  assert.deepEqual(st.state.guard, ['warrior'], 'stráž brlohu je teď posádka města')
  assert.equal(s.tiles[near].special, 'camp')
  assert.equal(c.owner, 0)
})

test('svobodný kmen: nejvýš STATE_MAX za hru', () => {
  const { s, camp } = world()
  camp(6)
  s.mission.states = STATE_MAX
  s.turn = 200
  settleCamps(s)
  assert.equal(stateCities(s).length, 0)
})

test('svobodný kmen: první objevitel dostane bod a na začátku kola úkol', () => {
  const { s, state } = world()
  const st = state()
  assert.deepEqual(st.state.met, [])
  makeUnit(s, 0, 'scout', st.x + 1, st.y)
  updateVisibility(s, 0)
  assert.deepEqual(st.state.met, [0])
  assert.equal(st.state.rel[0], 1)
  assert.ok(!s.players[0].met.includes(barbId(s)), 'krysáky tím hráč „nepotkal“')
  tickStates(s)
  assert.ok(st.state.quest[0], 'stát zadal úkol')
})

test('svobodný kmen: dar v žaludech, technologie a jednotka plní úkoly; od tří bodů přítel, od šesti spojenec', () => {
  const { s, c, state } = world()
  const st = state(), p = s.players[0]
  st.state.met.push(0)
  const before = cityYields(s, c)
  quest(s, st, { k: 'gold', n: 40 })
  p.gold = 10
  assert.ok(!exec(s, 0, { t: 'stateGift', state: st.id }).ok, 'bez žaludů to nejde')
  p.gold = 100
  assert.ok(exec(s, 0, { t: 'stateGift', state: st.id }).ok)
  assert.equal(p.gold, 60)
  assert.equal(st.state.rel[0], 1)
  assert.equal(st.state.quest[0], null)
  const tech = availableTechs(p)[0]
  quest(s, st, { k: 'tech', id: tech })
  grantTech(s, p, tech)
  assert.equal(st.state.rel[0], 2)
  const u = makeUnit(s, 0, 'warrior', st.x + 3, st.y)
  quest(s, st, { k: 'unit' })
  assert.ok(!exec(s, 0, { t: 'stateUnit', unit: u.id, state: st.id }).ok, 'jednotka musí stát u města')
  moveUnit(s, u, st.x + 2, st.y); u.moves = 9; u.x = st.x + 1; u.y = st.y
  assert.ok(exec(s, 0, { t: 'stateUnit', unit: u.id, state: st.id }).ok)
  assert.ok(!s.units.includes(u))
  assert.equal(st.state.rel[0], 4)
  assert.ok(st.state.rel[0] >= FRIEND)
  assert.equal(stateLevel(s, st, 0), 1)
  assert.equal(stateBonus(s, 0)[st.state.kind], STATE_BONUS)
  // Výhoda se projeví ve výnosech hlavního města.
  const mid = cityYields(s, c), k = st.state.kind
  assert.equal(mid[k] - before[k], STATE_BONUS)
  st.state.rel[0] = ALLY - 1
  quest(s, st, { k: 'gold', n: 10 })
  assert.equal(giftGold(s, 0, st), null)
  assert.equal(st.state.ally, 0)
  assert.equal(stateLevel(s, st, 0), 2)
  assert.equal(cityYields(s, c)[k] - before[k], STATE_BONUS * 2)
})

test('svobodný kmen: spojenec je jen jeden – ten s nejvíce body, při shodě dosavadní', () => {
  const { s, state } = world()
  const st = state()
  st.state.met.push(0, 1)
  st.state.rel[0] = ALLY; st.state.rel[1] = ALLY
  tickStates(s)
  const first = st.state.ally
  assert.ok(first === 0 || first === 1)
  const other = 1 - first
  tickStates(s)
  assert.equal(st.state.ally, first, 'shoda spojence nemění')
  st.state.rel[other] = ALLY + 1
  tickStates(s)
  assert.equal(st.state.ally, other)
  assert.equal(stateLevel(s, st, first), 1, 'bývalý spojenec zůstává přítelem')
})

test('svobodný kmen: útok chce potvrzení, vynuluje vztah a palisády pak střílejí jen po útočníkovi', () => {
  const { s, state } = world()
  const st = state()
  st.state.met.push(0, 1); st.state.rel[0] = 5
  const u = makeUnit(s, 0, 'warrior', st.x + 1, st.y)
  const peaceful = makeUnit(s, 1, 'warrior', st.x - 1, st.y)
  assert.deepEqual(cityTargets(s, st), [], 'v míru stát nestřílí')
  const pv = previewAttack(s, u, st.x, st.y)!
  assert.ok(pv.needWar >= 0)
  assert.ok(!exec(s, 0, { t: 'attack', unit: u.id, x: st.x, y: st.y }).ok, 'bez potvrzení se neútočí')
  assert.ok(exec(s, 0, { t: 'attack', unit: u.id, x: st.x, y: st.y, war: true }).ok)
  assert.ok(stateHostile(s, st, 0))
  assert.equal(st.state.rel[0], 0)
  assert.ok(!s.players[0].war.includes(barbId(s)))
  if (s.units.includes(u)) assert.deepEqual(cityTargets(s, st), [u])
  assert.ok(!cityTargets(s, st).includes(peaceful))
  assert.ok(!stateHostile(s, st, 1))
})

test('svobodný kmen: jednotky brlohu se stanou posádkou a zesílí obranu města', () => {
  const { s, camp } = world()
  const i = camp(6), x = i % s.W, y = (i / s.W) | 0
  const guard = makeUnit(s, barbId(s), 'spearman', x, y); guard.home = i
  const raider = makeUnit(s, barbId(s), 'archer', x + 1, y); raider.home = i
  const stray = makeUnit(s, barbId(s), 'warrior', x + 2, y)
  s.turn = campRipe(i)
  settleCamps(s)
  const st = stateCities(s)[0]
  assert.deepEqual(st.state.guard, ['spearman', 'archer'], 'stráž i štvanec brlohu, nejsilnější první')
  assert.ok(!s.units.includes(guard) && !s.units.includes(raider), 'z mapy odešli za palisády')
  assert.ok(s.units.includes(stray), 'cizí krysák bez brlohu zůstává')
  assert.ok(drainEvents().filter(e => e.e === 'settle').length === 2)
  const withGuard = cityStrength(s, st)
  st.state.guard = []
  assert.ok(Math.abs(withGuard - cityStrength(s, st) - (11 + 8) * GUARD_SHARE) < 1e-9, 'každý přidá díl své síly (prakovník střeleckou)')
  // Tábor bez jediné jednotky dostane aspoň domobranu.
  const j = camp(6, true)
  s.turn = Math.max(s.turn, campRipe(j))
  settleCamps(s)
  assert.deepEqual(stateCities(s).find(o => idx(s, o.x, o.y) === j)!.state.guard, ['warrior'])
})

/** Hráč 0 právě dobyl stát `st`; vedle stojí druhý stát, který ho má rád. */
function fallen() {
  const w = world(), { s } = w
  const st = w.state(6), other = w.state(6, true)
  assert.ok(other && other !== st)
  other.state.met.push(0); other.state.rel[0] = 4
  const u = makeUnit(s, 0, 'swordsman', st.x + 1, st.y)
  st.hp = 1; st.wallDmg = 100
  return { ...w, st, other, u, kind: st.state.kind, take: () => assert.ok(exec(s, 0, { t: 'attack', unit: u.id, x: st.x, y: st.y, war: true }).ok) }
}

test('svobodný kmen: po dobytí hráč volí; bez rozhodnutí se město na konci tahu připojí a ostatní kmeny to zazlí', () => {
  const { s, st, other, take } = fallen()
  take()
  assert.equal(st.owner, 0)
  assert.equal(st.fallen?.by, 0, 'čeká se na rozhodnutí')
  assert.deepEqual(fateOptions(s, st), ['annex', 'vassal'], 'osvobodit jde jen cizí poddané')
  assert.equal(other.state.rel[0], 4, 'dokud není rozhodnuto, nikdo nic nezazlívá')
  assert.ok(!exec(s, 1, { t: 'stateFate', city: st.id, fate: 'vassal' }).ok, 'rozhoduje jen dobyvatel')
  assert.ok(!exec(s, 0, { t: 'stateFate', city: st.id, fate: 'free' }).ok)
  endPlayerTurn(s, 0)
  assert.equal(st.fallen, undefined)
  assert.equal(st.owner, 0)
  assert.equal(stateCities(s).length, 1)
  assert.equal(other.state.rel[0], 2)
  assert.equal(s.tiles[idx(s, st.x, st.y)].owner, 0)
})

test('svobodný kmen: podrobený odvádí pánovi trojnásobek, slouží jen jemu a bez posádky se vzbouří', () => {
  const { s, c, st, other, u, kind, take } = fallen()
  take()
  assert.ok(exec(s, 0, { t: 'stateFate', city: st.id, fate: 'vassal' }).ok)
  assert.equal(st.owner, barbId(s), 'město si vládne samo')
  assert.equal(st.state?.lord, 0)
  assert.equal(st.state?.kind, kind)
  assert.equal(s.tiles[idx(s, st.x, st.y)].owner, barbId(s))
  assert.ok(hexDist(u.x, u.y, st.x, st.y) === 1, 'dobyvatel z města ustoupil')
  assert.equal(other.state.rel[0], 3, 'ostatní kmeny to zazlí méně než připojení')
  assert.equal(stateLevel(s, st, 0), LORD_LEVEL)
  assert.equal(stateBonus(s, 0)[kind], STATE_BONUS * LORD_LEVEL + (other.state.kind === kind ? STATE_BONUS : 0))
  // Druhý hráč z něj nemá nic, ani kdyby měl body.
  st.state!.rel[1] = ALLY + 3
  tickStates(s)
  assert.equal(stateLevel(s, st, 1), 0)
  assert.equal(st.state!.ally, -1)
  assert.equal(st.state!.quest[0], null, 'podrobený kmen úkoly nezadává')
  assert.ok(!cityTargets(s, st).includes(u), 'po pánovi nestřílí')
  assert.equal(c.owner, 0)
  // Posádka odejde: po REVOLT_TURNS tazích vzpoura.
  killUnit(s, u)
  for (let k = 1; k < REVOLT_TURNS; k++) { tickStates(s); assert.equal(st.state!.lord, 0, `tah ${k}`) }
  assert.ok(s.notes.some(n => n.pid === 0 && /za 1 tah se vzbouří/.test(n.text)))
  // Návrat jednotky odpočet vynuluje.
  const back = makeUnit(s, 0, 'warrior', st.x + 2, st.y)
  tickStates(s)
  assert.equal(st.state!.alone, 0)
  killUnit(s, back)
  for (let k = 0; k < REVOLT_TURNS; k++) tickStates(s)
  assert.equal(st.state!.lord, -1)
  assert.equal(stateLevel(s, st, 0), 0)
  assert.ok(stateHostile(s, st, 0), `po vzpouře s bývalým pánem ${FOE_TURNS} tahů nejedná`)
  assert.equal(stateBonus(s, 0)[kind], other.state.kind === kind ? STATE_BONUS : 0)
})

test('svobodný kmen: pán, který na poddané zaútočí, o ně přijde; cizí poddané lze osvobodit a získat spojence', () => {
  const { s, st, other, u, take } = fallen()
  st.state.lord = 1; st.state.met.push(1)
  s.players[1].human = true
  makeUnit(s, 1, 'settler', 1, 1) // ať druhý rod žije
  other.state.rel[0] = 1
  take()
  assert.deepEqual(fateOptions(s, st), ['annex', 'vassal', 'free'])
  assert.ok(exec(s, 0, { t: 'stateFate', city: st.id, fate: 'free' }).ok)
  assert.equal(st.owner, barbId(s))
  assert.equal(st.state?.lord, -1)
  assert.equal(st.state?.ally, 0, 'osvoboditel je spojenec')
  assert.equal(stateLevel(s, st, 0), 2)
  assert.equal(other.state.rel[0], 2, 'ostatní kmeny osvobození ocení')
  assert.ok(s.notes.some(n => n.pid === 1 && /osvobodili váš podrobený kmen/.test(n.text)))
  // Osvoboditel k tomu bývalému pánovi řekne své (jméno kmene je dosazené).
  const said = s.notes.find(n => n.pid === 1 && /osvobodili váš podrobený kmen/.test(n.text))!.text
  assert.ok(said.includes(`${NATIONS.aur.leader}: „`) && said.includes(st.name) && !said.includes('{foe}'), said)
  // Vlastní poddaný stát: útok znamená konec poslušnosti.
  st.state!.lord = 0; st.state!.ally = -1
  u.attacked = false; u.moves = 2
  assert.ok(previewAttack(s, u, st.x, st.y)!.needWar >= 0, 'útok na poddané chce potvrzení')
  assert.ok(exec(s, 0, { t: 'attack', unit: u.id, x: st.x, y: st.y, war: true }).ok)
  assert.equal(st.state?.lord, -1)
  assert.ok(stateHostile(s, st, 0))
})

test('svobodný kmen: Výbojný padlý stát připojí, ostatní povahy ho podrobí a cizí poddané nebojovná povaha osvobodí', () => {
  for (const [persona, lord, want] of [['aggressive', -1, 'annex'], ['builder', -1, 'vassal'], ['opportunist', -1, 'vassal'], ['builder', 0, 'free'], ['aggressive', 0, 'annex']] as const) {
    const { s, state } = world()
    const st = state(6)
    s.players[1].personality = persona
    if (lord >= 0) st.state.lord = lord
    const u = makeUnit(s, 1, 'swordsman', st.x + 1, st.y)
    st.hp = 1; st.wallDmg = 100
    st.state.foe[1] = s.turn + 5
    assert.ok(attack(s, u, st.x, st.y), persona)
    assert.equal(st.fallen, undefined, 'počítač rozhodne hned')
    assert.equal(want === 'annex' ? st.owner : want === 'vassal' ? st.state?.lord : st.state?.ally, 1, `${persona}, pán ${lord}`)
  }
})

test('svobodný kmen: krysáci do něj nevstoupí a celé kolo s ním proběhne bez chyby', () => {
  const { s, state } = world()
  const st = state()
  const b = makeUnit(s, barbId(s), 'warrior', st.x + 1, st.y)
  assert.equal(pathMap(s, b).dist[idx(s, st.x, st.y)], Infinity)
  moveUnit(s, b, st.x, st.y)
  assert.ok(b.x !== st.x || b.y !== st.y)
  for (const p of s.players) p.human = false
  for (let k = 0; k < 5; k++) aiRound(s)
  assert.equal(stateCities(s).length, 1)
})

test('svobodný kmen: počítač nechá u podrobeného kmene hlídku, takže se nevzbouří', () => {
  const { s, state } = world()
  const st = state(6)
  for (const p of s.players) p.human = false
  s.players[1].personality = 'opportunist'
  const u = makeUnit(s, 1, 'swordsman', st.x + 1, st.y)
  st.hp = 1; st.wallDmg = 100
  st.state.foe[1] = s.turn + 5
  assert.ok(attack(s, u, st.x, st.y))
  assert.equal(st.state?.lord, 1)
  for (let k = 0; k < 12; k++) aiRound(s)
  assert.equal(st.state?.lord, 1, 'po dvanácti kolech je kmen pořád podrobený')
})
