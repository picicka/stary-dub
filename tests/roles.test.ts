import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { UNITS, UNIT_IDS, type UnitId } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import { grade, matchup, roleOf, TARGETS, unitReach } from '../src/game/roles.ts'
import { declareWar, foundCity, idx, killUnit, makeUnit, maxMoves, reachable, tilesWithin, unitsOf, unitStrength } from '../src/game/rules.ts'

/** Rovná louka kolem vlastního města. */
function field() {
  const s = createGame('aur', 'normal')
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) if (u.x !== c.x || u.y !== c.y) killUnit(s, u)
  for (const u of [...unitsOf(s, 0)]) killUnit(s, u)
  for (const [x, y] of tilesWithin(s, c.x, c.y, 5)) { const i = idx(s, x, y), t = s.tiles[i]; t.t = 'grass'; t.forest = false; t.res = null; t.river = 0; t.special = null; t.road = false; s.players[0].explored[i] = s.players[0].visible[i] = true as never }
  declareWar(s, 0, 1)
  const ring = (r: number) => tilesWithin(s, c.x, c.y, r).filter(([x, y]) => hexDist(x, y, c.x, c.y) === r)
  return { s, c, ring }
}

test('každá bojová jednotka má roli, civilní žádnou', () => {
  for (const id of UNIT_IDS) assert.equal(roleOf(id) === null, !!UNITS[id].civilian, id)
  const want: Partial<Record<UnitId, string>> = { scout: 'scout', warrior: 'foot', swordsman: 'heavy', axeman: 'heavy', spearman: 'spike', hoplite: 'spike', archer: 'bow', crossbow: 'bow', camel: 'fastbow', chariot: 'fastbow', horseman: 'fast', knight: 'fast', catapult: 'siege', ballista: 'siege', ram: 'ram', galley: 'ship', trireme: 'shipbow' }
  for (const [id, r] of Object.entries(want)) assert.equal(roleOf(id as UnitId), r, id)
})

test('účinnost proti cílům odpovídá síle v boji', () => {
  const { s, ring } = field()
  const spots = ring(2)
  const sample = { foot: 'warrior', spike: 'spearman', fast: 'horseman', bow: 'archer' } as const
  for (const id of UNIT_IDS) {
    if (UNITS[id].civilian || UNITS[id].naval || UNITS[id].engine) continue
    const u = makeUnit(s, 0, id, spots[0][0], spots[0][1]), ranged = !!UNITS[id].ranged
    for (const t of TARGETS) {
      if (t === 'city') { const r = unitStrength(s, u, { ranged, vsCity: true }) / unitStrength(s, u, { ranged }); assert.ok(Math.abs(r * (UNITS[id].siege ? 0.5 : 1) - matchup(id, t)!) < 1e-6, `${id} město`); continue }
      const foe = makeUnit(s, 1, sample[t], spots[3][0], spots[3][1])
      const a = unitStrength(s, u, { ranged, vs: foe }) / (UNITS[id].ranged ?? UNITS[id].str)
      const d = unitStrength(s, foe, { defending: true, vs: u }) / unitStrength(s, foe, { defending: true })
      assert.ok(Math.abs(a / d / (unitStrength(s, u, {}) / UNITS[id].str) - matchup(id, t)!) < 1e-6, `${id} proti ${t}`)
      killUnit(s, foe)
    }
    killUnit(s, u)
  }
})

test('stupně: bodce proti rychlým, rychlí proti střelcům, stroje proti městům', () => {
  const g = (id: UnitId, t: typeof TARGETS[number]) => grade(matchup(id, t)!)
  assert.equal(g('spearman', 'fast'), 'up'); assert.equal(g('horseman', 'spike'), 'down'); assert.equal(g('horseman', 'bow'), 'up'); assert.equal(g('horseman', 'city'), 'down')
  assert.equal(g('archer', 'city'), 'down'); assert.equal(g('archer', 'fast'), 'down'); assert.equal(g('catapult', 'city'), 'up'); assert.equal(g('catapult', 'foot'), 'down'); assert.equal(g('swordsman', 'spike'), 'up'); assert.equal(g('warrior', 'foot'), 'even')
  assert.equal(matchup('ram', 'city'), null); assert.equal(matchup('galley', 'city'), null)
})

test('dosah jednotky: celý pohyb i po odehrání tahu, dostřel na dvě pole, neprozkoumané se neprozradí', () => {
  const { s, ring } = field()
  const [x, y] = ring(1)[0]
  const u = makeUnit(s, 0, 'archer', x, y)
  u.moves = maxMoves(s, u)
  const now = reachable(s, u).sort((a, b) => a - b)
  u.moves = 0
  const r = unitReach(s, u, 0)
  assert.deepEqual(r.move.sort((a, b) => a - b), now.filter(i => s.players[0].explored[i]))
  assert.equal(u.moves, 0, 'jednotku nemění')
  assert.equal(r.fire.length, tilesWithin(s, x, y, 2).length - 1)
  assert.equal(unitReach(s, makeUnit(s, 0, 'warrior', ring(2)[0][0], ring(2)[0][1]), 0).fire.length, 0)
  const hid = r.move[0]
  s.players[0].explored[hid] = false as never
  assert.ok(!unitReach(s, u, 0).move.includes(hid))
})
