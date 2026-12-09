import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/state.ts'
import { barbTurn, PIRATE_IDLE } from '../src/game/ai.ts'
import { UNITS } from '../src/game/data.ts'
import { hexDist } from '../src/game/hex.ts'
import { citiesOf, drainEvents, foundCity, idx, killUnit, makeUnit, tilesWithin, unitsAt, unitsOf } from '../src/game/rules.ts'
import { barbId, type City, type GameState, type Unit } from '../src/game/types.ts'

/** Souostroví: sídlo hráče 0 u moře, bez jiných jednotek a brlohů; pirátský vor na pobřežní vodě 3 pole od sídla. */
function game(): { s: GameState; c: City; ship: Unit } {
  const s = createGame('thal', 'normal', 'islands', 7, 0, [], { nations: 2 })
  const c = foundCity(s, unitsOf(s, 0).find(u => u.type === 'settler')!)!
  for (const u of [...s.units]) killUnit(s, u)
  for (const t of s.tiles) { if (t.special === 'camp') t.special = null; if (t.imp === 'fishery') t.imp = null }
  s.turn = 50
  s.squirrelAt = 9999
  const [x, y] = tilesWithin(s, c.x, c.y, 6).filter(([tx, ty]) => s.tiles[idx(s, tx, ty)].t === 'coast' && hexDist(tx, ty, c.x, c.y) >= 2).sort((a, b) => hexDist(a[0], a[1], c.x, c.y) - hexDist(b[0], b[1], c.x, c.y))[0]
  const ship = makeUnit(s, barbId(s), 'galley', x, y)
  drainEvents()
  return { s, c, ship }
}
const turn = (s: GameState, u: Unit) => { if (s.units.includes(u)) { u.moves = UNITS[u.type].move; u.attacked = false } barbTurn(s); s.turn++; if (s.turn % 5 === 0) s.turn++ }

test('pirátský vor bez posádky a bez kořisti pár tahů číhá u sídla a pak odpluje a zmizí', () => {
  const { s, c, ship } = game()
  for (let k = 0; k < PIRATE_IDLE; k++) turn(s, ship)
  assert.ok(s.units.includes(ship), 'pár tahů číhá')
  assert.ok(hexDist(ship.x, ship.y, c.x, c.y) <= 6, 'drží se u sídla')
  let far = 0
  for (let k = 0; k < 12 && s.units.includes(ship); k++) { turn(s, ship); if (s.units.includes(ship)) far = Math.max(far, hexDist(ship.x, ship.y, c.x, c.y)) }
  assert.ok(!s.units.includes(ship), 'odpluje a zmizí z mapy')
})

test('pirátský vor po výsadku plení loviště na dosah a s nájezdníky na palubě nikam neodplouvá', () => {
  const { s, c, ship } = game()
  const spot = tilesWithin(s, ship.x, ship.y, 3).find(([x, y]) => s.tiles[idx(s, x, y)].t === 'coast' && !unitsAt(s, x, y).length)!
  const t = s.tiles[idx(s, spot[0], spot[1])]
  t.owner = 0; t.imp = 'fishery'
  for (let k = 0; k < 3 && !t.ruin; k++) turn(s, ship)
  assert.ok(t.ruin, 'loviště je vypleněné')
  assert.ok(s.units.includes(ship))
  const g = game()
  const near = tilesWithin(g.s, g.ship.x, g.ship.y, 1).find(([x, y]) => g.s.tiles[idx(g.s, x, y)].t === 'coast' && !unitsAt(g.s, x, y).length)!
  const crew = makeUnit(g.s, barbId(g.s), 'warrior', near[0], near[1]); crew.sea = true; crew.moves = 0
  for (let k = 0; k < PIRATE_IDLE + 3; k++) { crew.moves = 0; if (g.s.units.includes(crew) && hexDist(crew.x, crew.y, g.ship.x, g.ship.y) > 3) break; turn(g.s, g.ship) }
  assert.ok(g.s.units.includes(g.ship), 'dokud veze nájezdníky, zůstává')
  assert.ok(citiesOf(g.s, 0).length === 1)
})
