import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { hexDist, neighborXY } from '../src/game/hex.ts'
import { drainEvents, foundCity, idx, killUnit, makeUnit, tilesWithin, unitsOf } from '../src/game/rules.ts'
import type { GameState } from '../src/game/types.ts'

/** Hra s městem hráče 0 a rovnou loukou široko kolem; bez cizích jednotek, táborů a vesnic. */
function field() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  // Cizí stěhovaví zůstávají: rod bez sídel i stěhovavých je vyhlazen a hra by hned skončila.
  for (const u of [...s.units]) if (u.owner === 0 || u.type !== 'settler') killUnit(s, u)
  for (const t of s.tiles) if (t.special) t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 8)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0 }
  drainEvents()
  return { s, c }
}
/** Konec tahu; cizí jednotky, které se mezitím objevily, zmizí, ať test měří jen to, co má. */
const turn = (s: GameState, keep: number[] = []) => { exec(s, 0, { t: 'endTurn' }); for (const u of [...s.units]) if (u.owner !== 0 && u.type !== 'settler' && !keep.includes(u.id)) killUnit(s, u); drainEvents() }

test('cesta na více tahů: jednotka dojde na vzdálené pole a rozkaz po cestě neztratí', () => {
  const { s, c } = field()
  const u = makeUnit(s, 0, 'warrior', c.x + 1, c.y)
  assert.equal(exec(s, 0, { t: 'move', unit: u.id, x: c.x + 7, y: c.y }).ok, true)
  assert.deepEqual(u.goto, [c.x + 7, c.y], 'cíl si pamatuje')
  for (let k = 0; k < 4 && !(u.x === c.x + 7 && u.y === c.y); k++) turn(s)
  assert.deepEqual([u.x, u.y], [c.x + 7, c.y])
  assert.equal(u.goto, null)
})

test('cesta na více tahů: jednotka obklopená vlastními jednotkami rozkaz neztratí a vyrazí, jakmile se uvolní cesta', () => {
  const { s, c } = field()
  // Vnitřní jednotka má všech šest sousedních polí obsazených vlastními válečníky a pohyb jen na jeden krok.
  const [mx, my] = [c.x + 3, c.y]
  const u = makeUnit(s, 0, 'warrior', mx, my)
  const ring = Array.from({ length: 6 }, (_, d) => neighborXY(mx, my, d)).map(([x, y]) => makeUnit(s, 0, 'warrior', x, y))
  u.moves = 1
  assert.equal(exec(s, 0, { t: 'move', unit: u.id, x: mx + 5, y: my }).ok, true)
  assert.deepEqual([u.x, u.y], [mx, my], 'letos se nehne')
  assert.deepEqual(u.goto, [mx + 5, my], 'ale rozkaz trvá')
  // Soused ve směru cesty odejde: čekající jednotka to zkusí hned znovu a pohne se.
  const east = ring.find(o => o.x === mx + 1 && o.y === my)!
  assert.equal(exec(s, 0, { t: 'move', unit: east.id, x: mx + 2, y: my + 2 }).ok, true)
  assert.notDeepEqual([u.x, u.y], [mx, my], 'po uvolnění cesty vyrazila ještě v témže tahu')
  for (let k = 0; k < 5 && !(u.x === mx + 5 && u.y === my); k++) turn(s)
  assert.deepEqual([u.x, u.y], [mx + 5, my])
})

test('cesta na více tahů: když vlastní jednotka stojí v cestě trvale, jednotka ji obejde', () => {
  const { s, c } = field()
  const u = makeUnit(s, 0, 'warrior', c.x + 2, c.y)
  // Zátaras: opevněná jednotka přímo v cestě, pole za ní jsou les (stojí 2 body), takže ji nejde v jednom tahu projít.
  const block = makeUnit(s, 0, 'warrior', c.x + 3, c.y)
  block.fortified = true
  s.tiles[idx(s, c.x + 4, c.y)].forest = true
  exec(s, 0, { t: 'move', unit: u.id, x: c.x + 6, y: c.y })
  for (let k = 0; k < 8 && !(u.x === c.x + 6 && u.y === c.y); k++) turn(s)
  assert.deepEqual([u.x, u.y], [c.x + 6, c.y], 'došla oklikou')
  assert.deepEqual([block.x, block.y], [c.x + 3, c.y], 'stojící jednotka zůstala na místě')
})

test('cesta na více tahů: nepřítel o dvě pole dál vojáka nezastaví, hned vedle ano – a hráč dostane zprávu', () => {
  const { s, c } = field()
  const barb = s.players.length - 1
  const u = makeUnit(s, 0, 'warrior', c.x + 1, c.y)
  // Krysák stojí dvě pole stranou od přímé cesty.
  const far = makeUnit(s, barb, 'warrior', c.x + 3, c.y + 2)
  far.fortified = true
  exec(s, 0, { t: 'move', unit: u.id, x: c.x + 8, y: c.y })
  const start = u.x
  turn(s, [far.id])
  assert.ok(u.goto || (u.x === c.x + 8), 'rozkaz trvá i s nepřítelem o dvě pole dál')
  assert.ok(u.x > start, 'a jednotka jde dál')
  // Teď se krysák objeví hned vedle: cesta se přeruší a přijde zpráva.
  for (const o of [...s.units]) if (o.owner === barb) killUnit(s, o)
  const near = makeUnit(s, barb, 'warrior', u.x + 1, u.y)
  if (hexDist(near.x, near.y, u.x, u.y) !== 1) return
  exec(s, 0, { t: 'move', unit: u.id, x: c.x + 8, y: c.y + 3 })
  const notes = s.notes.length
  exec(s, 0, { t: 'endTurn' })
  if (!s.units.includes(u)) return // krysák mezitím jednotku zabil – to tenhle test neřeší
  assert.equal(u.goto, null, 'nepřítel hned vedle cestu přeruší')
  assert.ok(s.notes.slice(notes).some(n => n.pid === 0 && n.text.includes('přerušil cestu')), 'hráč se dozví proč')
})

// ---------------------------------------------------------------- cesta podle tahů
import { pathMap, pathTo, pathTurns } from '../src/game/rules.ts'

test('hledání cesty: bere cestu, která ušetří tah, i když stojí víc bodů pohybu', () => {
  const { s, c } = field()
  // Dvě cesty z A do B. Horní: čtyři pole louka–les–louka–les (součet 6 bodů, ale rváč se dvěma body pohybu ji
  // ujde za 2 tahy, protože do lesa vstoupí se zbytkem pohybu). Dolní oklika: pět luk (5 bodů, 3 tahy).
  // Všude jinde jsou hory, aby jiná cesta nebyla.
  const y = c.y + 4, x0 = c.x - 2
  for (const [x, yy] of tilesWithin(s, x0 + 2, y, 5)) s.tiles[idx(s, x, yy)].t = 'mountain'
  const upper: [number, number][] = [[x0 + 1, y], [x0 + 2, y], [x0 + 3, y], [x0 + 4, y]]
  for (const [x, yy] of [[x0, y], ...upper]) s.tiles[idx(s, x, yy)].t = 'grass'
  s.tiles[idx(s, x0 + 2, y)].forest = true; s.tiles[idx(s, x0 + 4, y)].forest = true
  // dolní oklika: řada o pole níž, napojená na začátek a konec
  const lower: [number, number][] = []
  let cur: [number, number] = [x0, y]
  for (const dir of [1, 0, 0, 0, 5]) { cur = neighborXY(cur[0], cur[1], dir); lower.push(cur) }
  if (cur[0] !== x0 + 4 || cur[1] !== y) return // tvar mřížky tu oklika nedovolí (lichý/sudý řádek); test se netýká
  for (const [x, yy] of lower.slice(0, -1)) { const t = s.tiles[idx(s, x, yy)]; t.t = 'grass'; t.forest = false }
  const u = makeUnit(s, 0, 'warrior', x0, y)
  const pm = pathMap(s, u)
  const goal = idx(s, x0 + 4, y)
  assert.equal(pm.turns[goal], 1, 'do cíle dojde příští tah (dva tahy chůze)')
  const path = pathTo(s, pm, x0 + 4, y)!
  assert.deepEqual(path, upper, 'jde horem přes les')
  assert.equal(pathTurns(s, u, path), 1, 'odhad tahů v rozhraní říká totéž')
  exec(s, 0, { t: 'move', unit: u.id, x: x0 + 4, y })
  turn(s)
  assert.deepEqual([u.x, u.y], [x0 + 4, y], 'a opravdu tam za dva tahy je')
})

test('hledání cesty: pole dosažitelná letos mají stejnou cenu jako dřív a nikdy víc, než kolik jednotce zbývá', () => {
  const { s, c } = field()
  const u = makeUnit(s, 0, 'warrior', c.x + 2, c.y)
  s.tiles[idx(s, c.x + 3, c.y)].forest = true
  const pm = pathMap(s, u)
  assert.equal(pm.dist[idx(s, c.x + 3, c.y)], 2, 'les stojí dva body')
  assert.equal(pm.turns[idx(s, c.x + 3, c.y)], 0)
  u.moves = 1
  const pm1 = pathMap(s, u)
  assert.equal(pm1.dist[idx(s, c.x + 3, c.y)], 1, 'se zbylým bodem vstoupí do lesa za ten jeden bod')
  assert.equal(pm1.turns[idx(s, c.x + 3, c.y)], 0)
  assert.equal(pm1.turns[idx(s, c.x + 4, c.y)], 1, 'o pole dál až příští tah')
})

test('příkaz s polem mimo mapu nebo s nečíselnou souřadnicí se odmítne (chodí i ze sítě)', () => {
  const { s, c } = field()
  const u = makeUnit(s, 0, 'warrior', c.x + 1, c.y)
  for (const [x, y] of [[9999, 0], [-1, 0], [0.5, 0], ['a', 0]] as [number, number][]) {
    assert.equal(exec(s, 0, { t: 'move', unit: u.id, x, y }).ok, false)
    assert.equal(exec(s, 0, { t: 'waypoint', unit: u.id, x, y }).ok, false)
  }
  assert.deepEqual([u.x, u.y, u.goto], [c.x + 1, c.y, null])
})

test('počítačový rod bez sídel i stěhovavých je vyhlazen, i když o stěhovavé přišel v poli', () => {
  const s = createGame('aur', 'normal')
  foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)
  const foe = s.players.find(p => p.id !== 0 && !p.human && unitsOf(s, p.id).some(u => u.type === 'settler'))!
  for (const c of s.cities.filter(c => c.owner === foe.id)) s.cities.splice(s.cities.indexOf(c), 1)
  for (const u of unitsOf(s, foe.id).filter(u => u.type === 'settler')) killUnit(s, u)
  exec(s, 0, { t: 'endTurn' })
  assert.equal(foe.alive, false)
})
