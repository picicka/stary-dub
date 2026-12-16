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

test('prohození: dva hrabáči si vymění místo a rozdělaná práce se přeruší', () => {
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

// ---------------------------------------------------------------- flotila a vorstvo
import { mergeBlock, mergeUnits, splitBlock, splitUnit, unitSize, formationName, isWater, neighbors } from '../src/game/rules.ts'

/** Dvě (nebo tři) sousední pole pobřežní vody u města hráče 0, nebo null, když u města žádná taková nejsou. */
function sea(n: number) {
  const { s, c } = field()
  const water = (x: number, y: number) => isWater(s.tiles[idx(s, x, y)])
  for (const [x, y] of tilesWithin(s, c.x, c.y, 12)) {
    if (!water(x, y)) continue
    const near = neighbors(s, x, y).filter(([nx, ny]) => water(nx, ny))
    if (near.length >= n - 1) { s.tiles[idx(s, x, y)].t = 'coast'; for (const [nx, ny] of near) s.tiles[idx(s, nx, ny)].t = 'coast'; return { s, spots: [[x, y], ...near] as [number, number][] } }
  }
  return null
}

test('plavidla: dvě stejné plavidla se s Hvězdnou plavbou spojí ve flotilu, tři s Loďařstvím ve vorstvo', () => {
  const f = sea(3)
  assert.ok(f, 'mapa má u města vodu')
  const { s, spots } = f!
  const a = makeUnit(s, 0, 'galley', spots[0][0], spots[0][1]), b = makeUnit(s, 0, 'galley', spots[1][0], spots[1][1]), c3 = makeUnit(s, 0, 'galley', spots[2][0], spots[2][1])
  assert.match(mergeBlock(s, b, a) ?? '', /Hvězdná plavba/, 'bez technologie to nejde')
  s.players[0].techs.push('navigation')
  assert.equal(mergeBlock(s, b, a), null)
  assert.ok(mergeUnits(s, b, a))
  assert.equal(unitSize(a), 2)
  assert.equal(formationName(2, true), 'Flotila')
  assert.match(mergeBlock(s, c3, a) ?? '', /Stavba vorů/, 'třetí loď potřebuje další technologii')
  s.players[0].techs.push('shipbuilding')
  assert.ok(mergeUnits(s, c3, a))
  assert.equal(unitSize(a), 3)
  assert.equal(formationName(3, true), 'Vorstvo')
})

test('plavidla: galéru s triérou spojit nejde a flotila se rozdělí zpátky na vodu', () => {
  const f = sea(2)
  assert.ok(f)
  const { s, spots } = f!
  s.players[0].techs.push('navigation', 'shipbuilding')
  const a = makeUnit(s, 0, 'galley', spots[0][0], spots[0][1]), t = makeUnit(s, 0, 'trireme', spots[1][0], spots[1][1])
  assert.match(mergeBlock(s, t, a) ?? '', /stejného druhu/)
  killUnit(s, t)
  const b = makeUnit(s, 0, 'galley', spots[1][0], spots[1][1])
  assert.ok(mergeUnits(s, b, a))
  // Na volném moři (pole nikomu nepatří) i ve vlastních vodách se flotila smí rozdělit; plavidla zůstanou na vodě.
  s.tiles[idx(s, a.x, a.y)].owner = -1
  assert.equal(splitBlock(s, a), null)
  assert.ok(splitUnit(s, a))
  const ships = s.units.filter(u => u.owner === 0 && u.type === 'galley')
  assert.equal(ships.length, 2)
  assert.ok(ships.every(u => isWater(s.tiles[idx(s, u.x, u.y)])), 'obě plavidla stojí na vodě')
})
