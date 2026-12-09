import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createGame } from '../src/game/state.ts'
import { barbTurn, squirrelTake } from '../src/game/ai.ts'
import { SQUIRREL, UNITS, PLAYABLE } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import {
  attack, canBuildUnit, citiesOf, drainEvents, foundCity, idx, killUnit, KIN_RULES, makeUnit, neighbors, seasonAt, tilesWithin, unitsAt, unitsOf, unitStrength,
} from '../src/game/rules.ts'
import { barbId, type City, type GameState, type Unit } from '../src/game/types.ts'

/** Hra se sídlem hráče 0 na louce bez cizích jednotek; tah je v létě, ať veverky vylézají. */
function game(nation: 'aur' | 'lume' = 'aur', opts = {}): { s: GameState; c: City } {
  const s = createGame(nation, 'normal', 'valley', 7, 0, [], { nations: 2, ...opts })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const t of s.tiles) if (t.special === 'camp') t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 6)) { const t = s.tiles[idx(s, x, y)]; if (t.t !== 'grass' && (x !== c.x || y !== c.y)) { t.t = 'grass'; t.river = 0 } }
  s.turn = 40
  while (seasonAt(s.turn) !== 'summer') s.turn++
  s.players[0].gold = 200
  s.players[1].gold = 0
  s.squirrelAt = 9999 // další veverky jen tam, kde je test chce
  drainEvents()
  return { s, c }
}
const squirrels = (s: GameState): Unit[] => s.units.filter(u => u.type === 'squirrel')
/** Volné pole ve vzdálenosti `d` od sídla. */
const spot = (s: GameState, c: City, d: number): [number, number] => tilesWithin(s, c.x, c.y, d).find(([x, y]) => hexDist(x, y, c.x, c.y) === d && !unitsAt(s, x, y).length)!

test('veverka: přiběhne k sídlu a hned krade, podruhé příští tah, pak uteče i s lupem', () => {
  const { s, c } = game()
  const [x, y] = spot(s, c, 3)
  const u = makeUnit(s, barbId(s), 'squirrel', x, y)
  u.moves = UNITS.squirrel.move
  barbTurn(s)
  assert.equal(hexDist(u.x, u.y, c.x, c.y), 1, 'doběhla k sídlu')
  assert.equal(s.players[0].gold, 180, 'desetina pokladnice hned po příchodu')
  assert.equal(u.loot, 20)
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('ukradla')))
  u.moves = UNITS.squirrel.move
  barbTurn(s)
  assert.equal(s.players[0].gold, 162)
  assert.equal(u.loot, 38)
  assert.ok(!s.units.includes(u) || hexDist(u.x, u.y, c.x, c.y) > 1, 'po druhé krádeži utíká')
  for (let k = 0; k < SQUIRREL.lost + 2 && s.units.includes(u); k++) { u.moves = UNITS.squirrel.move; barbTurn(s) }
  assert.ok(!s.units.includes(u), 'v lese zmizí')
  assert.equal(s.players[0].gold, 162, 'na útěku už nekrade')
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('utekla')))
})

test('veverka: kdo ji chytí, dostane lup; nebojuje, civilisty nezajímá a postavit ji nejde', () => {
  const { s, c } = game()
  const [x, y] = neighbors(s, c.x, c.y).find(([nx, ny]) => !unitsAt(s, nx, ny).length)!
  const u = makeUnit(s, barbId(s), 'squirrel', x, y)
  const worker = makeUnit(s, 0, 'worker', ...spot(s, c, 2))
  barbTurn(s)
  assert.equal(u.loot, 20)
  assert.ok(s.units.includes(worker) && worker.owner === 0, 'hrabáčům neublíží')
  const w = makeUnit(s, 0, 'warrior', c.x, c.y)
  w.moves = 2
  for (let k = 0; k < 6 && s.units.includes(u); k++) { w.attacked = false; w.moves = 2; if (hexDist(w.x, w.y, u.x, u.y) > 1) break; attack(s, w, u.x, u.y) }
  assert.ok(!s.units.includes(u), 'rváč veverku chytí')
  assert.equal(s.players[0].gold, 200, 'žaludy jsou zpátky')
  assert.ok(s.notes.some(n => n.pid === 0 && n.text.includes('Veverka chycena')))
  for (const n of PLAYABLE) { const g = createGame(n, 'normal'); const cc = foundCity(g, unitsOf(g, 0).find(q => q.type === 'settler')!)!; assert.ok(!canBuildUnit(g, cc, 'squirrel'), n) }
})

test('veverka: bere desetinu v mezích, chudému rodu se vyhne, v zimě a bez havěti nevylézá', () => {
  assert.equal(squirrelTake(200), 20)
  assert.equal(squirrelTake(1000), SQUIRREL.max)
  assert.equal(squirrelTake(30), SQUIRREL.min)
  assert.equal(squirrelTake(3), 3)
  const forest = (s: GameState, c: City) => { for (const [x, y] of tilesWithin(s, c.x, c.y, 5)) if (hexDist(x, y, c.x, c.y) >= 3) s.tiles[idx(s, x, y)].forest = true }
  const run = (s: GameState, n: number) => { for (let k = 0; k < n; k++) { barbTurn(s); s.turn++ } }
  const a = game(); forest(a.s, a.c); a.s.squirrelAt = undefined
  while (seasonAt(a.s.turn) !== 'spring') a.s.turn++
  run(a.s, 1)
  assert.equal(squirrels(a.s).length, 1, 'u bohatého rodu se veverka objeví')
  assert.equal(a.s.players[0].gold, 200, 'ten tah, kdy vyleze, ještě nekrade')
  assert.ok(a.s.notes.some(n => n.pid === 0 && n.text.includes('vylezla veverka')), 'rod dostane varování')
  const poor = game(); forest(poor.s, poor.c); poor.s.players[0].gold = SQUIRREL.rich - 1; poor.s.squirrelAt = undefined
  while (seasonAt(poor.s.turn) !== 'spring') poor.s.turn++
  run(poor.s, 5)
  assert.equal(squirrels(poor.s).length, 0, 'chudý rod ji neláká')
  const w = game(); forest(w.s, w.c); w.s.squirrelAt = undefined
  while (seasonAt(w.s.turn) !== 'winter') w.s.turn++
  const t0 = w.s.turn
  while (seasonAt(w.s.turn) === 'winter') { barbTurn(w.s); w.s.turn++ }
  assert.ok(w.s.turn > t0)
  assert.equal(squirrels(w.s).length, 0, 'v zimě nevylézá')
  const none = game('aur', { map: { barbarians: 0 } }); forest(none.s, none.c); none.s.squirrelAt = undefined
  while (seasonAt(none.s.turn) !== 'spring') none.s.turn++
  run(none.s, 5)
  assert.equal(squirrels(none.s).length, 0, 'hra bez havěti je i bez veverek')
  assert.equal(game('aur', { map: { barbarians: 1 } }).s.vermin, 1)
  assert.equal(game('aur', { map: { barbarians: 3 } }).s.vermin, 3)
  assert.equal(game().s.vermin, undefined)
})

test('sovy loví hlodavce: proti krysákům a veverkám o polovinu silnější, proti rodům ne', () => {
  const { s, c } = game('lume')
  const owl = makeUnit(s, 0, 'templar', ...spot(s, c, 2))
  const rat = makeUnit(s, barbId(s), 'warrior', ...spot(s, c, 3))
  const sq = makeUnit(s, barbId(s), 'squirrel', ...spot(s, c, 4))
  const foe = makeUnit(s, 1, 'warrior', ...spot(s, c, 5))
  const vsRat = unitStrength(s, owl, { vs: rat }), vsSq = unitStrength(s, owl, { vs: sq }), vsFoe = unitStrength(s, owl, { vs: foe })
  assert.ok(Math.abs(vsRat / vsFoe - (1 + KIN_RULES.owlVermin)) < 1e-6, `proti krysákovi ${vsRat} / ${vsFoe}`)
  assert.equal(vsSq, vsRat)
  const def = unitStrength(s, owl, { defending: true, vs: rat }) / unitStrength(s, owl, { defending: true, vs: foe })
  assert.ok(def > 1.2, 'platí i v obraně')
  const g = game('aur')
  const beaver = makeUnit(g.s, 0, 'warrior', ...spot(g.s, g.c, 2)), r2 = makeUnit(g.s, barbId(g.s), 'warrior', ...spot(g.s, g.c, 3))
  assert.equal(unitStrength(g.s, beaver, { vs: r2 }), unitStrength(g.s, beaver, {}), 'jiné rody výhodu nemají')
})

test('kresba veverky je v atlasu v hrubé i jemné podobě', () => {
  const atlas = JSON.parse(readFileSync('public/assets/atlas.json', 'utf8'))
  const names = new Set<string>(Array.isArray(atlas.frames) ? atlas.frames.map((f: { filename: string }) => f.filename) : Object.keys(atlas.frames))
  for (const n of ['u_bfreesquirrel', 'u_bfreesquirrelh', 'u_bfreesquirrel_0', 'u_bfreesquirrelh_0']) assert.ok(names.has(n), n)
  assert.ok(existsSync('public/assets/ui/u_bfreesquirrel.png'))
})
