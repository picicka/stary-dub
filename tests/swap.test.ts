import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { exec } from '../src/game/commands.ts'
import { hexDist } from '../src/game/hex.ts'
import { drainEvents, foundCity, idx, killUnit, makeUnit, swapBlock, tilesWithin, unitsOf } from '../src/game/rules.ts'
import { approach } from '../src/game/ai.ts'
import { neighborXY } from '../src/game/hex.ts'

/** Hra s městem hráče 0 a rovnou loukou kolem něj. */
function field() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const [x, y] of tilesWithin(s, c.x, c.y, 4)) { const t = s.tiles[idx(s, x, y)]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null; t.road = false }
  drainEvents()
  const ring = (r: number) => tilesWithin(s, c.x, c.y, r).filter(([x, y]) => hexDist(x, y, c.x, c.y) === r)
  return { s, c, ring }
}

test('prohození: dvě sousední vojenské jednotky si vymění pole a každá zaplatí krok', () => {
  const { s, ring } = field()
  const [a, b] = (() => { const r = ring(2); const p = r[0]; return [p, r.find(q => hexDist(q[0], q[1], p[0], p[1]) === 1)!] })()
  const u = makeUnit(s, 0, 'warrior', a[0], a[1]), o = makeUnit(s, 0, 'archer', b[0], b[1])
  o.fortified = true
  const mu = u.moves, mo = o.moves
  assert.equal(swapBlock(s, u, o), null)
  assert.equal(exec(s, 0, { t: 'swap', unit: u.id, with: o.id }).ok, true)
  assert.deepEqual([u.x, u.y, o.x, o.y], [b[0], b[1], a[0], a[1]])
  assert.equal(u.moves, mu - 1); assert.equal(o.moves, mo - 1)
  assert.equal(o.fortified, false, 'prohozená jednotka přestane být opevněná')
  const ev = drainEvents().filter(e => e.e === 'move')
  assert.equal(ev.length, 2, 'mapa dostane pohyb obou jednotek')
})

test('prohození: nejde bez pohybu, na dálku, s cizí jednotkou ani mezi vojákem a civilistou', () => {
  const { s, ring } = field()
  const r = ring(2), p = r[0], q = r.find(t => hexDist(t[0], t[1], p[0], p[1]) === 1)!
  const far = ring(3).find(t => hexDist(t[0], t[1], p[0], p[1]) >= 2)!
  const u = makeUnit(s, 0, 'warrior', p[0], p[1]), o = makeUnit(s, 0, 'warrior', q[0], q[1])
  o.moves = 0
  assert.ok(swapBlock(s, u, o), 'druhá jednotka nemá pohyb')
  assert.equal(exec(s, 0, { t: 'swap', unit: u.id, with: o.id }).ok, false)
  assert.deepEqual([u.x, u.y], [p[0], p[1]], 'neúspěšné prohození nic nezmění')
  o.moves = 2
  const away = makeUnit(s, 0, 'warrior', far[0], far[1])
  assert.ok(swapBlock(s, u, away), 'nestojí vedle sebe')
  killUnit(s, o)
  const worker = makeUnit(s, 0, 'worker', q[0], q[1])
  assert.ok(swapBlock(s, u, worker), 'voják a civilista se na poli snesou')
  killUnit(s, worker)
  const foe = makeUnit(s, 1, 'warrior', q[0], q[1])
  assert.ok(swapBlock(s, u, foe), 'cizí jednotka')
})

test('prohození: dva dělníci si vymění místo a rozdělaná práce se přeruší', () => {
  const { s, ring } = field()
  const r = ring(2), p = r[0], q = r.find(t => hexDist(t[0], t[1], p[0], p[1]) === 1)!
  const u = makeUnit(s, 0, 'worker', p[0], p[1]), o = makeUnit(s, 0, 'worker', q[0], q[1])
  o.work = 'farm'; o.workLeft = 3
  assert.equal(exec(s, 0, { t: 'swap', unit: u.id, with: o.id }).ok, true)
  assert.deepEqual([o.x, o.y], [p[0], p[1]])
  assert.equal(o.work, null)
})

test('počítač: jednotka v soutěsce si prohodí místo s opevněnou vlastní jednotkou, která jí stojí v cestě', () => {
  const { s, c } = field()
  // Chodba na východ od města: tři pole louky v řadě, všude kolem hory.
  const row: [number, number][] = [[c.x + 2, c.y], [c.x + 3, c.y], [c.x + 4, c.y]]
  for (const [x, y] of row) for (let d = 0; d < 6; d++) { const [nx, ny] = neighborXY(x, y, d); if (!row.some(r => r[0] === nx && r[1] === ny)) s.tiles[idx(s, nx, ny)].t = 'mountain' }
  const u = makeUnit(s, 1, 'warrior', row[0][0], row[0][1]), block = makeUnit(s, 1, 'warrior', row[1][0], row[1][1])
  block.fortified = true
  // S plným pohybem by vlastní jednotku jen prošla; prohození je potřeba, když by na jejím poli musela zastavit.
  u.moves = 1
  assert.equal(approach(s, u, row[2][0], row[2][1], 0), true)
  assert.deepEqual([block.x, block.y], row[0], 'opevněná jednotka ustoupila na místo té, která jde dál')
  assert.deepEqual([u.x, u.y], row[1], 'a jednotka postoupila o pole k cíli')
})

test('počítač: s jednotkou, která není opevněná, ani s posádkou města se neprohazuje', () => {
  const { s, c } = field()
  const row: [number, number][] = [[c.x + 2, c.y], [c.x + 3, c.y], [c.x + 4, c.y]]
  for (const [x, y] of row) for (let d = 0; d < 6; d++) { const [nx, ny] = neighborXY(x, y, d); if (!row.some(r => r[0] === nx && r[1] === ny)) s.tiles[idx(s, nx, ny)].t = 'mountain' }
  const u = makeUnit(s, 1, 'warrior', row[0][0], row[0][1]), block = makeUnit(s, 1, 'warrior', row[1][0], row[1][1])
  u.moves = 1
  approach(s, u, row[2][0], row[2][1], 0)
  assert.deepEqual([block.x, block.y], row[1], 'jednotka, která se sama ještě může hnout, zůstává')
})
