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
  for (const u of [...s.units]) killUnit(s, u)
  for (const t of s.tiles) if (t.special) t.special = null
  for (const [x, y] of tilesWithin(s, c.x, c.y, 8)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0 }
  drainEvents()
  return { s, c }
}
/** Konec tahu; cizí jednotky, které se mezitím objevily, zmizí, ať test měří jen to, co má. */
const turn = (s: GameState, keep: number[] = []) => { exec(s, 0, { t: 'endTurn' }); for (const u of [...s.units]) if (u.owner !== 0 && !keep.includes(u.id)) killUnit(s, u); drainEvents() }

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
  // Barbar stojí dvě pole stranou od přímé cesty.
  const far = makeUnit(s, barb, 'warrior', c.x + 3, c.y + 2)
  far.fortified = true
  exec(s, 0, { t: 'move', unit: u.id, x: c.x + 8, y: c.y })
  const start = u.x
  turn(s, [far.id])
  assert.ok(u.goto || (u.x === c.x + 8), 'rozkaz trvá i s nepřítelem o dvě pole dál')
  assert.ok(u.x > start, 'a jednotka jde dál')
  // Teď se barbar objeví hned vedle: cesta se přeruší a přijde zpráva.
  for (const o of [...s.units]) if (o.owner === barb) killUnit(s, o)
  const near = makeUnit(s, barb, 'warrior', u.x + 1, u.y)
  if (hexDist(near.x, near.y, u.x, u.y) !== 1) return
  exec(s, 0, { t: 'move', unit: u.id, x: c.x + 8, y: c.y + 3 })
  const notes = s.notes.length
  exec(s, 0, { t: 'endTurn' })
  if (!s.units.includes(u)) return // barbar mezitím jednotku zabil – to tenhle test neřeší
  assert.equal(u.goto, null, 'nepřítel hned vedle cestu přeruší')
  assert.ok(s.notes.slice(notes).some(n => n.pid === 0 && n.text.includes('přerušil cestu')), 'hráč se dozví proč')
})
