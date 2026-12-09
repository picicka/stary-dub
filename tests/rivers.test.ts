import { test } from 'node:test'
import assert from 'node:assert/strict'
import { neighborXY } from '../src/game/hex.ts'
import { createGame, endTurn } from '../src/game/state.ts'
import { canBuildBuilding, cityYields, foundCity, idx, isWinter, makeUnit, popCap, tileJobs, RIVER_CITY, updateLinks } from '../src/game/rules.ts'
import type { GameState } from '../src/game/types.ts'
import { plain } from './plain.ts'

/** Hra bez řek a stezek s rovinou lukou v řadě `y`, aby si test řeky nakreslil sám. */
function flat(y: number): GameState {
  const s = createGame('lume', 'normal', 'valley', 5)
  for (const t of s.tiles) { delete t.river; t.road = false }
  for (let x = 0; x < s.W; x++) for (const yy of [y - 1, y, y + 1, y + 2]) {
    const t = s.tiles[idx(s, x, yy)]
    t.t = 'grass'; t.forest = false; t.special = null; t.res = null; t.owner = -1; t.city = -1
  }
  s.units = s.units.filter(u => u.y < y - 3 || u.y > y + 3)
  s.cities = []
  return s
}

/** Řeka po hraně mezi polem (x, y) a jeho sousedem ve směru `d` – zapsaná na obou polích jako v generátoru mapy. */
function mark(s: GameState, x: number, y: number, d: number): void {
  const [nx, ny] = neighborXY(x, y, d)
  const a = s.tiles[idx(s, x, y)], b = s.tiles[idx(s, nx, ny)]
  a.river = (a.river ?? 0) | (1 << d)
  b.river = (b.river ?? 0) | (1 << ((d + 3) % 6))
}

const city = (s: GameState, x: number, y: number) => plain(() => foundCity(s, makeUnit(s, 0, 'settler', x, y))!)

test('řeka: sídlo u řeky má sladkou vodu a bez strouhy roste do 8 obyvatel, se strouhou do 12 jako ostatní', () => {
  const s = flat(10)
  const dry = city(s, 4, 10)
  assert.equal(popCap(s, dry), 6)
  mark(s, 12, 10, 1)
  const wet = city(s, 12, 10)
  assert.equal(popCap(s, wet), 6 + RIVER_CITY.cap)
  wet.pop = 7; wet.food = 9999
  plain(() => endTurn(s))
  assert.equal(wet.pop, 8, 'u řeky roste přes šest obyvatel bez strouhy')
  wet.food = 9999
  plain(() => endTurn(s))
  assert.equal(wet.pop, 8, 'na osmi se zastaví')
  wet.buildings.push('aqueduct')
  assert.equal(popCap(s, wet), 12)
})

test('řeka: Vodní mlýnek jde postavit jen u řeky a dá výrobu za každé obdělávané pole u řeky', () => {
  const s = flat(10)
  s.players[0].techs.push('wheel')
  const dry = city(s, 4, 10)
  assert.ok(!canBuildBuilding(s, dry, 'mill'), 'bez řeky mlýnek nejde')
  for (let x = 10; x < 14; x++) mark(s, x, 10, 1)
  const wet = city(s, 12, 10)
  assert.ok(canBuildBuilding(s, wet, 'mill'))
  const riverTiles = [idx(s, 11, 10), idx(s, 13, 10)]
  wet.worked = riverTiles
  const before = cityYields(s, wet).prod
  wet.buildings.push('mill')
  assert.equal(cityYields(s, wet).prod, before + riverTiles.length * RIVER_CITY.millProd)
})

test('řeka: sídla na březích téže řeky jsou spojená s hlavním městem i bez stezky', () => {
  const s = flat(10)
  const cap = city(s, 3, 10)
  const far = city(s, 13, 10)
  updateLinks(s)
  assert.ok(!far.linked, 'bez stezky a bez řeky spojení není')
  // Řeka teče po jižních hranách řady 10 od hlavního města k druhému sídlu.
  for (let x = 3; x <= 13; x++) mark(s, x, 10, 1)
  updateLinks(s)
  assert.ok(cap.linked && far.linked, 'po řece jsou spojená')
  // Sídlo na sousedním poli od břehu se k řece připojí samo, stezka k ní nevede.
  const near = city(s, 8, 12)
  assert.ok(!s.tiles[idx(s, 8, 12)].river)
  updateLinks(s)
  assert.ok(near.linked, 'sídlo hned vedle řeky je spojené')
  // Přerušená řeka spojení přeruší; stezka mezerou ho zase obnoví, jen když na řeku dosáhne z obou stran.
  for (let x = 7; x <= 8; x++) { const [nx, ny] = neighborXY(x, 10, 1); delete s.tiles[idx(s, x, 10)].river; delete s.tiles[idx(s, nx, ny)].river }
  updateLinks(s)
  assert.ok(!far.linked, 'přerušená řeka nespojuje')
  for (let x = 6; x <= 9; x++) s.tiles[idx(s, x, 10)].road = true
  updateLinks(s)
  assert.ok(far.linked, 'stezka překlene mezeru mezi dvěma úseky řeky')
})

test('stavby na jídlo a výrobu: Sušárna, Pila, Zimní spíž a smíšená Vysoká síň', () => {
  const s = flat(10)
  const c = city(s, 4, 10)
  const a = idx(s, 3, 10), b = idx(s, 5, 10)
  c.worked = [a, b]
  s.tiles[a].imp = 'farm'; s.tiles[b].imp = 'lumber'; s.tiles[b].forest = true
  const y0 = cityYields(s, c)
  c.buildings.push('dryer')
  assert.equal(cityYields(s, c).food, y0.food + 1, 'sušárna: +1 za záhon')
  c.buildings.push('sawmill')
  assert.equal(cityYields(s, c).prod, y0.prod + 1, 'pila: +1 za dřevárnu')
  s.tiles[a].ruin = true
  assert.equal(cityYields(s, c).food, cityYields(s, { ...c, buildings: [] }).food, 'vypleněný záhon sušárně nic nedá')
  c.buildings.push('pantry', 'university')
  const y1 = cityYields(s, c)
  assert.equal(y1.food, cityYields(s, { ...c, buildings: ['dryer'] }).food + 3)
  assert.equal(y1.prod, y0.prod + 1 + 2, 'vysoká síň přidá 2 výroby')
  // Zimní spíž: v zimě město hladem o obyvatele nepřijde.
  while (!isWinter(s)) s.turn++
  c.pop = 3; c.food = -50
  endTurn(s)
  assert.equal(c.pop, 3)
})

test('Učení mláďat: hrabáči staví vylepšení o 2 tahy rychleji, krátké práce se nezkracují', () => {
  const s = flat(10)
  city(s, 4, 10)
  s.players[0].techs.push('agriculture', 'bronze')
  const i = idx(s, 5, 10), j = idx(s, 3, 10)
  s.tiles[j].forest = true
  const turns = (k: number, job: string) => tileJobs(s, k, 0).find(o => o.job === job)!.turns
  assert.equal(turns(i, 'farm'), 6)
  assert.equal(turns(j, 'clear'), 3)
  s.players[0].techs.push('education')
  assert.equal(turns(i, 'farm'), 4)
  assert.equal(turns(j, 'clear'), 3)
})
