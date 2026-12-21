import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { aiTurn } from '../src/game/ai.ts'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { barbTurn } from '../src/game/ai.ts'
import { SWAN, UNITS } from '../src/game/data.ts'
import { VERMIN } from '../src/game/voice.ts'
import { hexDist } from '../src/game/hex.ts'
import { assignWorkers, attack, cityWorkable, cityYields, endPlayerTurn, swanAppetite, swanBite, drainEvents, foundCity, idx, isWater, isWinter, killUnit, makeUnit, neighbors, swanShore, tilesWithin, unitsAt, unitsOf, updateVisibility } from '../src/game/rules.ts'
import { barbId, type City, type GameState, type Unit } from '../src/game/types.ts'

/** Souostroví: sídlo hráče 0 u moře s velkým územím a zásobou jídla, bez jiných jednotek a brlohů. */
function game(): { s: GameState; c: City } {
  const s = createGame('thal', 'normal', 'islands', 7, 0, [], { nations: 2 })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const t of s.tiles) if (t.special === 'camp') t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 4)) { const t = s.tiles[idx(s, x, y)]; if (t.owner < 0) { t.owner = 0; t.city = c.id } }
  s.turn = 51 // léto: pobřeží není zamrzlé
  s.squirrelAt = 9999
  c.pop = 4; c.food = 40
  assignWorkers(s, c)
  drainEvents()
  return { s, c }
}
/** Pobřežní voda ne hned vedle sídla, s co nejvíc poli břehu kolem. */
function spot(s: GameState, c: City): [number, number] {
  const shore = (x: number, y: number) => neighbors(s, x, y).filter(n => { const t = s.tiles[idx(s, n[0], n[1])]; return !isWater(t) && t.owner === 0 }).length
  return tilesWithin(s, c.x, c.y, 5).filter(([x, y]) => s.tiles[idx(s, x, y)].t === 'coast' && hexDist(x, y, c.x, c.y) >= SWAN.away && shore(x, y) > 0)
    .sort((a, b) => shore(b[0], b[1]) - shore(a[0], a[1]))[0]
}
const swan = (s: GameState, c: City): Unit => { const [x, y] = spot(s, c); const u = makeUnit(s, barbId(s), 'swan', x, y); u.moves = UNITS.swan.move; return u }
const turn = (s: GameState) => { for (const u of unitsOf(s, barbId(s))) { u.moves = UNITS[u.type].move; u.attacked = false } barbTurn(s) }

test('labuť sežere 2 jídla za každé sousední pole břehu, i z přírůstku, a pod nulu sídlo nevyjí', () => {
  const { s, c } = game()
  const u = swan(s, c)
  const n = swanShore(s, u).length
  assert.ok(n > 0)
  turn(s)
  assert.ok(s.units.includes(u), 'zůstává')
  assert.equal(swanAppetite(s, c), SWAN.eat * n)
  assert.equal(swanBite(s, c), SWAN.eat * n)
  assert.equal(c.food, 40 - SWAN.eat * n)
  c.food = 1
  assert.equal(swanBite(s, c), 1)
  assert.equal(c.food, 0)
  // Prázdná zásoba: labuť sežere přírůstek toho tahu a sídlo neroste, ale ani nehladoví.
  c.food = 0; c.pop = 1
  assignWorkers(s, c)
  const net = cityYields(s, c).foodNet, pop = c.pop
  assert.ok(net > 0)
  endPlayerTurn(s, 0)
  assert.equal(c.food, Math.max(0, net - SWAN.eat * n))
  assert.equal(c.pop, pop)
})

test('labuť vyžene obyvatele ze sousedních polí břehu a po jejím odchodu se vrátí', () => {
  const { s, c } = game()
  const [x, y] = spot(s, c)
  const before = cityWorkable(s, c)
  const shore = neighbors(s, x, y).map(n => idx(s, n[0], n[1])).filter(i => !isWater(s.tiles[i]) && before.includes(i))
  assert.ok(shore.length > 0)
  const u = makeUnit(s, barbId(s), 'swan', x, y)
  assert.ok(shore.every(i => !cityWorkable(s, c).includes(i)), 'pole vedle labutě nejde obdělávat')
  turn(s)
  assert.ok(c.worked.every(i => !shore.includes(i)), 'nikdo na nich nepracuje')
  assert.equal(c.worked.length, c.pop, 'obyvatelé pracují jinde')
  killUnit(s, u, true)
  assert.ok(shore.every(i => cityWorkable(s, c).includes(i)))
})

test('labuť po jednom zásahu neuteče: musí se zabít, brání se a odměna za ni není', () => {
  const { s, c } = game()
  const u = swan(s, c)
  const from = neighbors(s, u.x, u.y).find(([x, y]) => !isWater(s.tiles[idx(s, x, y)]) && !unitsAt(s, x, y).length)!
  const a = makeUnit(s, 0, 'archer', from[0], from[1]); a.moves = UNITS.archer.move
  s.players[0].techs.push('archery')
  updateVisibility(s, 0)
  const gold = s.players[0].gold
  assert.ok(attack(s, a, u.x, u.y), 'lučištník na ni vystřelí')
  assert.ok(s.units.includes(u) && u.hp < 100, 'zraněná, ale zůstává')
  turn(s)
  assert.ok(s.units.includes(u), 'ani bojová jednotka vedle ji nevyžene')
  // Pěšák na ni dosáhne ze břehu, dostane odvetu a na vodu za ní nepostoupí.
  killUnit(s, a)
  const w = makeUnit(s, 0, 'warrior', from[0], from[1])
  drainEvents()
  let hits = 0
  while (s.units.includes(u) && hits < 20) { w.moves = UNITS.warrior.move; w.attacked = false; w.hp = 100; assert.ok(attack(s, w, u.x, u.y), 'bojovník útočí ze břehu'); hits++ }
  assert.ok(!s.units.includes(u), 'labuť je zabita')
  assert.ok(hits > 1 || a.hp === 100)
  assert.deepEqual([w.x, w.y], from, 'bojovník zůstal na břehu')
  assert.equal(s.players[0].gold, gold, 'bez odměny')
  const die = drainEvents().filter(e => e.e === 'die').pop()
  assert.ok(die && die.e === 'die' && !die.leave, 'umírá, neodplouvá')
  assert.equal(swanAppetite(s, c), 0)
})

test('labuť v zimě ze zamrzlého pobřeží odpluje sama', () => {
  const w = game()
  const v = swan(w.s, w.c)
  while (!isWinter(w.s)) w.s.turn++
  turn(w.s)
  assert.ok(!w.s.units.includes(v), 'v zimě odpluje')
})

test('nájezd z moře připlouvá na labuti a labuť si po výsadku najde břeh a žere', () => {
  const { s, c } = game()
  s.turn = 45
  for (let k = 0; k < 40 && !s.units.some(u => u.type === 'swan'); k++) { s.turn++; turn(s) }
  const u = s.units.find(o => o.type === 'swan')
  assert.ok(u, 'připlula labuť')
  assert.ok(s.units.some(o => o.owner === barbId(s) && o !== u), 'a na ní havěť')
  const crew = s.units.filter(o => o.owner === barbId(s) && o !== u)
  assert.ok(crew.every(o => o.type === 'guinea' || o.type === 'squirrel'), 'vystupují morská prasátka nebo veverka, krysáci už ne')
  assert.ok(!s.units.some(o => o.type === 'galley' && o.owner === barbId(s)), 'pirátský vor už nepřiplouvá')
  let ate = 0
  for (let k = 0; k < 25 && s.units.includes(u!) && !ate; k++) { s.turn = 51; c.food = 60; turn(s); ate = swanBite(s, c) }
  assert.ok(ate > 0, 'labuť se usadí u břehu a žere')
  assert.ok(hexDist(u!.x, u!.y, c.x, c.y) >= SWAN.away, 'ne hned vedle sídla')
})

test('počítač labuť u svého břehu cíleně zabije: nejbližší jednotka k ní dojde a útočí, dokud nepadne', () => {
  const { s, c } = game()
  s.players[0].human = false
  const u = swan(s, c)
  // Jednotka stojí ve vnitrozemí, mimo dosah labutě.
  const far = neighbors(s, c.x, c.y).map(n => n).find(([x, y]) => !isWater(s.tiles[idx(s, x, y)]) && Math.max(Math.abs(x - u.x), Math.abs(y - u.y)) >= 2) ?? [c.x, c.y]
  makeUnit(s, 0, 'warrior', far[0], far[1])
  makeUnit(s, 0, 'warrior', c.x, c.y)
  let n = 0
  while (s.units.includes(u) && n++ < 25) { aiTurn(s, 0); for (const v of s.units) if (v.owner === 0) { v.moves = UNITS[v.type].move; v.attacked = false; if (v.hp < 60) v.hp = 100 } }
  assert.ok(!s.units.includes(u), `labuť padla (po ${n} tazích)`)
})

test('morské prasátko: má kresbu v havěti a slovenské hlášky na kliknutí', () => {
  assert.ok(JSON.parse(readFileSync('public/assets/atlas.json', 'utf8')).frames.u_bbarbguinea, 'snímek v atlasu')
  assert.equal(UNITS.guinea.nation, 'barb', 'rody je nestavějí')
  assert.ok(VERMIN.click.length >= 5)
  for (const l of [...VERMIN.click, ...VERMIN.sail]) assert.ok(!/[ěřů]/i.test(l), `slovensky, ne česky: ${l}`)
})
